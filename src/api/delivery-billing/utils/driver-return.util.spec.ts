import { closeBlockers, DriverReturnBase, expectedCash, ReturnDocument, summarizeReturn } from './driver-return.util';

const doc = (patch: Partial<ReturnDocument>): ReturnDocument => ({
  id: 'x', sales_order_id: 'o', order_folio: 'OSV-1', customer_name: 'C', folio: 'CN-1', kind: 'CN', collects_cash: true, amount_due: 100,
  expected: 100, balance: 100, amount_received: 100, outcome: 'delivered', status: 'received', notes: null, payment_id: null, ...patch,
});
const view = (documents: ReturnDocument[]) => summarizeReturn({ documents } as DriverReturnBase);

describe('efectivo del chofer', () => {
  it('no cobra lo no entregado ni lo que el cliente ya no quiso', () => {
    const base = { collects: true, balance: 500, dropped: 0, outcome: 'delivered' as const };
    expect(expectedCash(base)).toBe(500);
    expect(expectedCash({ ...base, outcome: 'partial', dropped: 120.5 })).toBe(379.5);
    expect(expectedCash({ ...base, outcome: 'not_delivered' })).toBe(0);
    expect(expectedCash({ ...base, collects: false })).toBe(0);
  });

  it('suma lo que debe entregar y lo que entregó', () => {
    const result = view([doc({}), doc({ kind: 'RE', expected: 50.25, amount_received: 50 }), doc({ kind: 'CR', collects_cash: false, expected: 0, amount_received: null })]);
    expect(result.counts).toEqual({ RE: 1, CN: 1, CR: 1, N: 0 });
    expect([result.cash_expected, result.cash_received]).toEqual([150.25, 150]);
  });
});

describe('cierre de Caja', () => {
  it('con todo recibido y el dinero exacto, cierra', () => {
    expect(closeBlockers(view([doc({}), doc({ collects_cash: false, amount_received: null, expected: 0 })]))).toEqual([]);
  });
  it('no cierra con documentos pendientes, perdidos o sin generar', () => {
    expect(closeBlockers(view([doc({ status: 'pending' })]))[0]).toContain('Falta revisar: CN-1');
    expect(closeBlockers(view([doc({ status: 'missing' })]))[0]).toContain('No aparece: CN-1');
    expect(closeBlockers(view([doc({ id: null, folio: null })]))[0]).toContain('OSV-1');
  });
  it('pide nota si falta dinero y no acepta más de lo que se debe', () => {
    expect(closeBlockers(view([doc({ amount_received: 80 })]))[0]).toContain('faltan $20.00');
    expect(closeBlockers(view([doc({ amount_received: 80, notes: 'pagó con vale' })]))).toEqual([]);
    expect(closeBlockers(view([doc({ amount_received: 130, notes: 'propina' })]))[0]).toContain('solo debe $100.00');
  });
});
