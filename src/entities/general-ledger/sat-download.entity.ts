import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

/** invoices: los XML vigentes. cancelled: la lista de las que se cancelaron. */
export type SatDownloadKind = 'invoices' | 'cancelled';
export type SatDownloadStatus = 'open' | 'done' | 'failed';

/** Una solicitud al SAT. Tarda de minutos a horas; se consulta hasta que esté lista. */
@Entity('sat_downloads')
@Index('idx_sat_download_connection', ['connection_id', 'status'])
export class SatDownload {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  connection_id: string;

  @Column({ type: 'varchar', length: 10 })
  kind: SatDownloadKind;

  @Column({ type: 'date' })
  from_date: string;

  @Column({ type: 'date' })
  to_date: string;

  @Column({ type: 'varchar', length: 10, default: 'open' })
  status: SatDownloadStatus;

  /** Folio que dio el SAT; null = todavía no se pide. */
  @Column({ type: 'varchar', length: 60, nullable: true })
  sat_id: string | null;

  /** Paquetes ya guardados: el SAT solo deja bajar cada uno dos veces. */
  @Column({ type: 'json', nullable: true })
  saved_packages: string[] | null;

  @Column({ type: 'int', default: 0 })
  invoice_count: number;

  @Column({ type: 'int', default: 0 })
  attempts: number;

  @Column({ type: 'varchar', length: 300, nullable: true })
  message: string | null;

  @Column({ type: 'datetime', nullable: true })
  requested_at: Date | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
