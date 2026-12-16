import { MigrationInterface, QueryRunner } from 'typeorm';

const CODE = 'price_lists_by_fiscal';
/** La Verdulería: cada lista de precios es de una razón social. */
const VERDULERIA_TENANT_ID = 'a9c67ebf-715f-4cec-9af5-ba233e9f8e05';

/**
 * Listas de precios por razón social.
 * - product_price_lists.fiscal_configuration_id: NULL = la lista aplica a todas las razones sociales
 *   (comportamiento de siempre). Con valor, sus precios solo salen al vender con esa razón social.
 * - Submódulo «Listas por razón social» (hijo de Productos): pide la razón social al crear la lista
 *   y muestra la columna. Prendido solo para La Verdulería.
 */
export class PriceListsByFiscal1799230000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const columns: unknown[] = await queryRunner.query(
      `SHOW COLUMNS FROM product_price_lists LIKE 'fiscal_configuration_id'`,
    );
    if (!columns.length) {
      await queryRunner.query(
        `ALTER TABLE product_price_lists ADD COLUMN fiscal_configuration_id VARCHAR(36) NULL,
         ADD KEY idx_price_list_fiscal (tenant_id, fiscal_configuration_id)`,
      );
    }
    await queryRunner.query(
      `INSERT INTO modules (id, name, code, parent_module_id, description, category, sort_order, created_at)
       SELECT UUID(), 'Listas por razón social', ?, parent.id,
              'Cada lista de precios pertenece a una razón social; al vender solo salen las de esa razón', parent.category, 30, NOW()
       FROM modules parent
       WHERE parent.code = 'products'
         AND NOT EXISTS (SELECT 1 FROM modules WHERE code = ?)`,
      [CODE, CODE],
    );
    await queryRunner.query(
      `INSERT INTO tenant_modules (id, tenant_id, module_id, is_enabled, created_at)
       SELECT UUID(), t.id, m.id, IF(t.id = ?, 1, 0), NOW()
       FROM rbac_tenants t
       JOIN modules m ON m.code = ?
       WHERE NOT EXISTS (SELECT 1 FROM tenant_modules tm WHERE tm.tenant_id = t.id AND tm.module_id = m.id)`,
      [VERDULERIA_TENANT_ID, CODE],
    );
    await queryRunner.query(
      `UPDATE users SET permissions_version = COALESCE(permissions_version, 0) + 1 WHERE tenant_id = ?`,
      [VERDULERIA_TENANT_ID],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE tm FROM tenant_modules tm JOIN modules m ON m.id = tm.module_id WHERE m.code = ?`,
      [CODE],
    );
    await queryRunner.query(`DELETE FROM modules WHERE code = ?`, [CODE]);
    await queryRunner.query(`ALTER TABLE product_price_lists DROP KEY idx_price_list_fiscal, DROP COLUMN fiscal_configuration_id`);
  }
}
