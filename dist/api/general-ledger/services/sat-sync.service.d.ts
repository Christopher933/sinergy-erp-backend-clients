import { DataSource } from 'typeorm';
import { FinkokEncryptionService } from '../../electronic-invoicing/services/finkok-encryption.service';
import type { SatConnectionDto } from '../dto/general-ledger.dto';
import { LedgerSetupService } from './ledger-setup.service';
import { ReceivedInvoicesService } from './received-invoices.service';
import { SatClientService } from './sat-client.service';
export interface SatConnectionView {
    rfc_expires_on: string;
    since: string;
    updated_to: string | null;
    auto_draft: boolean;
    status: 'active' | 'rejected';
    last_sync_at: Date | null;
    last_error: string | null;
    waiting: number;
    failed: Array<{
        id: string;
        from_date: string;
        to_date: string;
        message: string | null;
    }>;
}
export declare class SatSyncService {
    private readonly dataSource;
    private readonly setup;
    private readonly client;
    private readonly received;
    private readonly cipher;
    private readonly logger;
    constructor(dataSource: DataSource, setup: LedgerSetupService, client: SatClientService, received: ReceivedInvoicesService, cipher: FinkokEncryptionService);
    tick(): Promise<void>;
    view(tenantId: string, fiscalId: string): Promise<SatConnectionView | null>;
    connect(tenantId: string, userId: string, dto: SatConnectionDto, files: {
        certificate?: Buffer;
        private_key?: Buffer;
    }): Promise<SatConnectionView>;
    setOptions(tenantId: string, fiscalId: string, autoDraft: boolean): Promise<void>;
    disconnect(tenantId: string, fiscalId: string): Promise<void>;
    syncNow(tenantId: string, fiscalId: string): Promise<SatConnectionView>;
    private start;
    advance(id: string): Promise<void>;
    private run;
    private plan;
    private add;
    private process;
    private save;
    private split;
    private retry;
    private find;
    private get connections();
    private get downloads();
}
