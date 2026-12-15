import { MigrationInterface, QueryRunner } from 'typeorm';

const CODE = 'pos_no_inventory';
/** La Góndola de la Venecia: vende en el punto de venta sin llevar inventario. */
const GONDOLA_TENANT_ID = '172792a7-9d86-4b8c-9014-ad6b92b30359';

/**
 * Submódulo "Vender sin inventario" (hijo de Punto de venta). Prendido, las ventas no revisan
 * ni descuentan existencias y el menú oculta Almacén (Inventario, Transferencias).
 * Se crea apagado para todas las organizaciones y prendido solo para La Góndola de la Venecia.
 */
export class PosNoInventorySubmodule1799160000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT INTO modules (id, name, code, parent_module_id, description, category, sort_order, created_at)
       SELECT UUID(), 'Vender sin inventario', ?, parent.id,
              'Las ventas no revisan ni descuentan existencias; oculta Almacén en el menú', parent.category, 20, NOW()
       FROM modules parent
       WHERE parent.code = 'pos'
         AND NOT EXISTS (SELECT 1 FROM modules WHERE code = ?)`,
      [CODE, CODE],
    );
    await queryRunner.query(
      `INSERT INTO tenant_modules (id, tenant_id, module_id, is_enabled, created_at)
       SELECT UUID(), t.id, m.id, IF(t.id = ?, 1, 0), NOW()
       FROM rbac_tenants t
       JOIN modules m ON m.code = ?
       WHERE NOT EXISTS (SELECT 1 FROM tenant_modules tm WHERE tm.tenant_id = t.id AND tm.module_id = m.id)`,
      [GONDOLA_TENANT_ID, CODE],
    );
    // La sesión trae los submódulos en `features`: se refresca la de La Góndola.
    await queryRunner.query(
      `UPDATE users SET permissions_version = COALESCE(permissions_version, 0) + 1 WHERE tenant_id = ?`,
      [GONDOLA_TENANT_ID],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE tm FROM tenant_modules tm JOIN modules m ON m.id = tm.module_id WHERE m.code = ?`,
      [CODE],
    );
    await queryRunner.query(`DELETE FROM modules WHERE code = ?`, [CODE]);
  }
}
