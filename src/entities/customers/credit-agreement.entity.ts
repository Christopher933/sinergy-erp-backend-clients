import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/** Acuerdo de pago: hasta su fecha, las órdenes de esa razón social pasan mientras no rebasen el adeudo máximo. */
@Entity('customer_credit_agreements')
@Index('idx_credit_agreement_party', ['tenant_id', 'party_key', 'promised_date'])
export class CreditAgreement {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  /** `rfc:…` o `customer:…`: la misma llave con la que se juntan las sucursales en cobranza. */
  @Column({ type: 'varchar', length: 60 })
  party_key: string;

  @Column({ type: 'int' })
  customer_id: number;

  @Column({ type: 'date' })
  promised_date: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  max_debt: number;

  @Column({ type: 'varchar', length: 500 })
  note: string;

  @Column({ type: 'varchar', length: 36 })
  created_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  cancelled_at: Date | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  cancelled_by: string | null;
}
