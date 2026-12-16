import { Repository } from 'typeorm';
import { BackgroundProcessLog } from '../../entities/background-processes/background-process-log.entity';
export type BackgroundProcessEvent = 'run' | 'waiting' | 'hold' | 'reserved' | 'released' | 'error';
export type BackgroundProcessTrigger = 'receipt' | 'cron' | 'manual' | 'cancel' | 'create';
export interface BackgroundProcessLogInput {
    tenantId: string;
    processCode: string;
    event: BackgroundProcessEvent;
    message: string;
    trigger?: BackgroundProcessTrigger | null;
    sourceLabel?: string | null;
    salesOrderId?: string | null;
    salesOrderFolio?: string | null;
    productId?: string | null;
    productName?: string | null;
    quantity?: number | null;
    uom?: string | null;
    userId?: string | null;
}
export interface BackgroundProcessLogQuery {
    process?: string;
    event?: string;
    search?: string;
    page?: number;
    limit?: number;
}
export declare class BackgroundProcessLogService {
    private readonly repo;
    private readonly logger;
    constructor(repo: Repository<BackgroundProcessLog>);
    log(input: BackgroundProcessLogInput): Promise<void>;
    list(tenantId: string, query: BackgroundProcessLogQuery): Promise<{
        data: BackgroundProcessLog[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }>;
    lastActivity(tenantId: string, processCode: string): Promise<Date | null>;
    countSince(tenantId: string, processCode: string, since: Date): Promise<Record<string, number>>;
}
