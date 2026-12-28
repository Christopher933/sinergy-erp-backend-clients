export type ReceivableComplementStatus = 'pending' | 'stamped' | 'none' | 'failed';
export declare class ReceivablePayment {
    id: string;
    tenant_id: string;
    folio: string;
    bank_account_id: string | null;
    complement_status: ReceivableComplementStatus;
    complement_message: string | null;
    created_by: string;
    created_at: Date;
}
