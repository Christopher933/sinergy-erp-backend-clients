import type { ScheduleFrequency, ScheduleKind } from '../../../entities/accounting/customer-schedule.entity';
export declare class ScheduleKindDto {
    kind: ScheduleKind;
}
export declare class SaveScheduleDto extends ScheduleKindDto {
    frequency: ScheduleFrequency;
    next_date: string;
    note?: string;
}
export declare class SendStatementDto {
    to_email: string;
}
