import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/** `none`: no lleva complemento (PUE o sin factura). */
export type ReceivableComplementStatus = 'pending' | 'stamped' | 'none' | 'failed';

/** Un pago del cliente. Lo que cubrió de cada orden está en `inv_s_sales_order_payments`. */
@Entity('acc_receivable_payments')
@Index('uq_acc_receivable_payment_folio', ['tenant_id', 'folio'], { unique: true })
export class ReceivablePayment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 24 })
  folio: string;

  @Column({ type: 'varchar', length: 36, nullable: true })
  bank_account_id: string | null;

  @Column({ type: 'varchar', length: 12, default: 'pending' })
  complement_status: ReceivableComplementStatus;

  @Column({ type: 'varchar', length: 500, nullable: true })
  complement_message: string | null;

  @Column({ type: 'varchar', length: 36 })
  created_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}
