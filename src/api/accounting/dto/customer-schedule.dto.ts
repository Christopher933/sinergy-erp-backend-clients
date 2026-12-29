import { IsDateString, IsEmail, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { SCHEDULE_FREQUENCIES, SCHEDULE_KINDS } from '../../../entities/accounting/customer-schedule.entity';
import type { ScheduleFrequency, ScheduleKind } from '../../../entities/accounting/customer-schedule.entity';

export class ScheduleKindDto {
  @IsIn(SCHEDULE_KINDS)
  kind: ScheduleKind;
}

export class SaveScheduleDto extends ScheduleKindDto {
  @IsIn(SCHEDULE_FREQUENCIES)
  frequency: ScheduleFrequency;

  /** Primera fecha; de ella salen el día de la semana o del mes. */
  @IsDateString({ strict: true })
  next_date: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  note?: string;
}

export class SendStatementDto {
  @IsEmail()
  @MaxLength(160)
  to_email: string;
}
