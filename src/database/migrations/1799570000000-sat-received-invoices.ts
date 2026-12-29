import { MigrationInterface, QueryRunner } from 'typeorm';

const OPTIONS = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci';

/** Nombres del catálogo inicial que venían con siglas. Los que alguien cambió se quedan como están. */
const ACCOUNT_NAMES = [
  ['Pagos provisionales de ISR', 'Pagos provisionales de impuesto sobre la renta'],
  ['IEPS acreditable pagado', 'Impuesto especial acreditable pagado'],
  ['IEPS pendiente de pago', 'Impuesto especial pendiente de pago'],
  ['IEPS trasladado cobrado', 'Impuesto especial trasladado cobrado'],
  ['IEPS trasladado no cobrado', 'Impuesto especial trasladado no cobrado'],
  ['ISR por pagar', 'Impuesto sobre la renta por pagar'],
  ['ISR retenido por sueldos', 'Impuesto sobre la renta retenido por sueldos'],
  ['ISR retenido por honorarios', 'Impuesto sobre la renta retenido por honorarios'],
  ['ISR retenido por arrendamiento', 'Impuesto sobre la renta retenido por arrendamiento'],
];

/** Descarga de facturas recibidas desde el SAT: conexión, solicitudes y comprobantes. */
export class SatReceivedInvoices1799570000000 implements MigrationInterface {
  name = 'SatReceivedInvoices1799570000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS sat_connections (
        id varchar(36) NOT NULL PRIMARY KEY,
        tenant_id varchar(36) NOT NULL,
        fiscal_configuration_id varchar(36) NOT NULL,
        certificate text NOT NULL,
        private_key_encrypted text NOT NULL,
        private_key_iv varchar(32) NOT NULL,
        password_encrypted text NOT NULL,
        password_iv varchar(32) NOT NULL,
        status varchar(10) NOT NULL DEFAULT 'active',
        expires_on date NOT NULL,
        since date NOT NULL,
        requested_to date NULL,
        auto_draft tinyint(1) NOT NULL DEFAULT 0,
        last_sync_at datetime NULL,
        last_error varchar(300) NULL,
        created_by varchar(36) NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY UQ_sat_connection_fiscal (fiscal_configuration_id)
      ) ${OPTIONS}`);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS sat_downloads (
        id varchar(36) NOT NULL PRIMARY KEY,
        connection_id varchar(36) NOT NULL,
        kind varchar(10) NOT NULL,
        from_date date NOT NULL,
        to_date date NOT NULL,
        status varchar(10) NOT NULL DEFAULT 'open',
        sat_id varchar(60) NULL,
        saved_packages json NULL,
        invoice_count int NOT NULL DEFAULT 0,
        attempts int NOT NULL DEFAULT 0,
        message varchar(300) NULL,
        requested_at datetime NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        KEY idx_sat_download_connection (connection_id, status)
      ) ${OPTIONS}`);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS sat_received_invoices (
        id varchar(36) NOT NULL PRIMARY KEY,
        tenant_id varchar(36) NOT NULL,
        fiscal_configuration_id varchar(36) NOT NULL,
        uuid varchar(36) NOT NULL,
        type char(1) NOT NULL,
        date date NOT NULL,
        folio varchar(60) NULL,
        rfc varchar(20) NOT NULL,
        name varchar(200) NOT NULL,
        description varchar(200) NULL,
        payment_method char(3) NULL,
        currency char(3) NOT NULL DEFAULT 'MXN',
        total decimal(16,2) NOT NULL DEFAULT 0,
        xml mediumtext NOT NULL,
        cancelled_at datetime NULL,
        dismissed_at datetime NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY UQ_sat_received_uuid (fiscal_configuration_id, uuid),
        KEY idx_sat_received_date (fiscal_configuration_id, date)
      ) ${OPTIONS}`);
    for (const [before, after] of ACCOUNT_NAMES) {
      await queryRunner.query('UPDATE gl_accounts SET name = ? WHERE name = ?', [after, before]);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const table of ['sat_received_invoices', 'sat_downloads', 'sat_connections']) {
      await queryRunner.query(`DROP TABLE IF EXISTS ${table}`);
    }
  }
}
