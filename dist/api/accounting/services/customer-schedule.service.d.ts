import { DataSource } from 'typeorm';
import { ScheduleKind } from '../../../entities/accounting/customer-schedule.entity';
import { PermissionService } from '../../rbac/services/permission.service';
import { SalesOrderInvoiceEmailService } from '../../sales-orders/services/sales-order-invoice-email.service';
import { SaveScheduleDto } from '../dto/customer-schedule.dto';
import { ReceivablesExportService } from './receivables-export.service';
import { ReceivablesService } from './receivables.service';
interface Actor {
    tenantId: string;
    userId: string;
}
export declare class CustomerScheduleService {
    private readonly dataSource;
    private readonly receivables;
    private readonly exports;
    private readonly permissions;
    private readonly mail;
    constructor(dataSource: DataSource, receivables: ReceivablesService, exports: ReceivablesExportService, permissions: PermissionService, mail: SalesOrderInvoiceEmailService);
    list(actor: Actor, kind: ScheduleKind): Promise<{
        can_edit: boolean;
        balance?: number | undefined;
        overdue?: number | undefined;
        customer: string;
        due: boolean;
    }[]>;
    get(actor: Actor, customerId: number, kind: ScheduleKind): Promise<{
        schedule: {
            frequency: "once" | "weekly" | "biweekly" | "monthly";
            next_date: string;
            note: string | null;
        } | null;
        last_done_at: Date | null;
        can_edit: boolean;
    }>;
    save(actor: Actor, customerId: number, dto: SaveScheduleDto): Promise<{
        schedule: {
            frequency: "once" | "weekly" | "biweekly" | "monthly";
            next_date: string;
            note: string | null;
        } | null;
        last_done_at: Date | null;
        can_edit: boolean;
    }>;
    remove(actor: Actor, customerId: number, kind: ScheduleKind): Promise<void>;
    done(actor: Actor, customerId: number, kind: ScheduleKind): Promise<void>;
    sendStatement(actor: Actor, customerId: number, toEmail: string): Promise<void>;
    private party;
    private isCollectionAdmin;
    private canEdit;
    private assertCanEdit;
}
export {};
