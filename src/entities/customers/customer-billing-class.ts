/** Con qué trabaja el cliente. De aquí parte Facturación; cada orden puede indicar otra cosa. */
export const CUSTOMER_BILLING_CLASSES = [
  'invoice_credit',
  'invoice_cash',
  'remission_credit',
  'remission_cash',
  'public_credit',
  'public_cash',
] as const;

export type CustomerBillingClass = (typeof CUSTOMER_BILLING_CLASSES)[number];

export const CUSTOMER_BILLING_CLASS_LABELS: Record<CustomerBillingClass, string> = {
  invoice_credit: 'Factura crédito',
  invoice_cash: 'Factura contado',
  remission_credit: 'Remisión crédito',
  remission_cash: 'Remisión contado',
  public_credit: 'Factura público crédito',
  public_cash: 'Factura público contado',
};

export function classUsesRemission(value: CustomerBillingClass | null | undefined): boolean {
  return !!value?.startsWith('remission_');
}

/** Se factura a público en general aunque tenga RFC propio. */
export function classIsPublic(value: CustomerBillingClass | null | undefined): boolean {
  return !!value?.startsWith('public_');
}

/** Crédito según la clasificación; sin clasificar, según el crédito del cliente. */
export function classIsCredit(value: CustomerBillingClass | null | undefined, creditCustomer: boolean): boolean {
  return value ? value.endsWith('_credit') : creditCustomer;
}
