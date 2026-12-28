import { DataSource } from 'typeorm';
import { ExportReceivablesDto, QueryStatementDto } from '../dto/receivables.dto';
import { StatementRow } from '../utils/receivables.util';
import { AgingReport, ReceivablesService, StatementReport } from './receivables.service';
export declare function statementConcept(row: Pick<StatementRow, 'kind' | 'is_credit' | 'invoice' | 'method'>): string;
export declare class ReceivablesExportService {
    private readonly receivables;
    private readonly dataSource;
    constructor(receivables: ReceivablesService, dataSource: DataSource);
    agingExcel(tenantId: string, query: ExportReceivablesDto): Promise<{
        buffer: Buffer;
        filename: string;
    }>;
    statementExcel(tenantId: string, query: QueryStatementDto): Promise<{
        buffer: Buffer;
        filename: string;
    }>;
    statementPdf(tenantId: string, query: QueryStatementDto): Promise<{
        buffer: Buffer;
        filename: string;
    }>;
    agentsExcel(tenantId: string): Promise<Buffer>;
    importAgents(tenantId: string, file: Buffer): Promise<{
        updated: number;
        unchanged: number;
        errors: string[];
    }>;
    private statementName;
    private companyName;
}
export declare function buildAgingWorkbook(report: AgingReport, company: string, detail: 'company' | 'branch' | 'document'): Promise<Buffer>;
export declare function buildStatementWorkbook(report: StatementReport, company: string): Promise<Buffer>;
export declare function statementPdfDefinition(report: StatementReport, company: string): any;
export declare function renderPdf(definition: any): Promise<Buffer>;
