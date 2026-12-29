import { DataSource } from 'typeorm';
import { QueryPaymentApplicationDto } from '../dto/receivables.dto';
import { OrderDocumentView } from '../../delivery-billing/utils/order-documents.util';
import { ReceivableDocument } from '../utils/receivables.util';
import { OrderDocumentService } from '../../sales-orders/services/order-document.service';
import { ReceivablesService } from './receivables.service';
export declare class PaymentApplicationService {
    private readonly dataSource;
    private readonly receivables;
    private readonly orderDocuments;
    constructor(dataSource: DataSource, receivables: ReceivablesService, orderDocuments: OrderDocumentService);
    companies(tenantId: string, query: QueryPaymentApplicationDto): Promise<{
        companies: import("../utils/payment-application.util").ApplicationCompany[];
    }>;
    documents(tenantId: string, customerId: number, query: QueryPaymentApplicationDto): Promise<{
        customer: {
            id: number;
            name: string;
            razon_social: string | null;
            rfc: string | null;
            postal_code: string | null;
            regimen: string | null;
        };
        documents: {
            branch: string;
            awaits_folio: boolean;
            to_weigh: boolean;
            document_kind: string | null;
            document_folio: string | null;
            sales_order_id: string;
            fiscal_configuration_id: string;
            customer_id: number;
            folio: string;
            invoice: string | null;
            invoice_id: string | null;
            payment_method: "PUE" | "PPD" | null;
            is_credit: boolean;
            status: string;
            currency: import("../utils/receivables.util").ReceivableCurrency;
            date: string;
            due_date: string;
            total: number;
            paid: number;
            balance: number;
        }[];
    }>;
    private numberRemissions;
    private toWeigh;
}
export declare function documentTag(document: Pick<ReceivableDocument, 'invoice_id' | 'payment_method' | 'is_credit'>, views?: OrderDocumentView[]): {
    document_kind: string | null;
    document_folio: string | null;
};
