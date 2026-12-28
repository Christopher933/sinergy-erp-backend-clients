import { DataSource } from 'typeorm';
import { QueryPaymentApplicationDto } from '../dto/receivables.dto';
import { ReceivablesService } from './receivables.service';
export declare class PaymentApplicationService {
    private readonly dataSource;
    private readonly receivables;
    constructor(dataSource: DataSource, receivables: ReceivablesService);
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
            to_weigh: boolean;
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
    private toWeigh;
}
