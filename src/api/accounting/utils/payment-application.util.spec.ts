import { explicitParts } from '../services/receivable-payment.service';
import { documentTag } from '../services/payment-application.service';
import { buildApplicationCompanies, previousMonthStart } from './payment-application.util';
import { ReceivableDocument, ReceivableParty } from './receivables.util';

const doc = (id: string, customer_id: number, balance: number, extra: Partial<ReceivableDocument> = {}) =>
  ({
    sales_order_id: id,
    folio: id,
    customer_id,
    balance,
    currency: 'MXN',
    due_date: '2026-12-20',
    invoice: null,
    invoice_id: null,
    ...extra,
  }) as ReceivableDocument;
const party = (customer_id: number, code: string, rfc: string | null) => ({ customer_id, code, company: `Empresa ${rfc ?? code}`, rfc }) as ReceivableParty;
const parties = new Map([
  [1, party(1, 'BAJIO NORTE', 'BAJ010101AAA')],
  [2, party(2, 'BAJIO SUR', ' baj010101aaa ')],
  [3, party(3, 'FONDA', 'XAXX010101000')],
  [4, party(4, 'OTRA FONDA', 'XAXX010101000')],
]);

describe('buildApplicationCompanies', () => {
  const documents = [
    doc('OSV-1', 1, 100, { invoice: 'VTI-1', invoice_id: 'f1' }),
    doc('OSV-2', 2, 50, { invoice: 'VTI-1', invoice_id: 'f1' }),
    doc('OSV-3', 2, 25, { due_date: '2026-12-31' }),
    doc('OSV-4', 3, 10),
    doc('OSV-5', 4, 5),
  ];

  it('junta sucursales por RFC y cuenta una vez la factura compartida', () => {
    const rows = buildApplicationCompanies(documents, parties, '2026-12-28');
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ branches: 2, pending: 150, overdue: 150, invoices: 1, remissions: 0 });
  });

  it('el RFC genérico no junta clientes distintos', () => {
    const generic = documents.slice(3).map((row) => ({ ...row, invoice: 'V-1', invoice_id: row.folio }));
    expect(buildApplicationCompanies(generic, parties, '2026-12-28').map((row) => row.pending)).toEqual([10, 5]);
  });

  it('buscar un folio trae a la razón social con su saldo completo', () => {
    expect(buildApplicationCompanies(documents, parties, '2026-12-28', 'osv-2')).toEqual([expect.objectContaining({ pending: 150 })]);
    expect(buildApplicationCompanies(documents, parties, '2026-12-28', 'osv-3')).toEqual([]);
  });

  it('cuenta la remisión pagada que falta facturar y omite la factura pagada', () => {
    const rows = buildApplicationCompanies(
      [doc('A', 1, 0, { total: 80 }), doc('B', 1, 0, { invoice: 'V-2', invoice_id: 'f2' })],
      parties,
      '2026-12-28',
      undefined,
      'remission',
    );
    expect(rows).toEqual([expect.objectContaining({ pending: 80, remissions: 1, invoices: 0 })]);
  });

  it('calcula el inicio del mes anterior', () => {
    expect(previousMonthStart('2027-01-15')).toBe('2026-12-01');
  });
});

describe('documentTag', () => {
  const invoice = { invoice_id: 'f1', payment_method: 'PPD' as const, is_credit: true };
  it('usa el folio propio y clasifica las facturas anteriores a las series', () => {
    const own = [{ id: 'd', kind: 'CR', folio: 'CR-201202', electronic_invoice_id: 'f1' }] as never;
    expect(documentTag(invoice, own)).toEqual({ document_kind: 'CR', document_folio: 'CR-201202' });
    expect(documentTag(invoice).document_kind).toBe('CR');
    expect(documentTag({ ...invoice, payment_method: 'PUE' }).document_kind).toBe('CN');
    expect(documentTag({ ...invoice, invoice_id: null }).document_kind).toBeNull();
  });
});

describe('explicitParts', () => {
  const documents = [doc('A', 1, 100), doc('B', 1, 50.55)];

  it('respeta lo que se puso en cada venta', () => {
    expect(explicitParts(documents, ['B', 'A'], [50.55, 10], 60.55).map((part) => [part.document.folio, part.amount])).toEqual([
      ['B', 50.55],
      ['A', 10],
    ]);
  });

  it('rechaza si no suma, si falta alguna o si pasa del saldo', () => {
    expect(() => explicitParts(documents, ['A', 'B'], [10, 10], 21)).toThrow('no suma');
    expect(() => explicitParts(documents, ['A', 'B'], [10], 10)).toThrow('Falta');
    expect(() => explicitParts(documents, ['B'], [51], 51)).toThrow('pasa de su saldo');
  });
});
