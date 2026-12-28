import { PaymentComplementPdfPayment } from '../../electronic-invoicing/utils/payment-cfdi.util';
export type ComplementState = 'live' | 'cancelling' | 'cancelled';
export interface ComplementDocumentRow {
    uuid: string;
    folio: string;
    installment: number;
    paid: number;
    balance: number;
    currency: string;
}
export interface ComplementRow {
    id: string;
    issued_at: string;
    folio: string;
    uuid: string | null;
    issuer_rfc: string;
    customer: string;
    rfc: string;
    payment_date: string;
    methods: string[];
    reference: string;
    amount: number;
    currency: string;
    state: ComplementState;
    demo: boolean;
    documents: ComplementDocumentRow[];
}
export declare function complementAmount(payments: PaymentComplementPdfPayment[]): {
    amount: number;
    currency: string;
};
export declare function complementDocuments(payments: PaymentComplementPdfPayment[]): ComplementDocumentRow[];
export declare function complementState(stampStatus: string, satStatus: string | null): ComplementState;
export declare function matchesComplement(row: ComplementRow, search: string): boolean;
export declare function complementFileName(row: ComplementRow): string;
export declare function complementFolder(row: ComplementRow, manyIssuers: boolean, kind: 'PDF' | 'XML'): string;
