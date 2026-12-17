import { MigrationInterface, QueryRunner } from 'typeorm';

const CODE = 'ai_assistant';
/** Maderería Zona Norte y Vexia: las primeras con el Asistente IA. */
const TENANT_IDS = ['afff1757-dbcf-4715-a756-6b22bb2c59d5', '2ea15d17-85da-4b7e-a94c-1243c5c24363'];

/**
 * Submódulo «Asistente IA» (hijo de Configuración): chat central que consulta órdenes, clientes,
 * productos y choferes, y prepara altas que el usuario confirma. Usa la llave de Configuración › IA.
 */
export class AiAssistantSubmodule1799240000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT INTO modules (id, name, code, parent_module_id, description, category, sort_order, created_at)
       SELECT UUID(), 'Asistente IA', ?, parent.id,
              'Chat con IA: consulta órdenes, clientes, productos y choferes; prepara altas que el usuario confirma', parent.category, 50, NOW()
       FROM modules parent
       WHERE parent.code = 'settings'
         AND NOT EXISTS (SELECT 1 FROM modules WHERE code = ?)`,
      [CODE, CODE],
    );
    await queryRunner.query(
      `INSERT INTO tenant_modules (id, tenant_id, module_id, is_enabled, created_at)
       SELECT UUID(), t.id, m.id, IF(t.id IN (?, ?), 1, 0), NOW()
       FROM rbac_tenants t
       JOIN modules m ON m.code = ?
       WHERE NOT EXISTS (SELECT 1 FROM tenant_modules tm WHERE tm.tenant_id = t.id AND tm.module_id = m.id)`,
      [...TENANT_IDS, CODE],
    );
    await queryRunner.query(
      `UPDATE users SET permissions_version = COALESCE(permissions_version, 0) + 1 WHERE tenant_id IN (?, ?)`,
      TENANT_IDS,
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
