import { DataSource } from 'typeorm';
import { ElectronicInvoiceService } from '../../electronic-invoicing/services/electronic-invoice.service';
import { DownloadComplementsDto, QueryComplementsDto } from '../dto/receivables.dto';
import { ComplementRow } from '../utils/payment-complements.util';
export declare class PaymentComplementsService {
    private readonly dataSource;
    private readonly invoices;
    private readonly logger;
    constructor(dataSource: DataSource, invoices: ElectronicInvoiceService);
    list(tenantId: string, query: QueryComplementsDto): Promise<{
        has_more: boolean;
        complements: ComplementRow[];
    }>;
    download(tenantId: string, dto: DownloadComplementsDto): Promise<{
        buffer: Buffer;
        filename: string;
        type: string;
    }>;
    private pdf;
    private find;
    private toRow;
}
export declare function buildComplementsWorkbook(rows: ComplementRow[], from: string, to: string): Promise<Buffer>;
