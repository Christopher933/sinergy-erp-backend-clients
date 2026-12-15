import { MigrationInterface, QueryRunner } from 'typeorm';

const CODE = 'pos_direct_sale';
/** La Góndola de la Venecia: vende directo, sin caja ni cortes. */
const GONDOLA_TENANT_ID = '172792a7-9d86-4b8c-9014-ad6b92b30359';

/**
 * Submódulo "Venta directa (sin caja)" (hijo de Punto de venta). Prendido: Registrar venta la cobra
 * en efectivo por el total e imprime el ticket; no hay caja ni cortes (el corte se abre solo).
 * Se crea apagado para todas las organizaciones y prendido solo para La Góndola de la Venecia.
 */
export class PosDirectSaleSubmodule1799200000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT INTO modules (id, name, code, parent_module_id, description, category, sort_order, created_at)
       SELECT UUID(), 'Venta directa (sin caja)', ?, parent.id,
              'Registrar venta la cobra en efectivo e imprime el ticket; sin caja ni cortes', parent.category, 21, NOW()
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
