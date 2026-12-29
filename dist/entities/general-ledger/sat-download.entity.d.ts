export type SatDownloadKind = 'invoices' | 'cancelled';
export type SatDownloadStatus = 'open' | 'done' | 'failed';
export declare class SatDownload {
    id: string;
    connection_id: string;
    kind: SatDownloadKind;
    from_date: string;
    to_date: string;
    status: SatDownloadStatus;
    sat_id: string | null;
    saved_packages: string[] | null;
    invoice_count: number;
    attempts: number;
    message: string | null;
    requested_at: Date | null;
    created_at: Date;
    updated_at: Date;
}
