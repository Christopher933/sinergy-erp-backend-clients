import type { OrderDocumentKind } from '../sales-orders/order-document.entity';
export declare const SHIPPING_DOCUMENT_STATUSES: readonly ["pending", "received", "missing"];
export type ShippingDocumentStatus = (typeof SHIPPING_DOCUMENT_STATUSES)[number];
export declare class ShippingDocument {
    id: string;
    tenant_id: string;
    shipping_id: string;
    sales_order_id: string;
    folio: string;
    kind: OrderDocumentKind;
    collects_cash: boolean;
    amount_due: number;
    status: ShippingDocumentStatus;
    amount_expected: number | null;
    amount_received: number | null;
    notes: string | null;
    checked_at: Date | null;
    checked_by: string | null;
    payment_id: string | null;
    created_at: Date;
}
