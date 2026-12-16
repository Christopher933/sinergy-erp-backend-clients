import { ModuleRef } from '@nestjs/core';
import { DataSource } from 'typeorm';
import { BackgroundProcessLogService, BackgroundProcessTrigger } from '../../background-processes/background-process-log.service';
import { SalesOrderCreationSettingsService } from './sales-order-creation-settings.service';
export declare const STOCK_WAITING_ORDERS_PROCESS = "stock_waiting_orders";
export interface StockWaitRunOptions {
    trigger: BackgroundProcessTrigger;
    userId?: string | null;
    productIds?: string[];
    sourceLabel?: string | null;
}
export interface StockWaitRunResult {
    enabled: boolean;
    checked: number;
    held_orders: number;
    reserved: string[];
}
export declare class SalesOrderStockWaitService {
    private readonly dataSource;
    private readonly moduleRef;
    private readonly creationSettings;
    private readonly logs;
    private readonly logger;
    private readonly running;
    private readonly lastRun;
    constructor(dataSource: DataSource, moduleRef: ModuleRef, creationSettings: SalesOrderCreationSettingsService, logs: BackgroundProcessLogService);
    policy(tenantId: string): Promise<{
        allowOutOfStock: boolean;
        backorders: boolean;
    }>;
    lastRunAt(tenantId: string): Date | null;
    waitingCount(tenantId: string): Promise<number>;
    run(tenantId: string, options: StockWaitRunOptions): Promise<StockWaitRunResult>;
    sweep(): Promise<void>;
    logWaiting(tenantId: string, userId: string, order: {
        id: string;
        folio: string;
    }): Promise<void>;
    afterRelease(tenantId: string, userId: string, order: {
        id: string;
        folio: string;
    }, released: {
        product_id: string;
        quantity: number;
        base_uom_id?: string | null;
    }[]): Promise<void>;
    private process;
    private shortageSql;
    private productNames;
    private uomNames;
    private qty;
}
