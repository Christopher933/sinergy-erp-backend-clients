import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import type { LedgerConcept, LedgerRule } from '../../api/general-ledger/general-ledger.constants';

export interface LedgerTaxProfile {
  /** Coeficiente de utilidad de la última declaración anual. */
  profit_coefficient: number | null;
  /** Pérdidas fiscales de años anteriores por aplicar. */
  tax_losses: number;
  /** Saldo a favor de IVA con el que empezó el año. */
  vat_credit: number;
}

/** Configuración contable de una razón social. */
@Entity('gl_settings')
@Index('UQ_gl_settings_fiscal', ['fiscal_configuration_id'], { unique: true })
export class LedgerSettings {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 36 })
  fiscal_configuration_id: string;

  /** purchases: la compra va directo al costo. inventory: va al inventario y el costo sale al vender. */
  @Column({ type: 'varchar', length: 12, default: 'purchases' })
  cost_method: 'purchases' | 'inventory';

  @Column({ type: 'varchar', length: 6, default: 'month' })
  numbering: 'month' | 'year';

  /** individual: una subcuenta por cliente. single: todos en la misma cuenta. */
  @Column({ type: 'varchar', length: 12, default: 'individual' })
  customer_accounts: 'individual' | 'single';

  @Column({ type: 'varchar', length: 12, default: 'individual' })
  vendor_accounts: 'individual' | 'single';

  /** Cuenta que usa cada concepto de las reglas. */
  @Column({ type: 'json' })
  accounts: Partial<Record<LedgerConcept, string>>;

  @Column({ type: 'json' })
  rules: LedgerRule[];

  /** Cada noche arma los borradores del mes con lo que pasó en la operación. */
  @Column({ type: 'tinyint', width: 1, default: 0 })
  auto_generate: boolean;

  /** Datos que da el contador, por año: { "2026": { … } }. */
  @Column({ type: 'json', nullable: true })
  tax_profile: Record<string, LedgerTaxProfile> | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  updated_by: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
