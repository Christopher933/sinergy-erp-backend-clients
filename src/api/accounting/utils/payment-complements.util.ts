import { PaymentComplementPdfPayment } from '../../electronic-invoicing/utils/payment-cfdi.util';

export type ComplementState = 'live' | 'cancelling' | 'cancelled';

export interface ComplementDocumentRow {
  uuid: string;
  folio: string;
  installment: number;
  paid: number;
  balance: number;
  currency: string;
}

export interface ComplementRow {
  id: string;
  /** Emisión del CEP, hora local del XML. */
  issued_at: string;
  folio: string;
  uuid: string | null;
  issuer_rfc: string;
  customer: string;
  rfc: string;
  payment_date: string;
  /** Claves SAT de forma de pago. */
  methods: string[];
  reference: string;
  amount: number;
  currency: string;
  state: ComplementState;
  demo: boolean;
  documents: ComplementDocumentRow[];
}

const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
const plain = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Lo que cobró el CEP: en su moneda; si mezcla monedas, todo en pesos. */
export function complementAmount(payments: PaymentComplementPdfPayment[]): { amount: number; currency: string } {
  const currencies = [...new Set(payments.map((payment) => payment.moneda))];
  if (currencies.length <= 1) {
    return { amount: round(payments.reduce((total, payment) => total + (Number(payment.monto) || 0), 0)), currency: currencies[0] ?? 'MXN' };
  }
  return {
    amount: round(payments.reduce((total, payment) => total + round((Number(payment.monto) || 0) * (Number(payment.tipoCambio) || 1)), 0)),
    currency: 'MXN',
  };
}

export function complementDocuments(payments: PaymentComplementPdfPayment[]): ComplementDocumentRow[] {
  return payments.flatMap((payment) =>
    payment.documentos.map((document) => ({
      uuid: document.uuid,
      folio: [document.serie, document.folio].filter(Boolean).join('-') || document.uuid.slice(0, 8),
      installment: Number(document.parcialidad) || 1,
      paid: Number(document.pagado) || 0,
      balance: Number(document.saldo) || 0,
      currency: document.moneda,
    })),
  );
}

export function complementState(stampStatus: string, satStatus: string | null): ComplementState {
  if (stampStatus === 'cancelled' || satStatus === 'Cancelado') return 'cancelled';
  return stampStatus === 'cancel_pending' ? 'cancelling' : 'live';
}

/** Cliente, RFC, folio o UUID del CEP o de cualquiera de sus facturas. */
export function matchesComplement(row: ComplementRow, search: string): boolean {
  const term = plain(search.trim());
  if (!term) return true;
  return [row.customer, row.rfc, row.folio, row.uuid ?? '', row.reference, ...row.documents.flatMap((item) => [item.folio, item.uuid])].some(
    (value) => plain(value).includes(term),
  );
}

/** `2026-12-23_CP-PAG-00001_FIN150408L83_1EAC1C6D`: ordena por fecha y no se repite. */
export function complementFileName(row: ComplementRow): string {
  return [row.issued_at.slice(0, 10), row.folio, row.rfc, (row.uuid ?? row.id).slice(0, 8)]
    .map((part) => part.replace(/[^A-Za-z0-9&Ññ-]+/g, '-'))
    .join('_');
}

/** Carpeta dentro del ZIP: por empresa solo si hay varias; los cancelados aparte. */
export function complementFolder(row: ComplementRow, manyIssuers: boolean, kind: 'PDF' | 'XML'): string {
  return [manyIssuers ? row.issuer_rfc : '', row.state === 'cancelled' ? 'Cancelados' : '', kind].filter(Boolean).join('/');
}
