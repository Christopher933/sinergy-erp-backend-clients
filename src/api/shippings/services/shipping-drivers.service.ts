import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { User } from '../../../entities/users/user.entity';
import { UsersService } from '../../users/users.service';
import { CreateDriverDto } from '../dto/create-driver.dto';
import { callerBranchIds } from '../../../common/user-branch-scope.util';

/** Nombre del rol que se asigna a los choferes creados desde Logística. */
export const DRIVER_ROLE_NAME = 'Chofer';
const ACTIVE_STATUS_ID = 1;

/**
 * Choferes desde Logística: crea usuarios que solo son choferes, con el rol "Chofer"
 * (únicamente Portal del chofer). Nunca administradores ni otros perfiles.
 */
@Injectable()
export class ShippingDriversService {
  constructor(
    private readonly usersService: UsersService,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    private readonly dataSource: DataSource,
  ) {}

  async createDriver(tenantId: string, callerId: string, dto: CreateDriverDto, unrestricted: boolean) {
    const branchId = dto.billing_branch_id || null;
    if (branchId && !unrestricted) {
      const allowed = await callerBranchIds(this.userRepo, tenantId, callerId);
      if (allowed && !allowed.includes(branchId)) {
        throw new ForbiddenException('No tienes acceso a esa sucursal.');
      }
    }
    if (branchId) {
      const rows = await this.dataSource.query(
        `SELECT 1 FROM billing_branches b JOIN fiscal_configurations fc ON fc.id = b.fiscal_configuration_id
          WHERE b.id = ? AND fc.tenant_id = ? LIMIT 1`,
        [branchId, tenantId],
      );
      if (!rows.length) throw new BadRequestException('Sucursal no encontrada');
    }

    const user = await this.usersService.create(
      {
        status_id: ACTIVE_STATUS_ID,
        email: dto.email,
        password: dto.password,
        first_name: dto.first_name.trim(),
        last_name: dto.last_name?.trim() || undefined,
        phone: dto.phone?.trim() || undefined,
        billing_branch_id: branchId,
        billing_branch_ids: branchId ? [branchId] : [],
        primary_billing_branch_id: branchId,
        is_pos_user: false,
        is_employee: false,
        is_manager: false,
        is_crm_admin: false,
        is_driver: true,
        driver_license_number: dto.driver_license_number,
        driver_rfc: dto.driver_rfc.toUpperCase(),
      } as never,
      tenantId,
    );

    const roleId = await this.ensureDriverRole(tenantId);
    await this.dataSource.query(
      `INSERT IGNORE INTO rbac_user_roles (id, user_id, role_id, tenant_id, created_at)
       VALUES (UUID(), ?, ?, ?, NOW())`,
      [user.id, roleId, tenantId],
    );
    return this.usersService.mapUserResponse(user);
  }

  /** Rol "Chofer" de la organización con los permisos del Portal del chofer; nunca administrador. */
  async ensureDriverRole(tenantId: string): Promise<string> {
    const existing: { id: string; is_admin: number }[] = await this.dataSource.query(
      `SELECT id, is_admin FROM rbac_roles WHERE tenant_id = ? AND name = ? LIMIT 1`,
      [tenantId, DRIVER_ROLE_NAME],
    );
    let roleId = existing[0]?.id;
    if (roleId && Number(existing[0].is_admin) === 1) {
      throw new BadRequestException('El rol "Chofer" de la organización es de administrador; corrígelo en Roles.');
    }
    if (!roleId) {
      await this.dataSource.query(
        `INSERT INTO rbac_roles (id, name, description, is_system_role, is_admin, tenant_id, created_at, updated_at)
         VALUES (UUID(), ?, 'Choferes: solo Portal del chofer', 0, 0, ?, NOW(), NOW())`,
        [DRIVER_ROLE_NAME, tenantId],
      );
      const created: { id: string }[] = await this.dataSource.query(
        `SELECT id FROM rbac_roles WHERE tenant_id = ? AND name = ? LIMIT 1`,
        [tenantId, DRIVER_ROLE_NAME],
      );
      roleId = created[0].id;
    }
    await this.dataSource.query(
      `INSERT INTO rbac_role_permissions (id, role_id, permission_id, created_at)
       SELECT UUID(), ?, p.id, NOW()
         FROM rbac_permissions p
        WHERE p.module_id = (SELECT id FROM modules WHERE code = 'driver_portal' LIMIT 1)
          AND NOT EXISTS (SELECT 1 FROM rbac_role_permissions rp WHERE rp.role_id = ? AND rp.permission_id = p.id)`,
      [roleId, roleId],
    );
    return roleId;
  }
}
