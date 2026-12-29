/** Con qué trabaja el cliente por default. Al facturar, cada orden puede llevar otra cosa. */
export const CUSTOMER_BILLING_CLASSES = ['invoice_credit', 'invoice_cash', 'remission', 'public'] as const;

export type CustomerBillingClass = (typeof CUSTOMER_BILLING_CLASSES)[number];

export const CUSTOMER_BILLING_CLASS_LABELS: Record<CustomerBillingClass, string> = {
  invoice_credit: 'Factura crédito',
  invoice_cash: 'Factura contado',
  remission: 'Remisión',
  public: 'Factura público',
};

export function classUsesRemission(value: CustomerBillingClass | null | undefined): boolean {
  return value === 'remission';
}

/** Se factura a público en general aunque tenga RFC propio. */
export function classIsPublic(value: CustomerBillingClass | null | undefined): boolean {
  return value === 'public';
}

/** Solo la factura dice si es a crédito; lo demás sigue el crédito del cliente. */
export function classIsCredit(value: CustomerBillingClass | null | undefined, creditCustomer: boolean): boolean {
  if (value === 'invoice_credit') return true;
  return value === 'invoice_cash' ? false : creditCustomer;
}
