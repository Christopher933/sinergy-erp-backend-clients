import { DataSource } from 'typeorm';
import { ElectronicInvoiceService } from '../../electronic-invoicing/services/electronic-invoice.service';
import { DocumentFormatsService } from '../../document-formats/document-formats.service';
import { InvoiceRemissionsDto } from '../dto/remission.dto';
import { OrderDocumentService } from './order-document.service';
import { SalesOrderCreationSettingsService } from './sales-order-creation-settings.service';
import { SalesOrderPdfService } from './sales-order-pdf.service';
import { SalesOrderService } from './sales-order.service';
export declare const REMISSION_PDF_LABELS: {
    title: string;
    subtitle: string;
};
export declare class RemissionService {
    private readonly dataSource;
    private readonly salesOrders;
    private readonly invoices;
    private readonly orderPdf;
    private readonly settings;
    private readonly documents;
    private readonly formats;
    constructor(dataSource: DataSource, salesOrders: SalesOrderService, invoices: ElectronicInvoiceService, orderPdf: SalesOrderPdfService, settings: SalesOrderCreationSettingsService, documents: OrderDocumentService, formats: DocumentFormatsService);
    pdf(tenantId: string, orderId: string): Promise<{
        buffer: Buffer;
        fileName: string;
    }>;
    documentPdf(tenantId: string, orderId: string, folio: string | null, redeliveryId?: string | null): Promise<{
        buffer: Buffer;
        fileName: string;
    }>;
    private onlyRedelivered;
    invoice(tenantId: string, userId: string, dto: InvoiceRemissionsDto): Promise<{
        id: string;
        sales_order_id: string;
        folio: string;
        uuid: string | null;
        total: number;
        orders: string[];
    }>;
    private selected;
    private states;
    private customer;
    private assertEnabled;
    private exclusive;
}
