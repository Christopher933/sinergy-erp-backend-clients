import { MigrationInterface, QueryRunner } from 'typeorm';

const CODE = 'advance_payments';

/**
 * Submódulo "Anticipos" (hijo de Cotizaciones). Para usar anticipos hace falta el submódulo prendido
 * y la casilla "Factura de anticipo" en la razón social. Se prende solo para las organizaciones que
 * ya tenían anticipos en alguna razón social (hoy Madería Zona Norte), así nada cambia para nadie.
 */
export class AdvancePaymentsSubmodule1799190000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT INTO modules (id, name, code, parent_module_id, description, category, sort_order, created_at)
       SELECT UUID(), 'Anticipos', ?, parent.id,
              'Factura de anticipo, cobro en caja y aplicación (además, cada razón social debe tenerlo activado)',
              parent.category, 30, NOW()
       FROM modules parent
       WHERE parent.code = 'quotations'
         AND NOT EXISTS (SELECT 1 FROM modules WHERE code = ?)`,
      [CODE, CODE],
    );
    await queryRunner.query(
      `INSERT INTO tenant_modules (id, tenant_id, module_id, is_enabled, created_at)
       SELECT UUID(), t.id, m.id,
              IF(EXISTS (SELECT 1 FROM fiscal_configurations fc
                         WHERE fc.tenant_id = t.id AND fc.advance_invoicing_enabled = 1), 1, 0),
              NOW()
       FROM rbac_tenants t
       JOIN modules m ON m.code = ?
       WHERE NOT EXISTS (SELECT 1 FROM tenant_modules tm WHERE tm.tenant_id = t.id AND tm.module_id = m.id)`,
      [CODE],
    );
    // La sesión trae los submódulos en `features`: se refresca la de esas organizaciones.
    await queryRunner.query(
      `UPDATE users u
       SET u.permissions_version = COALESCE(u.permissions_version, 0) + 1
       WHERE EXISTS (SELECT 1 FROM fiscal_configurations fc
                     WHERE fc.tenant_id = u.tenant_id AND fc.advance_invoicing_enabled = 1)`,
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
