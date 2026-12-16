import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Órdenes sin stock (configurable por organización en Ventas) y bitácora de procesos en segundo plano.
 * - allow_out_of_stock: la orden se crea aunque falte inventario; queda «Creada» y espera.
 * - background_process_logs: qué hizo cada proceso (p. ej. «llegó durazno y se apartó para OV-120»).
 */
export class OutOfStockOrdersAndProcessLogs1799220000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const columns: { Field: string }[] = await queryRunner.query(
      `SHOW COLUMNS FROM sales_order_creation_settings LIKE 'allow_out_of_stock'`,
    );
    if (!columns.length) {
      await queryRunner.query(
        `ALTER TABLE sales_order_creation_settings ADD COLUMN allow_out_of_stock TINYINT(1) NOT NULL DEFAULT 0`,
      );
    }
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS background_process_logs (
        id VARCHAR(36) NOT NULL PRIMARY KEY,
        tenant_id VARCHAR(36) NOT NULL,
        process_code VARCHAR(60) NOT NULL,
        event VARCHAR(30) NOT NULL,
        trigger_source VARCHAR(30) NULL,
        source_label VARCHAR(120) NULL,
        sales_order_id VARCHAR(36) NULL,
        sales_order_folio VARCHAR(60) NULL,
        product_id VARCHAR(36) NULL,
        product_name VARCHAR(255) NULL,
        quantity DECIMAL(14,3) NULL,
        uom VARCHAR(40) NULL,
        message VARCHAR(500) NOT NULL,
        user_id VARCHAR(36) NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        KEY idx_bpl_tenant_created (tenant_id, created_at),
        KEY idx_bpl_tenant_process (tenant_id, process_code, created_at),
        KEY idx_bpl_order (sales_order_id)
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS background_process_logs`);
    await queryRunner.query(`ALTER TABLE sales_order_creation_settings DROP COLUMN allow_out_of_stock`);
  }
}
