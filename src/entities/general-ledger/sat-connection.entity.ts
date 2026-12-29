import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

/**
 * Conexión de una razón social con el servicio de descarga del SAT.
 * La llave y la contraseña de la e.firma van cifradas y nunca salen por la API.
 */
@Entity('sat_connections')
@Index('UQ_sat_connection_fiscal', ['fiscal_configuration_id'], { unique: true })
export class SatConnection {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 36 })
  fiscal_configuration_id: string;

  /** Certificado de la e.firma (.cer) en base64. Es público. */
  @Column({ type: 'text' })
  certificate: string;

  @Column({ type: 'text', select: false })
  private_key_encrypted: string;

  @Column({ type: 'varchar', length: 32, select: false })
  private_key_iv: string;

  @Column({ type: 'text', select: false })
  password_encrypted: string;

  @Column({ type: 'varchar', length: 32, select: false })
  password_iv: string;

  /** rejected: el SAT no aceptó la e.firma; no se insiste hasta que alguien la cambie o reintente. */
  @Column({ type: 'varchar', length: 10, default: 'active' })
  status: 'active' | 'rejected';

  /** Día en que vence la e.firma. */
  @Column({ type: 'date' })
  expires_on: string;

  /** Desde qué día se traen facturas. */
  @Column({ type: 'date' })
  since: string;

  /** Último día ya pedido al SAT. */
  @Column({ type: 'date', nullable: true })
  requested_to: string | null;

  /** Deja el borrador del gasto cuando ya se conoce la cuenta del proveedor. */
  @Column({ type: 'tinyint', width: 1, default: 0 })
  auto_draft: boolean;

  @Column({ type: 'datetime', nullable: true })
  last_sync_at: Date | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  last_error: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  created_by: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
