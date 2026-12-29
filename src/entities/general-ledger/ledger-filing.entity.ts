import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

/** monthly_taxes = pago mensual de IVA e ISR · trial_balance = balanza al SAT · annual = declaración anual. */
export type LedgerFilingKind = 'monthly_taxes' | 'diot' | 'catalog' | 'trial_balance' | 'annual';

/** Declaración o envío que la empresa ya presentó ante el SAT. Sin renglón = pendiente. */
@Entity('gl_filings')
@Index('UQ_gl_filing', ['fiscal_configuration_id', 'period', 'kind'], { unique: true })
export class LedgerFiling {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 36 })
  fiscal_configuration_id: string;

  /** Mes que se declara, AAAA-MM. */
  @Column({ type: 'char', length: 7 })
  period: string;

  @Column({ type: 'varchar', length: 20 })
  kind: LedgerFilingKind;

  @Column({ type: 'date' })
  filed_on: string;

  /** Folio del acuse o número de operación. */
  @Column({ type: 'varchar', length: 60, nullable: true })
  reference: string | null;

  @Column({ type: 'decimal', precision: 16, scale: 2, nullable: true })
  amount: number | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  filed_by: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
