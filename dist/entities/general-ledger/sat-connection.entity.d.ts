export declare class SatConnection {
    id: string;
    tenant_id: string;
    fiscal_configuration_id: string;
    certificate: string;
    private_key_encrypted: string;
    private_key_iv: string;
    password_encrypted: string;
    password_iv: string;
    status: 'active' | 'rejected';
    expires_on: string;
    since: string;
    requested_to: string | null;
    auto_draft: boolean;
    last_sync_at: Date | null;
    last_error: string | null;
    created_by: string | null;
    created_at: Date;
    updated_at: Date;
}
