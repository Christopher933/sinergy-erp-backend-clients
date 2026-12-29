import { Customer } from '../../../entities/customers/customer.entity';
import { SalesOrder } from '../../../entities/sales-orders/sales-order.entity';
import { SelfInvoiceCfdiLine } from '../../self-invoice/utils/self-invoice-cfdi-xml.util';
export interface OrdersInvoiceInput {
    orders: SalesOrder[];
    customer: Customer;
    serie: string;
    uso_cfdi: string;
    metodo_pago: 'PUE' | 'PPD';
    forma_pago?: string;
    regimen_fiscal?: string;
    as_public?: boolean;
}
export interface OrdersInvoice {
    xml: string;
    receptor: {
        rfc: string;
        nombre: string;
    };
    subtotal: number;
    total: number;
}
export declare function isPublicCustomer(customer: Partial<Customer> | null | undefined): boolean;
export declare function missingFiscalData(customer: Partial<Customer> | null | undefined, regimen?: string): string[];
export declare function buildOrdersInvoice(input: OrdersInvoiceInput): OrdersInvoice;
export declare function remissionLines(order: SalesOrder, ivaOn: boolean, iepsOn: boolean): SelfInvoiceCfdiLine[];
