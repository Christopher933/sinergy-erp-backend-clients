import { DataSource } from 'typeorm';
import { LedgerFilingKind } from '../../../entities/general-ledger/ledger-filing.entity';
import { LedgerTaxProfile } from '../../../entities/general-ledger/ledger-settings.entity';
import type { FilingDto, SatFileDto, TaxProfileDto } from '../dto/general-ledger.dto';
import { VatEstimate } from '../utils/tax-estimate.util';
import { LedgerEntriesService } from './ledger-entries.service';
import { LedgerReportsService } from './ledger-reports.service';
import { LedgerSetupService } from './ledger-setup.service';
import { ReceivedInvoicesService } from './received-invoices.service';
export interface ClosingCheck {
    key: 'received' | 'pending' | 'issues' | 'drafts' | 'balanced' | 'sat_codes' | 'diot' | 'vat_vendor' | 'closed';
    ok: boolean;
    count?: number;
    amount?: number;
    details?: string[];
}
export declare class LedgerClosingService {
    private readonly dataSource;
    private readonly setup;
    private readonly entries;
    private readonly reports;
    private readonly received;
    constructor(dataSource: DataSource, setup: LedgerSetupService, entries: LedgerEntriesService, reports: LedgerReportsService, received: ReceivedInvoicesService);
    summary(tenantId: string, fiscalId: string, period: string): Promise<{
        period: string;
        closed: boolean;
        drafts: number;
        vat_settled: boolean;
        checks: ClosingCheck[];
        taxes: {
            profile: LedgerTaxProfile;
            vat: VatEstimate;
            income: number;
            income_tax_supported: boolean;
            income_tax: import("../utils/tax-estimate.util").IncomeTaxEstimate | null;
            withholdings: {
                name: string;
                amount: number;
            }[];
            total: number;
        };
        diot: {
            vendors: import("../utils/diot.util").DiotVendor[];
            issues: number;
        };
        obligations: {
            kind: LedgerFilingKind;
            due_on: string;
            filing: {
                filed_on: string;
                reference: string | null;
                amount: number | null;
            } | null;
        }[];
    }>;
    saveProfile(tenantId: string, dto: TaxProfileDto): Promise<LedgerTaxProfile>;
    saveFiling(tenantId: string, userId: string, dto: FilingDto): Promise<void>;
    removeFiling(tenantId: string, fiscalId: string, period: string, kind: LedgerFilingKind): Promise<void>;
    file(tenantId: string, dto: SatFileDto): Promise<{
        buffer: Buffer;
        filename: string;
        type: string;
    }>;
    createVatEntry(tenantId: string, userId: string, fiscalId: string, period: string): Promise<{
        id: string;
    }>;
    private vatEntry;
    private taxes;
    private vatEstimate;
    private obligations;
    private diot;
    private unlinkedVat;
    private satEntries;
    private trialBalance;
    private accounts;
    private assertNoDrafts;
}
