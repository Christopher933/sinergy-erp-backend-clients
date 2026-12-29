import { MigrationInterface, QueryRunner } from 'typeorm';

/** Formato de impresión por razón social. Nace vacía: todas siguen con el estándar. */
export class CreateDocumentFormats1799500000000 implements MigrationInterface {
  name = 'CreateDocumentFormats1799500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS document_formats (
        id varchar(36) NOT NULL PRIMARY KEY,
        tenant_id varchar(36) NOT NULL,
        fiscal_configuration_id varchar(36) NOT NULL,
        document varchar(30) NOT NULL,
        format varchar(30) NOT NULL,
        options json NOT NULL,
        updated_by varchar(36) NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_document_formats (tenant_id, fiscal_configuration_id, document)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS document_formats');
  }
}
