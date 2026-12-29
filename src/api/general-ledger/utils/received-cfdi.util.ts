import type { LedgerTaxDetail } from '../../../entities/general-ledger/ledger-entry-document.entity';
import { normalizeCfdiXml, parseStampedCfdiXml } from '../../electronic-invoicing/utils/cfdi-xml.parser';
import { round2 } from './ledger-postings.util';

export interface ReceivedCfdi {
  uuid: string;
  /** AAAA-MM-DD. */
  date: string;
  folio: string;
  rfc: string;
  name: string;
  receiver_rfc: string;
  description: string;
  /** PUE = pagada al facturar; PPD = se paga después. */
  payment_method: string;
  /** Forma de pago del SAT; 01 = efectivo. */
  payment_form: string;
  /** Importes en pesos. */
  total: number;
  vat: number;
  vat_withheld: number;
  income_tax_withheld: number;
  /** Lo que cuesta el gasto: total sin IVA y antes de retenciones. */
  expense: number;
  tax_detail: LedgerTaxDetail;
}

const attribute = (tag: string, name: string): string =>
  new RegExp(`\\b${name}=["']([^"']*)["']`, 'i').exec(tag)?.[1] ?? '';

const unescape = (value: string): string =>
  value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&(?:apos|#39);/g, "'")
    .replace(/&amp;/g, '&')
    .trim();

/** Retenciones del comprobante. Las de cada concepto repiten el importe y se distinguen porque llevan base. */
function withheld(xml: string, tax: string): number {
  return (xml.match(/<(?:[\w.-]+:)?Retencion\b[^>]*>/gi) ?? [])
    .filter((tag) => attribute(tag, 'Impuesto') === tax && !attribute(tag, 'Base'))
    .reduce((sum, tag) => sum + Number(attribute(tag, 'Importe') || 0), 0);
}

/** Lee la factura de un gasto. Lanza un mensaje claro si no se puede contabilizar. */
export function parseReceivedCfdi(raw: string): ReceivedCfdi {
  const xml = normalizeCfdiXml(raw.replace(/^\uFEFF/, ''));
  let cfdi: ReturnType<typeof parseStampedCfdiXml>;
  try {
    cfdi = parseStampedCfdiXml(xml);
  } catch {
    throw new Error('No es el XML de una factura timbrada');
  }
  if (cfdi.tipoComprobante === 'P') throw new Error('Es un complemento de pago. Sube la factura del gasto');
  if (cfdi.tipoComprobante === 'E') throw new Error('Es una nota de crédito. Captúrala como póliza');
  if (cfdi.tipoComprobante !== 'I') throw new Error('No es una factura de ingreso');

  const root = /<(?:[\w.-]+:)?Comprobante\b[^>]*>/i.exec(xml)?.[0] ?? '';
  const currency = cfdi.moneda || 'MXN';
  const rate = currency === 'MXN' ? 1 : Number(attribute(root, 'TipoCambio'));
  if (!rate) throw new Error(`Está en ${currency} y no trae tipo de cambio`);

  const taxes = { base_16: 0, base_8: 0, base_0: 0, exempt: 0, vat_16: 0, vat_8: 0 };
  for (const row of cfdi.conceptos.flatMap((concept) => concept.traslados)) {
    if (row.impuesto !== '002') continue;
    const base = Number(row.base || 0) * rate;
    const amount = Number(row.importe || 0) * rate;
    if (/exento/i.test(row.tipoFactor)) taxes.exempt += base;
    else if (Number(row.tasaOCuota) >= 0.12) {
      taxes.base_16 += base;
      taxes.vat_16 += amount;
    } else if (Number(row.tasaOCuota) > 0) {
      taxes.base_8 += base;
      taxes.vat_8 += amount;
    } else taxes.base_0 += base;
  }
  for (const key of Object.keys(taxes) as Array<keyof typeof taxes>) taxes[key] = round2(taxes[key]);

  const total = round2(Number(cfdi.total) * rate);
  if (!(total > 0)) throw new Error('La factura está en ceros');
  const vat = round2(taxes.vat_16 + taxes.vat_8);
  const vatWithheld = round2(withheld(xml, '002') * rate);
  const incomeTaxWithheld = round2(withheld(xml, '001') * rate);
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
    expense: round2(total - vat + vatWithheld + incomeTaxWithheld),
    tax_detail: {
      ...taxes,
      operation: operationOf(cfdi.emisor.regimenFiscal, incomeTaxWithheld),
      foreign: false,
      vat_withheld: vatWithheld,
    },
  };
}

/** Tipo de operación de la declaración de proveedores según el régimen de quien factura. Se puede cambiar al revisar. */
function operationOf(regime: string, incomeTaxWithheld: number): string {
  if (regime === '606') return '06';
  return regime === '612' && incomeTaxWithheld > 0 ? '03' : '85';
}

export interface ReceivedSummary {
  uuid: string;
  type: string;
  date: string;
  folio: string;
  rfc: string;
  name: string;
  receiver_rfc: string;
  description: string;
  payment_method: string | null;
  currency: string;
  total: number;
}

/** Datos para la lista de recibidos. Sirve para cualquier tipo de comprobante. */
export function summarizeReceived(raw: string): ReceivedSummary {
  const xml = normalizeCfdiXml(raw.replace(/^\uFEFF/, ''));
  const cfdi = parseStampedCfdiXml(xml);
  const type = (cfdi.tipoComprobante || 'I').slice(0, 1).toUpperCase();
  const payments: string[] = xml.match(/<(?:[\w.-]+:)?Pago\b[^>]*>/gi) ?? [];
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
    // Un complemento de pago viene en ceros y moneda XXX: lo que importa es cuánto se pagó.
    currency: type === 'P' ? attribute(payments[0] ?? '', 'MonedaP') || 'MXN' : cfdi.moneda || 'MXN',
    total: round2(
      type === 'P'
        ? payments.reduce((sum, tag) => sum + Number(attribute(tag, 'Monto') || 0), 0)
        : Number(cfdi.total || 0),
    ),
  };
}

/** Día en que un complemento liquidó la factura en un solo pago; null si fue en partes o no la menciona. */
export function settledOn(complement: string, uuid: string): string | null {
  for (const [payment] of complement.matchAll(/<(?:[\w.-]+:)?Pago\b[^>]*>[\s\S]*?<\/(?:[\w.-]+:)?Pago>/gi)) {
    const document = (payment.match(/<(?:[\w.-]+:)?DoctoRelacionado\b[^>]*>/gi) ?? []).find(
      (tag) => attribute(tag, 'IdDocumento').toUpperCase() === uuid,
    );
    if (document && Number(attribute(document, 'ImpSaldoInsoluto')) === 0 && attribute(document, 'NumParcialidad') === '1') {
      return attribute(payment, 'FechaPago').slice(0, 10) || null;
    }
  }
  return null;
}
