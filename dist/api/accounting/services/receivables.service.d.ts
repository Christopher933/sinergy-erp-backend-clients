import { DataSource } from 'typeorm';
import { BankAccount } from '../../../entities/accounting/bank-account.entity';
import { AssignCollectionAgentDto, QueryReceivablePaymentsDto, QueryReceivablesDto, QueryStatementDto, SaveBankAccountDto } from '../dto/receivables.dto';
import { AgingRow, ReceivableDocument, ReceivableParty } from '../utils/receivables.util';
export interface DocumentFilter {
    fiscalConfigurationId?: string;
    customerIds?: number[];
    orderIds?: string[];
    cutDate: string;
    settled?: boolean;
    uninvoicedSince?: string;
}
export interface CollectionAgent {
    id: string;
    name: string;
    email: string | null;
    customers: number;
}
export declare class ReceivablesService {
    private readonly dataSource;
    constructor(dataSource: DataSource);
    aging(tenantId: string, query: QueryReceivablesDto): Promise<{
        settled_customers: ReceivableParty[];
        cut_date: string;
        bucket_days: number;
        bucket_labels: string[];
        rows: AgingRow[];
        totals: {
            overdue: number;
            overdue_buckets: number[];
            upcoming: number;
            upcoming_buckets: number[];
            total: number;
            documents: number;
            max_days_overdue: number;
            currency: import("../utils/receivables.util").ReceivableCurrency;
            customers: number;
        }[];
        agents: CollectionAgent[];
        documents: ReceivableDocument[];
        parties: Map<number, ReceivableParty>;
    }>;
    statement(tenantId: string, query: QueryStatementDto): Promise<{
        date_from: string | null;
        date_to: string;
        only_pending: boolean;
        customer: ReceivableParty | null;
        customer_ids: number[];
        sections: import("../utils/receivables.util").StatementSection[];
        totals: {
            currency: import("../utils/receivables.util").ReceivableCurrency;
            opening: number;
            charges: number;
            payments: number;
            closing: number;
            overdue: number;
        }[];
    }>;
    documents(tenantId: string, filter: DocumentFilter): Promise<{
        documents: ReceivableDocument[];
        parties: Map<number, ReceivableParty>;
    }>;
    payments(tenantId: string, query: QueryReceivablePaymentsDto): Promise<{
        has_more: boolean;
        payments: {
            complement_id: string | null;
            amount: number;
            documents: number;
            customer_id: number;
        }[];
    }>;
    private complementsByPayment;
    agents(tenantId: string): Promise<CollectionAgent[]>;
    assignAgent(tenantId: string, dto: AssignCollectionAgentDto): Promise<{
        updated: number;
    }>;
    agentPortfolio(tenantId: string): Promise<ReceivableParty[]>;
    bankAccounts(tenantId: string): Promise<BankAccount[]>;
    saveBankAccount(tenantId: string, dto: SaveBankAccountDto, id?: string): Promise<BankAccount>;
    filterDocuments(documents: ReceivableDocument[], parties: Map<number, ReceivableParty>, query: QueryReceivablesDto, cutDate: string): ReceivableDocument[];
    private searchCustomers;
    private party;
    relatedCustomers(tenantId: string, id: number, scope: 'company' | 'branch'): Promise<number[]>;
    private invoicesByOrder;
}
export type AgingReport = Awaited<ReturnType<ReceivablesService['aging']>>;
export type StatementReport = Awaited<ReturnType<ReceivablesService['statement']>>;
export type { AgingRow };
