export declare const CUSTOMER_BILLING_CLASSES: readonly ["invoice_credit", "invoice_cash", "remission_credit", "remission_cash", "public_credit", "public_cash"];
export type CustomerBillingClass = (typeof CUSTOMER_BILLING_CLASSES)[number];
export declare const CUSTOMER_BILLING_CLASS_LABELS: Record<CustomerBillingClass, string>;
export declare function classUsesRemission(value: CustomerBillingClass | null | undefined): boolean;
export declare function classIsPublic(value: CustomerBillingClass | null | undefined): boolean;
export declare function classIsCredit(value: CustomerBillingClass | null | undefined, creditCustomer: boolean): boolean;
