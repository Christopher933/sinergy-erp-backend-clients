import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Crear orden con IA: cada cliente escribe sus productos a su manera ("cebolla bca", "CEB-01").
 * Cuando el usuario confirma qué producto es, se recuerda aquí por cliente para la próxima vez.
 */
export class AiOrderAliases1799210000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS ai_order_aliases (
        id VARCHAR(36) NOT NULL PRIMARY KEY,
        tenant_id VARCHAR(36) NOT NULL,
        customer_id VARCHAR(64) NOT NULL DEFAULT '',
        ref_key VARCHAR(191) NOT NULL,
        ref_text VARCHAR(255) NOT NULL,
        product_id VARCHAR(36) NOT NULL,
        uses INT NOT NULL DEFAULT 1,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_ai_order_alias (tenant_id, customer_id, ref_key),
        KEY idx_ai_order_alias_product (product_id)
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS ai_order_aliases`);
  }
}
