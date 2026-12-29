import { assertCashReturned, assertReadyToDepart, departureDocuments } from './delivery-gate.util';

const OFF = { billing_before_departure: false, cash_return: false, credit_hold: false };
const ON = { billing_before_departure: true, cash_return: true, credit_hold: false };

/** Dos órdenes; solo la primera tiene remisión. */
function manager(documented: string[]) {
  return {
    query: jest.fn(async (sql: string) => {
      if (sql.includes('SELECT DISTINCT so.id')) return [{ id: 'a', folio: 'OSV-1' }, { id: 'b', folio: 'OSV-2' }];
      if (sql.includes('SELECT DISTINCT sales_order_id')) return [{ sales_order_id: 'a' }, { sales_order_id: 'b' }];
      if (sql.includes('FROM order_documents')) {
        return documented.map((id, index) => ({ id: `d${id}`, sales_order_id: id, kind: 'RE', number: index + 1, collects_cash: 1 }));
      }
      if (sql.includes('AS balance')) return documented.map((id) => ({ id, balance: '100.50' }));
      return [];
    }),
  };
}

describe('candado de salida', () => {
  it('con la regla apagada no consulta ni detiene nada', async () => {
    const db = manager([]);
    await expect(assertReadyToDepart(db, OFF, 't', 's')).resolves.toBeUndefined();
    await expect(departureDocuments(db, OFF, 't', 's')).resolves.toBeNull();
    expect(db.query).not.toHaveBeenCalled();
  });

  it('dice qué órdenes no tienen documento', async () => {
    await expect(assertReadyToDepart(manager(['a']), ON, 't', 's')).rejects.toThrow('OSV-2');
  });

  it('con todo listo guarda la hoja con el efectivo por cobrar', async () => {
    const db = manager(['a', 'b']);
    await assertReadyToDepart(db, ON, 't', 's');
    const inserts = (db.query.mock.calls as unknown[][]).filter(([sql]) => String(sql).includes('INSERT INTO shipping_documents'));
    expect(inserts).toHaveLength(2);
    expect((inserts[0][1] as unknown[]).slice(3)).toEqual(['a', 'RE-1', 'RE', 1, 100.5]);
  });
});

describe('candado de cierre', () => {
  it('con la regla apagada cierra como siempre', () => {
    expect(() => assertCashReturned(OFF, { cash_closed_at: null })).not.toThrow();
  });
  it('con la regla encendida espera a Caja', () => {
    expect(() => assertCashReturned(ON, { cash_closed_at: null })).toThrow('Caja');
    expect(() => assertCashReturned(ON, { cash_closed_at: new Date() })).not.toThrow();
  });
});
