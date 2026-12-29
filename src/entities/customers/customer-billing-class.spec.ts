import { classIsCredit, classIsPublic, classUsesRemission } from './customer-billing-class';

describe('clasificación del cliente', () => {
  it('distingue remisión y público en general', () => {
    expect([classUsesRemission('remission_cash'), classUsesRemission('invoice_cash'), classUsesRemission(null)]).toEqual([true, false, false]);
    expect([classIsPublic('public_credit'), classIsPublic('invoice_credit'), classIsPublic(undefined)]).toEqual([true, false, false]);
  });

  it('la clasificación manda sobre el crédito; sin ella vale el del cliente', () => {
    expect(classIsCredit('invoice_cash', true)).toBe(false);
    expect(classIsCredit('remission_credit', false)).toBe(true);
    expect(classIsCredit(null, true)).toBe(true);
  });
});
