import { SaveScheduleDto, ScheduleKindDto, SendStatementDto } from './dto/customer-schedule.dto';
import { CustomerScheduleService } from './services/customer-schedule.service';
export declare class CustomerSchedulesController {
    private readonly schedules;
    constructor(schedules: CustomerScheduleService);
    list(query: ScheduleKindDto, req: any): Promise<{
        can_edit: boolean;
        balance?: number | undefined;
        overdue?: number | undefined;
        customer: string;
        due: boolean;
    }[]>;
    get(id: number, query: ScheduleKindDto, req: any): Promise<{
        schedule: {
            frequency: "once" | "weekly" | "biweekly" | "monthly";
            next_date: string;
            note: string | null;
        } | null;
        last_done_at: Date | null;
        can_edit: boolean;
    }>;
    save(id: number, dto: SaveScheduleDto, req: any): Promise<{
        schedule: {
            frequency: "once" | "weekly" | "biweekly" | "monthly";
            next_date: string;
            note: string | null;
        } | null;
        last_done_at: Date | null;
        can_edit: boolean;
    }>;
    remove(id: number, query: ScheduleKindDto, req: any): Promise<void>;
    done(id: number, dto: ScheduleKindDto, req: any): Promise<void>;
    send(id: number, dto: SendStatementDto, req: any): Promise<void>;
}
