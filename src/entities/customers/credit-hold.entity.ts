import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

/** pending: espera a Cobranza · approved / rejected: ya se decidió · released: dejó de hacer falta. */
export type CreditHoldStatus = 'pending' | 'approved' | 'rejected' | 'released';
export type CreditHoldReason = 'overdue' | 'limit' | 'no_credit' | 'unchecked';

/** Orden a crédito que no puede surtirse ni salir hasta que Cobranza la autorice. */
@Entity('sales_order_credit_holds')
@Index('uq_credit_hold_order', ['sales_order_id'], { unique: true })
@Index('idx_credit_hold_status', ['tenant_id', 'status'])
export class CreditHold {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 36 })
  sales_order_id: string;

  @Column({ type: 'int' })
  customer_id: number;

  @Column({ type: 'varchar', length: 12, default: 'pending' })
  status: CreditHoldStatus;

  /** Separados por coma. */
  @Column({ type: 'varchar', length: 60 })
  reasons: string;

  /** Foto de los números al revisar la orden, en pesos. */
  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  order_total: number;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  overdue: number;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  debt: number;

  @Column({ type: 'decimal', precision: 14, scale: 2, nullable: true })
  credit_limit: number | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  agreement_id: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  note: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  decided_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  decided_at: Date | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
