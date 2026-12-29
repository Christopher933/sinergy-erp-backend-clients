import { PosSalePaymentMethod } from '../../../entities/pos/pos-sale-payment-method.enum';
export declare class QueryReceivablesDto {
    fiscal_configuration_id?: string;
    cut_date?: string;
    bucket_days?: number;
    status?: 'all' | 'overdue' | 'upcoming';
    sale_type?: 'all' | 'credit' | 'cash';
    agent?: string;
    search?: string;
}
export declare class QueryPaymentApplicationDto {
    kind?: 'invoice' | 'remission';
    fiscal_configuration_id?: string;
    search?: string;
}
export declare class ExportReceivablesDto extends QueryReceivablesDto {
    detail?: 'company' | 'branch' | 'document';
}
export declare class QueryStatementDto {
    customer_id?: number;
    scope?: 'company' | 'branch';
    fiscal_configuration_id?: string;
    date_from?: string;
    date_to?: string;
    only_pending?: boolean;
}
export declare class QueryReceivablePaymentsDto {
    date_from: string;
    date_to: string;
    fiscal_configuration_id?: string;
    search?: string;
}
export declare class QueryComplementsDto extends QueryReceivablePaymentsDto {
    state?: 'live' | 'cancelled';
}
export declare class DownloadComplementsDto extends QueryComplementsDto {
    content: 'all' | 'pdf' | 'xml' | 'excel';
    ids?: string[];
}
export declare class CreateReceivablePaymentDto {
    order_ids: string[];
    amounts?: number[];
    amount: number;
    payment_method: PosSalePaymentMethod.TRANSFER | PosSalePaymentMethod.CASH | PosSalePaymentMethod.CHECK | PosSalePaymentMethod.CARD;
    payment_date: string;
    reference_number?: string;
    bank_account_id?: string;
    expected_pending: number;
}
export declare class AssignCollectionAgentDto {
    customer_ids: number[];
    user_id?: string | null;
}
export declare class SaveBankAccountDto {
    fiscal_configuration_id: string;
    name: string;
    bank_name: string;
    bank_rfc: string;
    account_number: string;
    is_active?: boolean;
}
