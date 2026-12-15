import { MigrationInterface, QueryRunner } from 'typeorm';

/** Submódulos de Usuarios: partes de Editar usuario que no aplican a todos los giros. */
const SUBMODULES = [
  { code: 'user_pos', name: 'POS en usuarios', description: 'Pestaña POS en Editar usuario: usuario de punto de venta y código de venta', sort: 11 },
  { code: 'user_manager', name: 'Gerentes', description: 'Pestaña Gerente en Editar usuario: usuarios a cargo', sort: 12 },
  { code: 'user_branches', name: 'Sucursales asignadas', description: 'Pestaña Sucursales asignadas en Editar usuario', sort: 13 },
  { code: 'user_driver', name: 'Choferes', description: 'Función Es chofer en Editar usuario (licencia y RFC para carta porte)', sort: 14 },
];

/**
 * Pestañas POS, Gerente, Sucursales asignadas y la función Es chofer pasan a ser submódulos
 * de Usuarios. Quedan prendidos en todas las organizaciones (nada cambia) excepto en las
 * inmobiliarias: con Propiedades y sin Punto de Venta (Divino, Inmobiliaria Demo).
 * Sin permisos propios; se prenden o apagan en Synergy ERP Admin.
 */
export class UsersSubmodules1799140000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const sm of SUBMODULES) {
      await queryRunner.query(
        `INSERT INTO modules (id, name, code, parent_module_id, description, category, sort_order, created_at)
         SELECT UUID(), ?, ?, parent.id, ?, parent.category, ?, NOW()
         FROM modules parent
         WHERE parent.code = 'users'
           AND NOT EXISTS (SELECT 1 FROM modules WHERE code = ?)`,
        [sm.name, sm.code, sm.description, sm.sort, sm.code],
      );
      await queryRunner.query(
        `INSERT INTO tenant_modules (id, tenant_id, module_id, is_enabled, created_at)
         SELECT UUID(), t.id, m.id,
           IF(
             EXISTS (SELECT 1 FROM tenant_modules a JOIN modules ma ON ma.id = a.module_id
                     WHERE a.tenant_id = t.id AND a.is_enabled = 1 AND ma.code = 'properties')
             AND NOT EXISTS (SELECT 1 FROM tenant_modules b JOIN modules mb ON mb.id = b.module_id
                     WHERE b.tenant_id = t.id AND b.is_enabled = 1 AND mb.code = 'pos'),
             0, 1),
           NOW()
         FROM rbac_tenants t
         JOIN modules m ON m.code = ?
         WHERE NOT EXISTS (SELECT 1 FROM tenant_modules tm WHERE tm.tenant_id = t.id AND tm.module_id = m.id)`,
        [sm.code],
      );
    }
    // Las sesiones traen los submódulos en `features`: se refrescan para que nadie pierda pestañas.
    await queryRunner.query(
      `UPDATE users SET permissions_version = COALESCE(permissions_version, 0) + 1`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const codes = SUBMODULES.map((s) => `'${s.code}'`).join(',');
    await queryRunner.query(
      `DELETE tm FROM tenant_modules tm JOIN modules m ON m.id = tm.module_id WHERE m.code IN (${codes})`,
    );
    await queryRunner.query(`DELETE FROM modules WHERE code IN (${codes})`);
  }
}
