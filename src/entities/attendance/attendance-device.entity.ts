// src/entities/attendance/attendance-device.entity.ts
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * Reloj checador (ZKTeco en modo ADMS) registrado en una organización.
 * El reloj se identifica solo por su número de serie (SN), único en todo el sistema.
 */
@Entity('attendance_devices')
@Index('UQ_attendance_devices_serial', ['serial_number'], { unique: true })
@Index('IDX_attendance_devices_tenant', ['tenant_id'])
export class AttendanceDevice {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'tenant_id', type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 50 })
  serial_number: string;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 150, nullable: true })
  location: string | null;

  // Desfase horario del reloj respecto a UTC (México centro = -6). Se envía al reloj en las opciones.
  @Column({ type: 'smallint', default: -6 })
  timezone_offset: number;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @Column({ type: 'datetime', nullable: true })
  last_seen_at: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  last_ip: string | null;

  // Datos que reporta el reloj (firmware, modelo, usuarios, huellas…).
  @Column({ type: 'json', nullable: true })
  device_info: Record<string, string> | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
