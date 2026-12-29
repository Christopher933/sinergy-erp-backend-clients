import { classIsCredit, classIsPublic, classUsesRemission } from './customer-billing-class';

describe('clasificación del cliente', () => {
  it('distingue remisión y público en general', () => {
    expect([classUsesRemission('remission'), classUsesRemission('invoice_cash'), classUsesRemission(null)]).toEqual([true, false, false]);
    expect([classIsPublic('public'), classIsPublic('invoice_credit'), classIsPublic(undefined)]).toEqual([true, false, false]);
  });

  it('la factura define el crédito; remisión, público y sin clasificar siguen el del cliente', () => {
    expect([classIsCredit('invoice_cash', true), classIsCredit('invoice_credit', false)]).toEqual([false, true]);
    for (const value of ['remission', 'public', null] as const) {
      expect([classIsCredit(value, true), classIsCredit(value, false)]).toEqual([true, false]);
    }
  });
});
