export declare class InvoiceRemissionsDto {
    customer_id: number;
    order_ids: string[];
    uso_cfdi: string;
    metodo_pago: 'PUE' | 'PPD';
    forma_pago?: string;
    regimen_fiscal?: string;
}
