import { DataSource } from 'typeorm';
import { ReceivableComplementStatus } from '../../../entities/accounting/receivable-payment.entity';
import { PaymentComplementService } from '../../sales-orders/services/payment-complement.service';
import { OrderDocumentService } from '../../sales-orders/services/order-document.service';
import { SalesOrderService } from '../../sales-orders/services/sales-order.service';
import { CreateReceivablePaymentDto } from '../dto/receivables.dto';
import { ReceivableDocument } from '../utils/receivables.util';
import { ReceivablesService } from './receivables.service';
export interface PaymentPart {
    document: ReceivableDocument;
    amount: number;
}
export declare function distributePayment(documents: ReceivableDocument[], amount: number): PaymentPart[];
export declare function explicitParts(documents: ReceivableDocument[], orderIds: string[], amounts: number[], total: number): PaymentPart[];
export declare class ReceivablePaymentService {
    private readonly dataSource;
    private readonly receivables;
    private readonly salesOrders;
    private readonly complements;
    private readonly orderDocuments;
    private readonly logger;
    constructor(dataSource: DataSource, receivables: ReceivablesService, salesOrders: SalesOrderService, complements: PaymentComplementService, orderDocuments: OrderDocumentService);
    create(tenantId: string, userId: string, dto: CreateReceivablePaymentDto): Promise<{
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
            status: ReceivableComplementStatus;
            message: string | null;
            invoice_ids: string[];
        };
    }>;
    private register;
    private stampComplement;
    private account;
    private createHeader;
    private exclusive;
}
