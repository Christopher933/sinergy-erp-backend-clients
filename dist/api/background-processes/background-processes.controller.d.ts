import { ModuleRef } from '@nestjs/core';
import { BackgroundProcessLogService } from './background-process-log.service';
export declare class BackgroundProcessesController {
    private readonly logs;
    private readonly moduleRef;
    constructor(logs: BackgroundProcessLogService, moduleRef: ModuleRef);
    list(req: any): Promise<{
        code: string;
        name: string;
        description: string;
        module: string;
        enabled: boolean;
        enabled_by: string | null;
        schedule: string;
        waiting_orders: number;
        last_run_at: Date | null;
        last_activity_at: Date | null;
        last_24h: Record<string, number>;
    }[]>;
    logsList(req: any, process?: string, event?: string, search?: string, page?: string, limit?: string): Promise<{
        data: import("../../entities/background-processes/background-process-log.entity").BackgroundProcessLog[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }>;
    run(code: string, req: any): Promise<import("../sales-orders/services/sales-order-stock-wait.service").StockWaitRunResult>;
    private stockWait;
    private assertRead;
}
