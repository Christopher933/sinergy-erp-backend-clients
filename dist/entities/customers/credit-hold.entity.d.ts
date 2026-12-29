export type CreditHoldStatus = 'pending' | 'approved' | 'rejected' | 'released';
export type CreditHoldReason = 'overdue' | 'limit' | 'no_credit' | 'unchecked';
export declare class CreditHold {
    id: string;
    tenant_id: string;
    sales_order_id: string;
    customer_id: number;
    status: CreditHoldStatus;
    reasons: string;
    order_total: number;
    overdue: number;
    debt: number;
    credit_limit: number | null;
    agreement_id: string | null;
    note: string | null;
    decided_by: string | null;
    decided_at: Date | null;
    created_at: Date;
    updated_at: Date;
}
