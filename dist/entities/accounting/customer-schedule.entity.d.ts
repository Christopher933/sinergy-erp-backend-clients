export declare const SCHEDULE_KINDS: readonly ["statement", "invoicing"];
export type ScheduleKind = (typeof SCHEDULE_KINDS)[number];
export declare const SCHEDULE_FREQUENCIES: readonly ["once", "weekly", "biweekly", "monthly"];
export type ScheduleFrequency = (typeof SCHEDULE_FREQUENCIES)[number];
export declare class CustomerSchedule {
    id: string;
    tenant_id: string;
    party_key: string;
    customer_id: number;
    kind: ScheduleKind;
    frequency: ScheduleFrequency;
    month_day: number;
    next_date: string | null;
    note: string | null;
    last_done_at: Date | null;
    last_done_by: string | null;
    updated_by: string;
    created_at: Date;
    updated_at: Date;
}
