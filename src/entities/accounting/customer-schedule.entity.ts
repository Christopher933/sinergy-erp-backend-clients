import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

/** statement: enviar estado de cuenta · invoicing: facturar sus remisiones. */
export const SCHEDULE_KINDS = ['statement', 'invoicing'] as const;
export type ScheduleKind = (typeof SCHEDULE_KINDS)[number];
export const SCHEDULE_FREQUENCIES = ['once', 'weekly', 'biweekly', 'monthly'] as const;
export type ScheduleFrequency = (typeof SCHEDULE_FREQUENCIES)[number];

/** Recordatorio por razón social. Solo arma la lista de lo que toca: no envía ni factura nada. */
@Entity('acc_customer_schedules')
@Index('uq_customer_schedule', ['tenant_id', 'party_key', 'kind'], { unique: true })
export class CustomerSchedule {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  /** La misma llave con la que se juntan las sucursales en cobranza. */
  @Column({ type: 'varchar', length: 60 })
  party_key: string;

  @Column({ type: 'int' })
  customer_id: number;

  @Column({ type: 'varchar', length: 12 })
  kind: ScheduleKind;

  @Column({ type: 'varchar', length: 12 })
  frequency: ScheduleFrequency;

  /** Día del mes elegido: el 31 vuelve al 31 después de un mes corto. */
  @Column({ type: 'tinyint', unsigned: true })
  month_day: number;

  /** null = era de una sola vez y ya se hizo. */
  @Column({ type: 'date', nullable: true })
  next_date: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  note: string | null;

  @Column({ type: 'timestamp', nullable: true })
  last_done_at: Date | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  last_done_by: string | null;

  @Column({ type: 'varchar', length: 36 })
  updated_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
