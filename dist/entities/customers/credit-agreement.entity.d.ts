export declare class CreditAgreement {
    id: string;
    tenant_id: string;
    party_key: string;
    customer_id: number;
    promised_date: string;
    max_debt: number;
    note: string;
    created_by: string;
    created_at: Date;
    cancelled_at: Date | null;
    cancelled_by: string | null;
}
