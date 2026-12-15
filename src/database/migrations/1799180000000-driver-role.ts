import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Rol "Chofer" (solo Portal del chofer, nunca administrador) para las organizaciones que tienen
 * choferes sin ningún rol, y se les asigna. Antes se creaban desde Usuarios sin rol y no podían
 * entrar a su portal. Los choferes que ya tienen rol no se tocan.
 */
export class DriverRole1799180000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO rbac_roles (id, name, description, is_system_role, is_admin, tenant_id, created_at, updated_at)
      SELECT UUID(), 'Chofer', 'Choferes: solo Portal del chofer', 0, 0, t.tenant_id, NOW(), NOW()
      FROM (
        SELECT DISTINCT u.tenant_id
        FROM users u
        WHERE u.is_driver = 1
          AND NOT EXISTS (SELECT 1 FROM rbac_user_roles ur WHERE ur.user_id = u.id)
      ) t
      WHERE NOT EXISTS (SELECT 1 FROM rbac_roles r WHERE r.tenant_id = t.tenant_id AND r.name = 'Chofer')
    `);
    await queryRunner.query(`
      INSERT INTO rbac_role_permissions (id, role_id, permission_id, created_at)
      SELECT UUID(), r.id, p.id, NOW()
      FROM rbac_roles r
      JOIN rbac_permissions p ON p.module_id = (SELECT id FROM modules WHERE code = 'driver_portal' LIMIT 1)
      WHERE r.name = 'Chofer' AND r.is_admin = 0
        AND NOT EXISTS (SELECT 1 FROM rbac_role_permissions rp WHERE rp.role_id = r.id AND rp.permission_id = p.id)
    `);
    await queryRunner.query(`
      INSERT INTO rbac_user_roles (id, user_id, role_id, tenant_id, created_at)
      SELECT UUID(), u.id, r.id, u.tenant_id, NOW()
      FROM users u
      JOIN rbac_roles r ON r.tenant_id = u.tenant_id AND r.name = 'Chofer' AND r.is_admin = 0
      WHERE u.is_driver = 1
        AND NOT EXISTS (SELECT 1 FROM rbac_user_roles ur WHERE ur.user_id = u.id)
    `);
    await queryRunner.query(`
      UPDATE users SET permissions_version = COALESCE(permissions_version, 0) + 1 WHERE is_driver = 1
    `);
  }

  public async down(): Promise<void> {
    // Sin reversa: quitar roles a choferes los dejaría sin portal.
  }
}
