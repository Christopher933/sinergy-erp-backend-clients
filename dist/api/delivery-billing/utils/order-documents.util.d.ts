import type { EntityManager } from 'typeorm';
import type { OrderDocumentKind } from '../../../entities/sales-orders/order-document.entity';
export interface OrderDocumentView {
    id: string | null;
    sales_order_id: string;
    kind: OrderDocumentKind;
    folio: string;
    electronic_invoice_id: string | null;
    collects_cash: boolean;
    redelivery_id: string | null;
    created_at: string | null;
}
export type BillingDocument = 'invoice' | 'remission' | 'notice';
export type BillingTerms = 'cash' | 'credit';
interface OrderHint {
    is_credit?: boolean | number | null;
    delivery_payment?: string | null;
}
export declare function documentFolio(kind: OrderDocumentKind, number: number): string;
export declare function isInvoiceKind(kind: OrderDocumentKind | null | undefined): boolean;
export declare function orderTerms(order: OrderHint, creditCustomer: boolean): BillingTerms;
export declare function invoiceKind(xml: string, terms: BillingTerms): OrderDocumentKind;
export declare function withSeriesAndFolio(xml: string, series: string, folio: string): string;
export declare function loadOrderDocuments(manager: Pick<EntityManager, 'query'>, tenantId: string, orderIds: string[]): Promise<Map<string, OrderDocumentView[]>>;
export declare function currentDocument(documents: OrderDocumentView[] | undefined, redeliveryId?: string | null): OrderDocumentView | null;
export declare function loadOrderBalances(manager: Pick<EntityManager, 'query'>, tenantId: string, orderIds: string[]): Promise<Map<string, number>>;
export {};
