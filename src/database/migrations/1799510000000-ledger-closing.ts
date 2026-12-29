import { MigrationInterface, QueryRunner } from 'typeorm';

const COLUMNS: Array<[string, string, string]> = [
  ['gl_settings', 'auto_generate', 'tinyint(1) NOT NULL DEFAULT 0'],
  ['gl_settings', 'tax_profile', 'json NULL'],
  ['gl_entries', 'repeat_monthly', 'tinyint(1) NOT NULL DEFAULT 0'],
  ['gl_entries', 'repeated_from', 'varchar(36) NULL'],
  ['gl_entry_documents', 'tax_detail', 'json NULL'],
];

/** Cierre y declaraciones: borradores automáticos, pólizas que se repiten, impuestos por documento y acuses. */
export class LedgerClosing1799510000000 implements MigrationInterface {
  name = 'LedgerClosing1799510000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const [table, column, definition] of COLUMNS) {
      if (!(await queryRunner.hasColumn(table, column))) {
        await queryRunner.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
      }
    }
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS gl_filings (
        id varchar(36) NOT NULL PRIMARY KEY,
        tenant_id varchar(36) NOT NULL,
        fiscal_configuration_id varchar(36) NOT NULL,
        period char(7) NOT NULL,
        kind varchar(20) NOT NULL,
        filed_on date NOT NULL,
        reference varchar(60) NULL,
        amount decimal(16,2) NULL,
        filed_by varchar(36) NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY UQ_gl_filing (fiscal_configuration_id, period, kind)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS gl_filings');
    for (const [table, column] of [...COLUMNS].reverse()) {
      if (await queryRunner.hasColumn(table, column)) {
        await queryRunner.query(`ALTER TABLE ${table} DROP COLUMN ${column}`);
      }
    }
  }
}
