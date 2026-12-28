export type ReceivableCurrency = 'MXN' | 'USD';
export interface ReceivableParty {
    customer_id: number;
    code: string;
    company: string;
    rfc: string | null;
    agent_id: string | null;
    credit_days: number | null;
}
export type ReceivableMovementKind = 'charge' | 'payment' | 'credit_note' | 'reversal' | 'cancellation';
export interface ReceivableMovement {
    id: string;
    date: string;
    kind: ReceivableMovementKind;
    delta: number;
    method: string | null;
    reference: string | null;
}
export interface ReceivableDocument {
    sales_order_id: string;
    fiscal_configuration_id: string;
    customer_id: number;
    folio: string;
    invoice: string | null;
    invoice_id: string | null;
    payment_method: 'PUE' | 'PPD' | null;
    is_credit: boolean;
    status: string;
    currency: ReceivableCurrency;
    date: string;
    due_date: string;
    total: number;
    paid: number;
    balance: number;
    movements: ReceivableMovement[];
}
export interface AgingAmounts {
    overdue: number;
    overdue_buckets: number[];
    upcoming: number;
    upcoming_buckets: number[];
    total: number;
    documents: number;
    max_days_overdue: number;
}
export interface AgingRow extends AgingAmounts {
    key: string;
    currency: ReceivableCurrency;
    customer_id: number;
    customer_ids: number[];
    name: string;
    code: string | null;
    rfc: string | null;
    agent_ids: Array<string | null>;
    credit_days: number | null;
    branches: AgingRow[];
}
export declare function receivableGroupKey(party: Pick<ReceivableParty, 'customer_id' | 'company' | 'rfc'>): string;
export declare function daysBetween(from: string, to: string): number;
export declare function agingBucket(days: number, size: number): number;
export declare function agingBucketLabels(size: number): string[];
export declare function emptyAmounts(): AgingAmounts;
export declare function buildAging(documents: ReceivableDocument[], parties: Map<number, ReceivableParty>, cutDate: string, bucketDays: number): AgingRow[];
export declare function sumAmounts(rows: AgingAmounts[]): AgingAmounts;
export interface StatementRow {
    id: string;
    sales_order_id: string;
    fiscal_configuration_id: string;
    date: string;
    kind: ReceivableMovementKind;
    folio: string;
    invoice: string | null;
    payment_method: 'PUE' | 'PPD' | null;
    is_credit: boolean;
    method: string | null;
    reference: string | null;
    charge: number;
    payment: number;
    balance: number | null;
    due_date: string | null;
    days_overdue: number | null;
}
export interface StatementSection {
    key: string;
    customer_id: number;
    code: string;
    company: string;
    currency: ReceivableCurrency;
    opening: number;
    charges: number;
    payments: number;
    closing: number;
    overdue: number;
    rows: StatementRow[];
}
export declare function buildStatement(documents: ReceivableDocument[], parties: Map<number, ReceivableParty>, range: {
    from: string | null;
    to: string;
}, onlyPending: boolean): StatementSection[];
export declare function isValidClabe(value: string): boolean;
