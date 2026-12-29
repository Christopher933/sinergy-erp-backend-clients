"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseReceivedCfdi = parseReceivedCfdi;
exports.summarizeReceived = summarizeReceived;
exports.settledOn = settledOn;
const cfdi_xml_parser_1 = require("../../electronic-invoicing/utils/cfdi-xml.parser");
const ledger_postings_util_1 = require("./ledger-postings.util");
const attribute = (tag, name) => new RegExp(`\\b${name}=["']([^"']*)["']`, 'i').exec(tag)?.[1] ?? '';
const unescape = (value) => value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&(?:apos|#39);/g, "'")
    .replace(/&amp;/g, '&')
    .trim();
function withheld(xml, tax) {
    return (xml.match(/<(?:[\w.-]+:)?Retencion\b[^>]*>/gi) ?? [])
        .filter((tag) => attribute(tag, 'Impuesto') === tax && !attribute(tag, 'Base'))
        .reduce((sum, tag) => sum + Number(attribute(tag, 'Importe') || 0), 0);
}
function parseReceivedCfdi(raw) {
    const xml = (0, cfdi_xml_parser_1.normalizeCfdiXml)(raw.replace(/^\uFEFF/, ''));
    let cfdi;
    try {
        cfdi = (0, cfdi_xml_parser_1.parseStampedCfdiXml)(xml);
    }
    catch {
        throw new Error('No es el XML de una factura timbrada');
    }
    if (cfdi.tipoComprobante === 'P')
        throw new Error('Es un complemento de pago. Sube la factura del gasto');
    if (cfdi.tipoComprobante === 'E')
        throw new Error('Es una nota de crédito. Captúrala como póliza');
    if (cfdi.tipoComprobante !== 'I')
        throw new Error('No es una factura de ingreso');
    const root = /<(?:[\w.-]+:)?Comprobante\b[^>]*>/i.exec(xml)?.[0] ?? '';
    const currency = cfdi.moneda || 'MXN';
    const rate = currency === 'MXN' ? 1 : Number(attribute(root, 'TipoCambio'));
    if (!rate)
        throw new Error(`Está en ${currency} y no trae tipo de cambio`);
    const taxes = { base_16: 0, base_8: 0, base_0: 0, exempt: 0, vat_16: 0, vat_8: 0 };
    for (const row of cfdi.conceptos.flatMap((concept) => concept.traslados)) {
        if (row.impuesto !== '002')
            continue;
        const base = Number(row.base || 0) * rate;
        const amount = Number(row.importe || 0) * rate;
        if (/exento/i.test(row.tipoFactor))
            taxes.exempt += base;
        else if (Number(row.tasaOCuota) >= 0.12) {
            taxes.base_16 += base;
            taxes.vat_16 += amount;
        }
        else if (Number(row.tasaOCuota) > 0) {
            taxes.base_8 += base;
            taxes.vat_8 += amount;
        }
        else
            taxes.base_0 += base;
    }
    for (const key of Object.keys(taxes))
        taxes[key] = (0, ledger_postings_util_1.round2)(taxes[key]);
    const total = (0, ledger_postings_util_1.round2)(Number(cfdi.total) * rate);
    if (!(total > 0))
        throw new Error('La factura está en ceros');
    const vat = (0, ledger_postings_util_1.round2)(taxes.vat_16 + taxes.vat_8);
    const vatWithheld = (0, ledger_postings_util_1.round2)(withheld(xml, '002') * rate);
    const incomeTaxWithheld = (0, ledger_postings_util_1.round2)(withheld(xml, '001') * rate);
    return {
        uuid: cfdi.timbre.uuid.toUpperCase(),
        date: cfdi.fecha.slice(0, 10),
        folio: `${cfdi.serie}${cfdi.folio}` || cfdi.timbre.uuid.slice(0, 8).toUpperCase(),
        rfc: unescape(cfdi.emisor.rfc).toUpperCase(),
        name: unescape(cfdi.emisor.nombre) || cfdi.emisor.rfc,
        receiver_rfc: unescape(cfdi.receptor.rfc).toUpperCase(),
        description: unescape(cfdi.conceptos[0]?.descripcion ?? '').slice(0, 200),
        payment_method: cfdi.metodoPago || 'PUE',
        payment_form: cfdi.formaPago || '',
        total,
        vat,
        vat_withheld: vatWithheld,
        income_tax_withheld: incomeTaxWithheld,
        expense: (0, ledger_postings_util_1.round2)(total - vat + vatWithheld + incomeTaxWithheld),
        tax_detail: {
            ...taxes,
            operation: operationOf(cfdi.emisor.regimenFiscal, incomeTaxWithheld),
            foreign: false,
            vat_withheld: vatWithheld,
        },
    };
}
function operationOf(regime, incomeTaxWithheld) {
    if (regime === '606')
        return '06';
    return regime === '612' && incomeTaxWithheld > 0 ? '03' : '85';
}
function summarizeReceived(raw) {
    const xml = (0, cfdi_xml_parser_1.normalizeCfdiXml)(raw.replace(/^\uFEFF/, ''));
    const cfdi = (0, cfdi_xml_parser_1.parseStampedCfdiXml)(xml);
    const type = (cfdi.tipoComprobante || 'I').slice(0, 1).toUpperCase();
    const payments = xml.match(/<(?:[\w.-]+:)?Pago\b[^>]*>/gi) ?? [];
    return {
        uuid: cfdi.timbre.uuid.toUpperCase(),
        type,
        date: cfdi.fecha.slice(0, 10),
        folio: (`${cfdi.serie}${cfdi.folio}` || cfdi.timbre.uuid.slice(0, 8).toUpperCase()).slice(0, 60),
        rfc: unescape(cfdi.emisor.rfc).toUpperCase(),
        name: (unescape(cfdi.emisor.nombre) || cfdi.emisor.rfc).slice(0, 200),
        receiver_rfc: unescape(cfdi.receptor.rfc).toUpperCase(),
        description: unescape(cfdi.conceptos[0]?.descripcion ?? '').slice(0, 200),
        payment_method: cfdi.metodoPago || null,
        currency: type === 'P' ? attribute(payments[0] ?? '', 'MonedaP') || 'MXN' : cfdi.moneda || 'MXN',
        total: (0, ledger_postings_util_1.round2)(type === 'P'
            ? payments.reduce((sum, tag) => sum + Number(attribute(tag, 'Monto') || 0), 0)
            : Number(cfdi.total || 0)),
    };
}
function settledOn(complement, uuid) {
    for (const [payment] of complement.matchAll(/<(?:[\w.-]+:)?Pago\b[^>]*>[\s\S]*?<\/(?:[\w.-]+:)?Pago>/gi)) {
        const document = (payment.match(/<(?:[\w.-]+:)?DoctoRelacionado\b[^>]*>/gi) ?? []).find((tag) => attribute(tag, 'IdDocumento').toUpperCase() === uuid);
        if (document && Number(attribute(document, 'ImpSaldoInsoluto')) === 0 && attribute(document, 'NumParcialidad') === '1') {
            return attribute(payment, 'FechaPago').slice(0, 10) || null;
        }
    }
    return null;
}
//# sourceMappingURL=received-cfdi.util.js.map