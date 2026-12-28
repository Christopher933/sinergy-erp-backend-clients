export declare const ORDER_DOCUMENT_KINDS: readonly ["RE", "CN", "CR", "N"];
export type OrderDocumentKind = (typeof ORDER_DOCUMENT_KINDS)[number];
export declare class OrderDocument {
    id: string;
    tenant_id: string;
    sales_order_id: string;
    kind: OrderDocumentKind;
    number: number;
    electronic_invoice_id: string | null;
    collects_cash: boolean;
    created_by: string | null;
    created_at: Date;
    cancelled_at: Date | null;
    cancelled_by: string | null;
}
