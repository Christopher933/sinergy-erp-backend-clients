// src/entities/attendance/attendance-punch.entity.ts
import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/**
 * Checada recibida de un reloj. `device_pin` es el ID de usuario del reloj; se liga al
 * empleado cuyo `employee_code` coincide. `punched_at` es la hora local del reloj.
 */
@Entity('attendance_punches')
@Index('UQ_attendance_punch', ['device_id', 'device_pin', 'punched_at'], { unique: true })
@Index('IDX_attendance_punch_tenant_date', ['tenant_id', 'punch_date'])
@Index('IDX_attendance_punch_employee', ['employee_id', 'punch_date'])
export class AttendancePunch {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'tenant_id', type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 36 })
  device_id: string;

  @Column({ type: 'varchar', length: 36, nullable: true })
  employee_id: string | null;

  @Column({ type: 'varchar', length: 30 })
  device_pin: string;

  @Column({ type: 'datetime' })
  punched_at: string;

  @Column({ type: 'date' })
  punch_date: string;

  // Estado del reloj: 0 entrada, 1 salida, 2 salida a descanso, 3 regreso, 4 entrada extra, 5 salida extra.
  @Column({ type: 'smallint', default: 0 })
  punch_state: number;

  // Forma de verificar: 0 contraseña, 1 huella, 4 tarjeta, 15 rostro (según firmware).
  @Column({ type: 'smallint', default: 0 })
  verify_type: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  raw_line: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}
