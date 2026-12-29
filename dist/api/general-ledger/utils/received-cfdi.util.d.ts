import type { LedgerTaxDetail } from '../../../entities/general-ledger/ledger-entry-document.entity';
export interface ReceivedCfdi {
    uuid: string;
    date: string;
    folio: string;
    rfc: string;
    name: string;
    receiver_rfc: string;
    description: string;
    payment_method: string;
    total: number;
    vat: number;
    vat_withheld: number;
    income_tax_withheld: number;
    expense: number;
    tax_detail: LedgerTaxDetail;
}
export declare function parseReceivedCfdi(raw: string): ReceivedCfdi;
