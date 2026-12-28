import { DataSource } from 'typeorm';
import { SalesOrder } from '../../../entities/sales-orders/sales-order.entity';
import { ElectronicInvoiceService } from '../../electronic-invoicing/services/electronic-invoice.service';
import { SelfInvoiceCfdiLine } from '../../self-invoice/utils/self-invoice-cfdi-xml.util';
import { InvoiceRemissionsDto } from '../dto/remission.dto';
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
    constructor(dataSource: DataSource, salesOrders: SalesOrderService, invoices: ElectronicInvoiceService, orderPdf: SalesOrderPdfService, settings: SalesOrderCreationSettingsService);
    pdf(tenantId: string, orderId: string): Promise<{
        buffer: Buffer;
        fileName: string;
    }>;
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
export declare function remissionLines(order: SalesOrder, ivaOn: boolean, iepsOn: boolean): SelfInvoiceCfdiLine[];
