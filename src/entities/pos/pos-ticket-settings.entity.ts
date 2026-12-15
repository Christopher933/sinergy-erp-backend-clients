import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

/**
 * Configuración del ticket del punto de venta por nivel: organización (sin razón social ni sucursal),
 * razón social o sucursal. `options` guarda solo lo que ese nivel cambia (ver pos-ticket-options.util).
 */
@Entity('pos_ticket_settings')
@Index('UQ_pos_ticket_settings_scope', ['tenant_id', 'scope_key'], { unique: true })
export class PosTicketSettings {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  /** 'org', 'fc:<razón social>' o 'br:<sucursal>'; evita duplicados por nivel. */
  @Column({ type: 'varchar', length: 40 })
  scope_key: string;

  @Column({ type: 'varchar', length: 36, nullable: true })
  fiscal_configuration_id: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  billing_branch_id: string | null;

  @Column({ type: 'json' })
  options: Record<string, unknown>;

  @Column({ type: 'varchar', length: 36, nullable: true })
  updated_by: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
