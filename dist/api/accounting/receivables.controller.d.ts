import { AssignCollectionAgentDto, CreateReceivablePaymentDto, ExportReceivablesDto, QueryReceivablePaymentsDto, QueryReceivablesDto, QueryStatementDto, SaveBankAccountDto } from './dto/receivables.dto';
import { ReceivablePaymentService } from './services/receivable-payment.service';
import { ReceivablesExportService } from './services/receivables-export.service';
import { ReceivablesService } from './services/receivables.service';
export declare class ReceivablesController {
    private readonly receivables;
    private readonly exports;
    private readonly payments;
    constructor(receivables: ReceivablesService, exports: ReceivablesExportService, payments: ReceivablePaymentService);
    aging(query: QueryReceivablesDto, req: any): Promise<{
        settled_customers: import("./utils/receivables.util").ReceivableParty[];
        cut_date: string;
        bucket_days: number;
        bucket_labels: string[];
        rows: import("./utils/receivables.util").AgingRow[];
        totals: {
            overdue: number;
            overdue_buckets: number[];
            upcoming: number;
            upcoming_buckets: number[];
            total: number;
            documents: number;
            max_days_overdue: number;
            currency: import("./utils/receivables.util").ReceivableCurrency;
            customers: number;
        }[];
        agents: import("./services/receivables.service").CollectionAgent[];
    }>;
    agingExcel(query: ExportReceivablesDto, req: any, res: any): Promise<void>;
    statement(query: QueryStatementDto, req: any): Promise<{
        date_from: string | null;
        date_to: string;
        only_pending: boolean;
        customer: import("./utils/receivables.util").ReceivableParty | null;
        customer_ids: number[];
        sections: import("./utils/receivables.util").StatementSection[];
        totals: {
            currency: import("./utils/receivables.util").ReceivableCurrency;
            opening: number;
            charges: number;
            payments: number;
            closing: number;
            overdue: number;
        }[];
    }>;
    statementExcel(query: QueryStatementDto, req: any, res: any): Promise<void>;
    statementPdf(query: QueryStatementDto, req: any, res: any): Promise<void>;
    listPayments(query: QueryReceivablePaymentsDto, req: any): Promise<{
        has_more: boolean;
        payments: {
            amount: number;
            documents: number;
            customer_id: number;
        }[];
    }>;
    createPayment(dto: CreateReceivablePaymentDto, req: any): Promise<{
        id: string;
        folio: string;
        amount: number;
        orders: {
            folio: string;
            amount: number;
            balance: number;
        }[];
        failure: string | null;
        complement: {
            status: import("../../entities/accounting/receivable-payment.entity").ReceivableComplementStatus;
            message: string | null;
        };
    }>;
    assignAgent(dto: AssignCollectionAgentDto, req: any): Promise<{
        updated: number;
    }>;
    agentsExcel(req: any, res: any): Promise<void>;
    importAgents(file: {
        buffer?: Buffer;
    } | undefined, req: any): Promise<{
        updated: number;
        unchanged: number;
        errors: string[];
    }>;
    bankAccounts(req: any): Promise<import("../../entities/accounting/bank-account.entity").BankAccount[]>;
    createBankAccount(dto: SaveBankAccountDto, req: any): Promise<import("../../entities/accounting/bank-account.entity").BankAccount>;
    updateBankAccount(id: string, dto: SaveBankAccountDto, req: any): Promise<import("../../entities/accounting/bank-account.entity").BankAccount>;
    private send;
}
