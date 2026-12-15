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
exports.AttendanceController = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const permission_guard_1 = require("../rbac/guards/permission.guard");
const require_permissions_decorator_1 = require("../rbac/decorators/require-permissions.decorator");
const tenant_context_service_1 = require("../rbac/services/tenant-context.service");
const permission_service_1 = require("../rbac/services/permission.service");
const employee_entity_1 = require("../../entities/employees/employee.entity");
const employees_constants_1 = require("../employees/employees.constants");
const attendance_service_1 = require("./attendance.service");
const attendance_device_dto_1 = require("./dto/attendance-device.dto");
const query_attendance_dto_1 = require("./dto/query-attendance.dto");
let AttendanceController = class AttendanceController {
    attendance;
    tenantContext;
    permissionService;
    employees;
    constructor(attendance, tenantContext, permissionService, employees) {
        this.attendance = attendance;
        this.tenantContext = tenantContext;
        this.permissionService = permissionService;
        this.employees = employees;
    }
    async daily(query) {
        const tenantId = this.tenantId();
        const userId = this.tenantContext.getCurrentUserId();
        const seeAll = userId
            ? await this.permissionService.hasPermission(userId, tenantId, employees_constants_1.EMPLOYEES_ENTITY_CODE, 'Read')
            : false;
        if (seeAll)
            return this.attendance.daily(tenantId, query);
        const own = userId
            ? await this.employees.findOne({ where: { tenant_id: tenantId, user_id: userId } })
            : null;
        return this.attendance.daily(tenantId, { ...query, unlinked: false }, own?.id ?? '00000000-0000-0000-0000-000000000000');
    }
    listDevices() {
        return this.attendance.listDevices(this.tenantId());
    }
    createDevice(dto) {
        return this.attendance.createDevice(this.tenantId(), dto);
    }
    updateDevice(id, dto) {
        return this.attendance.updateDevice(this.tenantId(), id, dto);
    }
    deleteDevice(id) {
        return this.attendance.deleteDevice(this.tenantId(), id);
    }
    tenantId() {
        const tenantId = this.tenantContext.getCurrentTenantId();
        if (!tenantId)
            throw new Error('Tenant context is required');
        return tenantId;
    }
};
exports.AttendanceController = AttendanceController;
__decorate([
    (0, common_1.Get)('punches/daily'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)({ entityType: employees_constants_1.EMPLOYEES_ENTITY_CODE, action: 'Read' }, { entityType: employees_constants_1.EMPLOYEES_ENTITY_CODE, action: 'ViewOwn' }),
    (0, swagger_1.ApiOperation)({ summary: 'Checadas agrupadas por empleado y día' }),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [query_attendance_dto_1.QueryAttendanceDto]),
    __metadata("design:returntype", Promise)
], AttendanceController.prototype, "daily", null);
__decorate([
    (0, common_1.Get)('devices'),
    (0, require_permissions_decorator_1.RequirePermission)(employees_constants_1.EMPLOYEES_ENTITY_CODE, 'Read'),
    (0, swagger_1.ApiOperation)({ summary: 'Relojes checadores de la organización' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AttendanceController.prototype, "listDevices", null);
__decorate([
    (0, common_1.Post)('devices'),
    (0, require_permissions_decorator_1.RequirePermission)(employees_constants_1.EMPLOYEES_ENTITY_CODE, 'Update'),
    (0, swagger_1.ApiOperation)({ summary: 'Registrar reloj por número de serie' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [attendance_device_dto_1.CreateAttendanceDeviceDto]),
    __metadata("design:returntype", void 0)
], AttendanceController.prototype, "createDevice", null);
__decorate([
    (0, common_1.Put)('devices/:id'),
    (0, require_permissions_decorator_1.RequirePermission)(employees_constants_1.EMPLOYEES_ENTITY_CODE, 'Update'),
    (0, swagger_1.ApiOperation)({ summary: 'Editar o desactivar reloj' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, attendance_device_dto_1.UpdateAttendanceDeviceDto]),
    __metadata("design:returntype", void 0)
], AttendanceController.prototype, "updateDevice", null);
__decorate([
    (0, common_1.Delete)('devices/:id'),
    (0, require_permissions_decorator_1.RequirePermission)(employees_constants_1.EMPLOYEES_ENTITY_CODE, 'Delete'),
    (0, swagger_1.ApiOperation)({ summary: 'Eliminar reloj sin checadas' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AttendanceController.prototype, "deleteDevice", null);
exports.AttendanceController = AttendanceController = __decorate([
    (0, swagger_1.ApiTags)('Attendance'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('tenant/attendance'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permission_guard_1.PermissionGuard),
    __param(3, (0, typeorm_1.InjectRepository)(employee_entity_1.Employee)),
    __metadata("design:paramtypes", [attendance_service_1.AttendanceService,
        tenant_context_service_1.TenantContextService,
        permission_service_1.PermissionService,
        typeorm_2.Repository])
], AttendanceController);
//# sourceMappingURL=attendance.controller.js.map