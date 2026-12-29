import { agreementCovers, assertCreditReleased, creditHoldReasons, decisionStands, loadCreditHolds } from './credit-hold.util';

const ok = { credit_enabled: true, overdue: 0, used: 900, limit: 1000 };

describe('creditHoldReasons', () => {
  it('al corriente y dentro del límite pasa sola', () => {
    expect(creditHoldReasons(ok)).toEqual([]);
    expect(creditHoldReasons({ ...ok, used: 1000 })).toEqual([]);
  });
  it('detiene por vencido, por límite o por las dos', () => {
    expect(creditHoldReasons({ ...ok, overdue: 1 })).toEqual(['overdue']);
    expect(creditHoldReasons({ ...ok, used: 1000.02 })).toEqual(['limit']);
    expect(creditHoldReasons({ ...ok, overdue: 1, used: 2000 })).toEqual(['overdue', 'limit']);
  });
  it('sin crédito activo siempre pide autorización', () => {
    expect(creditHoldReasons({ ...ok, credit_enabled: false })).toEqual(['no_credit']);
  });
});

describe('acuerdos y decisiones', () => {
  const agreement = { promised_date: '2026-12-30', max_debt: '5000.00' };
  it('cubre hasta su fecha y su adeudo máximo', () => {
    expect(agreementCovers(agreement, 5000, '2026-12-30')).toBe(true);
    expect(agreementCovers(agreement, 5000.5, '2026-12-28')).toBe(false);
    expect(agreementCovers(agreement, 100, '2026-12-31')).toBe(false);
    expect(agreementCovers(null, 100, '2026-12-28')).toBe(false);
  });
  it('la autorización aguanta el pesaje, no otra orden más grande', () => {
    expect(decisionStands('approved', 1000, 1100)).toBe(true);
    expect(decisionStands('approved', 1000, 1200)).toBe(false);
    expect(decisionStands('approved', 0, 800)).toBe(true);
    expect(decisionStands('pending', 1000, 1000)).toBe(false);
  });
});

describe('candado de crédito', () => {
  const db = (rows: unknown[]) => ({ query: jest.fn(async () => rows) });
  it('con la regla apagada no consulta nada', async () => {
    const off = db([{ folio: 'OSV-1', status: 'pending' }]);
    await expect(assertCreditReleased(off, { credit_hold: false }, 't', { orderId: 'a' })).resolves.toBeUndefined();
    await expect(loadCreditHolds(off, { credit_hold: false }, 't', ['a'])).resolves.toEqual(new Map());
    expect(off.query).not.toHaveBeenCalled();
  });
  it('dice qué órdenes faltan y cuáles no se autorizaron', async () => {
    const on = { credit_hold: true };
    await expect(assertCreditReleased(db([]), on, 't', { shippingId: 's' })).resolves.toBeUndefined();
    await expect(assertCreditReleased(db([{ folio: 'OSV-1', status: 'pending' }]), on, 't', { shippingId: 's' })).rejects.toThrow('Falta que Cobranza autorice el crédito de: OSV-1');
    await expect(assertCreditReleased(db([{ folio: 'OSV-2', status: 'rejected' }]), on, 't', { orderId: 'a' })).rejects.toThrow('no autorizó');
  });
});
