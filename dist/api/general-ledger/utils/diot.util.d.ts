import type { LedgerTaxDetail } from '../../../entities/general-ledger/ledger-entry-document.entity';
export interface DiotDocument {
    rfc: string | null;
    name: string | null;
    folio: string | null;
    tax_detail: LedgerTaxDetail;
}
export interface DiotVendor extends Omit<LedgerTaxDetail, 'foreign'> {
    rfc: string;
    name: string;
    documents: number;
}
export interface DiotIssue {
    name: string;
    folio: string | null;
    reason: string;
}
export interface Diot {
    vendors: DiotVendor[];
    issues: DiotIssue[];
    vat: number;
}
export declare const DIOT_FIELDS = 54;
export declare const isRfc: (value: string | null | undefined) => value is string;
export declare function buildDiot(documents: DiotDocument[]): Diot;
export declare function diotText(diot: Diot): string;
