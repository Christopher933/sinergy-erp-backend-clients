import type { LedgerFilingKind } from '../../../entities/general-ledger/ledger-filing.entity';
import type { VatMonth } from './ledger-balances.util';
export interface VatEstimate {
    collected: number;
    paid: number;
    credit_used: number;
    payable: number;
    credit_left: number;
}
export declare function estimateVat(months: VatMonth[], month: number, opening: number): VatEstimate;
export interface IncomeTaxInput {
    income: number;
    coefficient: number | null;
    losses: number;
    previous_payments: number;
}
export interface IncomeTaxEstimate extends IncomeTaxInput {
    profit: number;
    base: number;
    tax: number;
    payable: number;
}
export declare function estimateIncomeTax(input: IncomeTaxInput): IncomeTaxEstimate | null;
export declare function dueDate(kind: LedgerFilingKind, period: string, isCompany: boolean): string;
