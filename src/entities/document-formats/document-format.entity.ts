import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

/** Formato con el que una razón social imprime un documento. Sin registro usa el estándar. */
@Entity('document_formats')
@Index('uq_document_formats', ['tenant_id', 'fiscal_configuration_id', 'document'], { unique: true })
export class DocumentFormat {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id: string;

  @Column({ type: 'varchar', length: 36 })
  fiscal_configuration_id: string;

  /** Clave del documento en el catálogo (`remission`). */
  @Column({ type: 'varchar', length: 30 })
  document: string;

  /** Clave del formato en el catálogo (`standard`, `promissory`). */
  @Column({ type: 'varchar', length: 30 })
  format: string;

  @Column({ type: 'json' })
  options: Record<string, unknown>;

  @Column({ type: 'varchar', length: 36, nullable: true })
  updated_by: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
