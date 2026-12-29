"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isPublicCustomer = isPublicCustomer;
exports.missingFiscalData = missingFiscalData;
exports.buildOrdersInvoice = buildOrdersInvoice;
exports.remissionLines = remissionLines;
const common_1 = require("@nestjs/common");
const global_invoice_util_1 = require("../../accounting/utils/global-invoice.util");
const fiscal_tax_policy_util_1 = require("../../billing/utils/fiscal-tax-policy.util");
const advance_cfdi_util_1 = require("../../electronic-invoicing/utils/advance-cfdi.util");
const self_invoice_cfdi_xml_util_1 = require("../../self-invoice/utils/self-invoice-cfdi-xml.util");
const round = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
const PUBLIC_RFC = 'XAXX010101000';
function isPublicCustomer(customer) {
    return customer?.fiscal_rfc?.trim().toUpperCase() === PUBLIC_RFC;
}
function missingFiscalData(customer, regimen) {
    if (isPublicCustomer(customer))
        return [];
    return [
        !customer?.fiscal_rfc?.trim() && 'RFC',
        !customer?.fiscal_razon_social?.trim() && 'razón social',
        !(0, advance_cfdi_util_1.fiveDigitPostalCode)(customer?.fiscal_postal_code) && 'código postal fiscal',
        !(regimen || customer?.fiscal_regimen) && 'régimen fiscal',
    ].filter((value) => !!value);
}
function buildOrdersInvoice(input) {
    const { orders, customer } = input;
    const [first] = orders;
    const fiscal = first.fiscal_configuration;
    const branch = first.billing_branch ?? first.warehouse?.billing_branch ?? null;
    const lugarExpedicion = (0, advance_cfdi_util_1.fiveDigitPostalCode)(branch?.postal_code);
    if (!fiscal?.rfc || !fiscal.fiscal_regime)
        throw new common_1.BadRequestException('A la razón social que factura le falta RFC o régimen.');
    if (!lugarExpedicion)
        throw new common_1.BadRequestException('La sucursal no tiene código postal.');
    const isPublic = !!input.as_public || isPublicCustomer(customer);
    const missing = isPublic ? [] : missingFiscalData(customer, input.regimen_fiscal);
    if (missing.length)
        throw new common_1.BadRequestException(`Al cliente le falta: ${missing.join(', ')}.`);
    if (input.metodo_pago === 'PUE' && (!input.forma_pago || input.forma_pago === '99')) {
        throw new common_1.BadRequestException('Indica con qué se paga.');
    }
    if (isPublic && input.metodo_pago === 'PPD') {
        throw new common_1.BadRequestException('Al público en general solo se le factura con el pago definido: efectivo o transferencia.');
    }
    const fecha = (0, self_invoice_cfdi_xml_util_1.formatCfdiFecha)(new Date());
    const receptor = isPublic
        ? { rfc: PUBLIC_RFC, nombre: 'PUBLICO EN GENERAL', domicilioFiscal: lugarExpedicion, regimenFiscal: '616', usoCfdi: 'S01' }
        : {
            rfc: customer.fiscal_rfc.trim().toUpperCase(),
            nombre: customer.fiscal_razon_social.trim().toUpperCase(),
            domicilioFiscal: (0, advance_cfdi_util_1.fiveDigitPostalCode)(customer.fiscal_postal_code),
            regimenFiscal: input.regimen_fiscal || customer.fiscal_regimen,
            usoCfdi: input.uso_cfdi,
        };
    const xml = (0, self_invoice_cfdi_xml_util_1.buildSelfInvoiceCfdiXml)({
        serie: input.serie,
        folio: first.folio,
        fecha,
        formaPago: input.metodo_pago === 'PPD' ? '99' : input.forma_pago,
        metodoPago: input.metodo_pago,
        lugarExpedicion,
        currency: 'MXN',
        informacionGlobal: isPublic ? { periodicidad: '01', meses: fecha.slice(5, 7), anio: fecha.slice(0, 4) } : null,
        emisor: { rfc: fiscal.rfc, nombre: fiscal.razon_social.trim().toUpperCase(), regimenFiscal: fiscal.fiscal_regime },
        receptor,
        lines: orders.flatMap((order) => remissionLines(order, (0, fiscal_tax_policy_util_1.isFiscalFlagOn)(fiscal.iva_enabled, true), (0, fiscal_tax_policy_util_1.isFiscalFlagOn)(fiscal.ieps_enabled, true))),
    });
    const total = Number((0, global_invoice_util_1.readXmlAttr)(xml.replace(/SubTotal="[^"]*"/, ''), 'Total')) || 0;
    const expected = round(orders.reduce((sum, order) => sum + Number(order.total), 0));
    if (Math.abs(total - expected) > Math.max(1, orders.length * 0.1)) {
        const what = orders.length > 1 ? 'La suma de las remisiones' : 'El total de la orden';
        throw new common_1.BadRequestException(`${what} ($${expected.toFixed(2)}) no coincide con la factura ($${total.toFixed(2)}). Revisa los productos.`);
    }
    return { xml, receptor, subtotal: Number((0, global_invoice_util_1.readXmlAttr)(xml, 'SubTotal')) || 0, total };
}
function remissionLines(order, ivaOn, iepsOn) {
    const lines = (order.line_items ?? []).filter((line) => Number(line.quantity) > 0);
    const gross = lines.reduce((sum, line) => sum + Number(line.quantity) * Number(line.unit_price), 0);
    const discount = Number(order.global_discount_amount) || 0;
    return lines.map((line) => {
        const price = Number(line.unit_price) || 0;
        const share = gross > 0 ? (price / gross) * discount : 0;
        return {
            identifier: order.folio,
            description: line.custom_description?.trim() || line.product?.invoice_description?.trim() || line.product?.name || 'PRODUCTO',
            quantity: Number(line.quantity),
            unitPrice: price,
            discountUnit: (Number(line.discount_unit) || 0) + share,
            ivaPercentage: ivaOn ? Number(line.iva_percentage) || 0 : 0,
            iepsPercentage: iepsOn ? Number(line.ieps_percentage) || 0 : 0,
            satClave: line.product?.sat_clave,
            uomName: line.product_uom?.uom?.name,
        };
    });
}
//# sourceMappingURL=orders-invoice.util.js.map