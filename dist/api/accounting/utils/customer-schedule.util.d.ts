import type { EntityManager } from 'typeorm';
import type { ScheduleFrequency, ScheduleKind } from '../../../entities/accounting/customer-schedule.entity';
export declare function nextScheduleDate(from: string, frequency: ScheduleFrequency, monthDay: number, today: string): string | null;
export declare function completeSchedule(manager: Pick<EntityManager, 'query'>, input: {
    tenantId: string;
    partyKey: string;
    kind: ScheduleKind;
    userId: string;
    today: string;
    early?: boolean;
}): Promise<boolean>;
