import type { LedgerConcept, LedgerRule } from '../../api/general-ledger/general-ledger.constants';
export interface LedgerTaxProfile {
    profit_coefficient: number | null;
    tax_losses: number;
    vat_credit: number;
}
export declare class LedgerSettings {
    id: string;
    tenant_id: string;
    fiscal_configuration_id: string;
    cost_method: 'purchases' | 'inventory';
    numbering: 'month' | 'year';
    customer_accounts: 'individual' | 'single';
    vendor_accounts: 'individual' | 'single';
    accounts: Partial<Record<LedgerConcept, string>>;
    rules: LedgerRule[];
    auto_generate: boolean;
    tax_profile: Record<string, LedgerTaxProfile> | null;
    updated_by: string | null;
    created_at: Date;
    updated_at: Date;
}
