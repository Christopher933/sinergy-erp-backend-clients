"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ShippingDriversService = exports.DRIVER_ROLE_NAME = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const user_entity_1 = require("../../../entities/users/user.entity");
const users_service_1 = require("../../users/users.service");
const user_branch_scope_util_1 = require("../../../common/user-branch-scope.util");
exports.DRIVER_ROLE_NAME = 'Chofer';
const ACTIVE_STATUS_ID = 1;
let ShippingDriversService = class ShippingDriversService {
    usersService;
    userRepo;
    dataSource;
    constructor(usersService, userRepo, dataSource) {
        this.usersService = usersService;
        this.userRepo = userRepo;
        this.dataSource = dataSource;
    }
    async createDriver(tenantId, callerId, dto, unrestricted) {
        const branchId = dto.billing_branch_id || null;
        if (branchId && !unrestricted) {
            const allowed = await (0, user_branch_scope_util_1.callerBranchIds)(this.userRepo, tenantId, callerId);
            if (allowed && !allowed.includes(branchId)) {
                throw new common_1.ForbiddenException('No tienes acceso a esa sucursal.');
            }
        }
        if (branchId) {
            const rows = await this.dataSource.query(`SELECT 1 FROM billing_branches b JOIN fiscal_configurations fc ON fc.id = b.fiscal_configuration_id
          WHERE b.id = ? AND fc.tenant_id = ? LIMIT 1`, [branchId, tenantId]);
            if (!rows.length)
                throw new common_1.BadRequestException('Sucursal no encontrada');
        }
        const user = await this.usersService.create({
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
        }, tenantId);
        const roleId = await this.ensureDriverRole(tenantId);
        await this.dataSource.query(`INSERT IGNORE INTO rbac_user_roles (id, user_id, role_id, tenant_id, created_at)
       VALUES (UUID(), ?, ?, ?, NOW())`, [user.id, roleId, tenantId]);
        return this.usersService.mapUserResponse(user);
    }
    async ensureDriverRole(tenantId) {
        const existing = await this.dataSource.query(`SELECT id, is_admin FROM rbac_roles WHERE tenant_id = ? AND name = ? LIMIT 1`, [tenantId, exports.DRIVER_ROLE_NAME]);
        let roleId = existing[0]?.id;
        if (roleId && Number(existing[0].is_admin) === 1) {
            throw new common_1.BadRequestException('El rol "Chofer" de la organización es de administrador; corrígelo en Roles.');
        }
        if (!roleId) {
            await this.dataSource.query(`INSERT INTO rbac_roles (id, name, description, is_system_role, is_admin, tenant_id, created_at, updated_at)
         VALUES (UUID(), ?, 'Choferes: solo Portal del chofer', 0, 0, ?, NOW(), NOW())`, [exports.DRIVER_ROLE_NAME, tenantId]);
            const created = await this.dataSource.query(`SELECT id FROM rbac_roles WHERE tenant_id = ? AND name = ? LIMIT 1`, [tenantId, exports.DRIVER_ROLE_NAME]);
            roleId = created[0].id;
        }
        await this.dataSource.query(`INSERT INTO rbac_role_permissions (id, role_id, permission_id, created_at)
       SELECT UUID(), ?, p.id, NOW()
         FROM rbac_permissions p
        WHERE p.module_id = (SELECT id FROM modules WHERE code = 'driver_portal' LIMIT 1)
          AND NOT EXISTS (SELECT 1 FROM rbac_role_permissions rp WHERE rp.role_id = ? AND rp.permission_id = p.id)`, [roleId, roleId]);
        return roleId;
    }
};
exports.ShippingDriversService = ShippingDriversService;
exports.ShippingDriversService = ShippingDriversService = __decorate([
    (0, common_1.Injectable)(),
    __param(1, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __metadata("design:paramtypes", [users_service_1.UsersService,
        typeorm_2.Repository,
        typeorm_2.DataSource])
], ShippingDriversService);
//# sourceMappingURL=shipping-drivers.service.js.map