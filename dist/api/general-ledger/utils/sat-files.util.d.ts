import type { LedgerNature } from '../../../entities/general-ledger/ledger-account.entity';
import type { TrialBalanceRow } from './ledger-balances.util';
export interface SatAccount {
    id: string;
    parent_id: string | null;
    code: string;
    name: string;
    nature: LedgerNature;
    sat_code: string | null;
}
export interface SatFileScope {
    rfc: string;
    period: string;
}
export declare const SAT_LEVELS = 2;
export declare const escapeXml: (value: string) => string;
export declare function accountLevels(accounts: Array<Pick<SatAccount, 'id' | 'parent_id'>>): Map<string, number>;
export declare function reportedAccounts<T extends SatAccount>(accounts: T[]): Array<T & {
    level: number;
}>;
export declare const invalidSatAccounts: (accounts: SatAccount[]) => SatAccount[];
export declare function catalogXml(scope: SatFileScope, accounts: SatAccount[]): string;
export declare function trialBalanceXml(scope: SatFileScope, rows: TrialBalanceRow[]): string;
export interface SatEntry {
    number: string;
    date: string;
    concept: string;
    lines: Array<{
        code: string;
        account: string;
        description: string | null;
        debit: number;
        credit: number;
    }>;
    invoices: Array<{
        uuid: string;
        rfc: string;
        total: number;
    }>;
}
export declare function entriesXml(scope: SatFileScope, request: {
    type: 'AF' | 'FC' | 'DE' | 'CO';
    number: string;
}, entries: SatEntry[]): string;
export declare const REQUEST_NUMBER: {
    order: RegExp;
    process: RegExp;
};
export declare const satFileName: (scope: SatFileScope, kind: "CT" | "BN" | "PL") => string;
