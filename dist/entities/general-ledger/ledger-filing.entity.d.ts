export type LedgerFilingKind = 'monthly_taxes' | 'diot' | 'catalog' | 'trial_balance' | 'annual';
export declare class LedgerFiling {
    id: string;
    tenant_id: string;
    fiscal_configuration_id: string;
    period: string;
    kind: LedgerFilingKind;
    filed_on: string;
    reference: string | null;
    amount: number | null;
    filed_by: string | null;
    created_at: Date;
    updated_at: Date;
}
