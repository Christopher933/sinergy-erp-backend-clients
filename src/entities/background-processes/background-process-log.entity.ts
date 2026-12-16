import { Column, CreateDateColumn, Entity, Index, PrimaryColumn } from 'typeorm';

/** Bitácora de procesos en segundo plano: cada cosa que hizo el sistema solo. */
@Entity('background_process_logs')
@Index('idx_bpl_tenant_created', ['tenant_id', 'created_at'])
export class BackgroundProcessLog {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  /** Proceso, p. ej. `stock_waiting_orders`. */
  @Column({ type: 'varchar', length: 60 })
  process_code: string;

  /** run | hold | reserved | released | error */
  @Column({ type: 'varchar', length: 30 })
  event: string;

  /** Qué lo disparó: receipt | cron | manual | cancel. */
  @Column({ type: 'varchar', length: 30, nullable: true })
  trigger_source: string | null;

  /** Documento que lo disparó (p. ej. «OC-45»). */
  @Column({ type: 'varchar', length: 120, nullable: true })
  source_label: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  sales_order_id: string | null;

  @Column({ type: 'varchar', length: 60, nullable: true })
  sales_order_folio: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  product_id: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  product_name: string | null;

  @Column({ type: 'decimal', precision: 14, scale: 3, nullable: true })
  quantity: string | null;

  @Column({ type: 'varchar', length: 40, nullable: true })
  uom: string | null;

  @Column({ type: 'varchar', length: 500 })
  message: string;

  @Column({ type: 'varchar', length: 36, nullable: true })
  user_id: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}
