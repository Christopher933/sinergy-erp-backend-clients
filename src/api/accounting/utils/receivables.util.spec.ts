import {
  agingBucket,
  buildAging,
  buildStatement,
  isValidClabe,
  ReceivableDocument,
  ReceivableParty,
  receivableGroupKey,
  sumAmounts,
} from './receivables.util';

const party = (customer_id: number, code: string, rfc: string | null, agent_id: string | null = null): ReceivableParty => ({
  customer_id,
  code,
  company: rfc === 'CAG191112PY5' ? 'CGE ASOCIADOS' : code,
  rfc,
  agent_id,
  credit_days: 60,
});
const doc = (over: Partial<ReceivableDocument>): ReceivableDocument => ({
  sales_order_id: 'a',
  fiscal_configuration_id: 'f',
  customer_id: 1,
  folio: 'OV-1',
  invoice: null,
  payment_method: null,
  is_credit: true,
  currency: 'MXN',
  date: '2026-11-01',
  due_date: '2026-11-15',
  total: 100,
  paid: 0,
  balance: 100,
  movements: [{ id: 'm', date: '2026-11-01', kind: 'charge', delta: 100, method: null, reference: null }],
  ...over,
});
const parties = new Map([
  [1, party(1, 'BAJIOAURORA', 'CAG191112PY5', 'ana')],
  [2, party(2, 'BAJIOZEISS', 'CAG191112PY5')],
  [3, party(3, 'MOSTRADOR A', 'XAXX010101000')],
  [4, party(4, 'MOSTRADOR B', 'XAXX010101000')],
]);

describe('receivables util', () => {
  it('agrupa por tramos de 7 días como CONTPAQ', () => {
    expect([0, 1, 7, 8, 14, 15, 21, 22, 90].map((days) => agingBucket(days, 7))).toEqual([0, 0, 0, 1, 1, 2, 2, 3, 3]);
  });

  it('junta sucursales por RFC, pero no a los de RFC genérico', () => {
    expect(receivableGroupKey(parties.get(1)!)).toBe(receivableGroupKey(parties.get(2)!));
    expect(receivableGroupKey(parties.get(3)!)).not.toBe(receivableGroupKey(parties.get(4)!));
  });

  it('separa vencido y por vencer; el que vence el día del corte no está vencido', () => {
    const rows = buildAging(
      [
        doc({}),
        doc({ sales_order_id: 'b', customer_id: 2, due_date: '2026-11-20', balance: 50 }),
        doc({ sales_order_id: 'c', customer_id: 2, due_date: '2026-11-30', balance: 25 }),
        doc({ sales_order_id: 'd', customer_id: 2, balance: 0 }),
      ],
      parties,
      '2026-11-20',
      7,
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      name: 'CGE ASOCIADOS',
      code: null,
      overdue: 100,
      overdue_buckets: [100, 0, 0, 0],
      upcoming: 75,
      upcoming_buckets: [50, 25, 0, 0],
      total: 175,
      documents: 3,
      max_days_overdue: 5,
      agent_ids: ['ana', null],
    });
    expect(rows[0].branches.map((row) => [row.code, row.total])).toEqual([['BAJIOAURORA', 100], ['BAJIOZEISS', 75]]);
    expect(sumAmounts(rows[0].branches)).toMatchObject({ total: 175, overdue: 100 });
  });

  it('no mezcla monedas', () => {
    expect(buildAging([doc({}), doc({ currency: 'USD' })], parties, '2026-11-20', 7).map((row) => row.currency)).toEqual(['MXN', 'USD']);
  });

  const paidDoc = doc({
    paid: 40,
    balance: 60,
    movements: [
      { id: 'm1', date: '2026-11-01', kind: 'charge', delta: 100, method: null, reference: null },
      { id: 'm2', date: '2026-11-10', kind: 'payment', delta: -40, method: 'transfer', reference: 'X1' },
    ],
  });
  const settled = doc({
    sales_order_id: 'z',
    folio: 'OV-0',
    date: '2026-10-05',
    paid: 30,
    balance: 0,
    movements: [
      { id: 'z1', date: '2026-10-05', kind: 'charge', delta: 30, method: null, reference: null },
      { id: 'z2', date: '2026-11-03', kind: 'payment', delta: -30, method: 'cash', reference: null },
    ],
  });

  it('estado de cuenta: saldo inicial + cargos − abonos = saldo final', () => {
    const [section] = buildStatement([paidDoc, settled], parties, { from: '2026-11-01', to: '2026-11-20' }, false);
    expect(section).toMatchObject({ opening: 30, charges: 100, payments: 70, closing: 60, overdue: 60 });
    expect(section.opening + section.charges - section.payments).toBe(section.closing);
    expect(section.rows.map((row) => row.id)).toEqual(['m1', 'z2', 'm2']);
    expect(section.rows[0]).toMatchObject({ balance: 60, days_overdue: 5 });
  });

  it('solo pendientes: un renglón por documento y lo anterior al periodo va en el saldo inicial', () => {
    const old = doc({ sales_order_id: 'o', date: '2026-10-01', balance: 15 });
    const [section] = buildStatement([paidDoc, settled, old], parties, { from: '2026-11-01', to: '2026-11-20' }, true);
    expect(section.rows).toHaveLength(1);
    expect(section).toMatchObject({ opening: 15, charges: 100, payments: 40, closing: 75 });
    const [all] = buildStatement([paidDoc, settled, old], parties, { from: null, to: '2026-11-20' }, true);
    expect(all.rows).toHaveLength(2);
  });

  it('valida el dígito verificador de la CLABE', () => {
    expect(isValidClabe('058028930182800170')).toBe(true);
    expect(isValidClabe('058028930182800171')).toBe(false);
    expect(isValidClabe('0580289')).toBe(false);
  });
});
