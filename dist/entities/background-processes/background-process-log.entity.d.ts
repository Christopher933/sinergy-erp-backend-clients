export declare class BackgroundProcessLog {
    id: string;
    tenant_id: string;
    process_code: string;
    event: string;
    trigger_source: string | null;
    source_label: string | null;
    sales_order_id: string | null;
    sales_order_folio: string | null;
    product_id: string | null;
    product_name: string | null;
    quantity: string | null;
    uom: string | null;
    message: string;
    user_id: string | null;
    created_at: Date;
}
