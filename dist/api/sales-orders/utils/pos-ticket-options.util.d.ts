export interface PosTicketOptions {
    header_text: string;
    show_rfc: boolean;
    show_date: boolean;
    show_address: boolean;
    show_phone: boolean;
    show_column_headers: boolean;
    show_quantity_price: boolean;
    show_totals_breakdown: boolean;
    show_payments: boolean;
    show_counts: boolean;
    show_sale_info: boolean;
    show_customer: boolean;
    show_notes: boolean;
    footer_text: string;
    show_invoice_qr: boolean;
    text_bold: boolean;
    text_tall: boolean;
}
export declare const DEFAULT_FOOTER_TEXT: string;
export declare const FULL_TICKET_OPTIONS: PosTicketOptions;
export declare const SHORT_TICKET_OPTIONS: PosTicketOptions;
export declare function sanitizeTicketOptions(raw: unknown): Partial<PosTicketOptions>;
export interface PosTicketSettingsRowLike {
    fiscal_configuration_id: string | null;
    billing_branch_id: string | null;
    options: unknown;
}
export declare function resolveTicketOptions(rows: PosTicketSettingsRowLike[], fiscalConfigurationId: string | null | undefined, billingBranchId: string | null | undefined): PosTicketOptions;
