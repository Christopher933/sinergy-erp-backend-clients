import { DataSource } from 'typeorm';
import { PermissionService } from '../../rbac/services/permission.service';
export interface AssistantCaller {
    tenantId: string;
    userId: string;
    name: string;
}
export type AssistantAction = {
    type: 'create_driver';
    data: {
        first_name: string;
        last_name: string;
        email: string;
        phone: string;
        driver_license_number: string;
        driver_rfc: string;
    };
} | {
    type: 'navigate';
    label: string;
    url: string;
    query?: Record<string, string>;
};
export interface ToolRunResult {
    content: unknown;
    action?: AssistantAction;
}
export declare class AssistantToolsService {
    private readonly dataSource;
    private readonly permissions;
    private readonly logger;
    constructor(dataSource: DataSource, permissions: PermissionService);
    private readonly tools;
    available(caller: AssistantCaller): Promise<{
        name: string;
        description: string;
        input_schema: Record<string, unknown>;
    }[]>;
    run(caller: AssistantCaller, name: string, input: Record<string, unknown>): Promise<ToolRunResult>;
    private can;
    private salesSummary;
    private findSalesOrders;
    private getSalesOrder;
    private findCustomers;
    private findProducts;
    private listDrivers;
    private prepareDriver;
    private startSalesOrder;
}
