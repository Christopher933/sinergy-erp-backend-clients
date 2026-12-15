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
exports.PosTicketSettingsController = exports.SavePosTicketSettingsDto = exports.TicketScopeQueryDto = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const permission_guard_1 = require("../rbac/guards/permission.guard");
const require_permissions_decorator_1 = require("../rbac/decorators/require-permissions.decorator");
const pos_ticket_settings_service_1 = require("./services/pos-ticket-settings.service");
class TicketScopeQueryDto {
    fiscal_configuration_id;
    billing_branch_id;
}
exports.TicketScopeQueryDto = TicketScopeQueryDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], TicketScopeQueryDto.prototype, "fiscal_configuration_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], TicketScopeQueryDto.prototype, "billing_branch_id", void 0);
class SavePosTicketSettingsDto extends TicketScopeQueryDto {
    options;
}
exports.SavePosTicketSettingsDto = SavePosTicketSettingsDto;
__decorate([
    (0, class_validator_1.IsObject)(),
    __metadata("design:type", Object)
], SavePosTicketSettingsDto.prototype, "options", void 0);
let PosTicketSettingsController = class PosTicketSettingsController {
    service;
    constructor(service) {
        this.service = service;
    }
    overview(req) {
        return this.service.overview(req.user.tenant_id ?? req.user.tenantId);
    }
    save(dto, req) {
        return this.service.save(req.user.tenant_id ?? req.user.tenantId, req.user.id ?? req.user.user_id, { fiscal_configuration_id: dto.fiscal_configuration_id, billing_branch_id: dto.billing_branch_id }, dto.options);
    }
    reset(query, req) {
        return this.service.reset(req.user.tenant_id ?? req.user.tenantId, query);
    }
};
exports.PosTicketSettingsController = PosTicketSettingsController;
__decorate([
    (0, common_1.Get)(),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'settings', action: 'ViewMenu' }),
    (0, swagger_1.ApiOperation)({ summary: 'Configuración del ticket por nivel y la efectiva de cada razón social y sucursal' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], PosTicketSettingsController.prototype, "overview", null);
__decorate([
    (0, common_1.Put)(),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'settings', action: 'ViewMenu' }),
    (0, swagger_1.ApiOperation)({ summary: 'Guardar el ticket de la organización, una razón social o una sucursal' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [SavePosTicketSettingsDto, Object]),
    __metadata("design:returntype", void 0)
], PosTicketSettingsController.prototype, "save", null);
__decorate([
    (0, common_1.Delete)(),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'settings', action: 'ViewMenu' }),
    (0, swagger_1.ApiOperation)({ summary: 'Quitar la configuración de un nivel (vuelve a heredar)' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [TicketScopeQueryDto, Object]),
    __metadata("design:returntype", void 0)
], PosTicketSettingsController.prototype, "reset", null);
exports.PosTicketSettingsController = PosTicketSettingsController = __decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permission_guard_1.PermissionGuard),
    (0, common_1.Controller)('tenant/pos-ticket-settings'),
    (0, swagger_1.ApiTags)('POS ticket settings'),
    (0, swagger_1.ApiBearerAuth)(),
    __metadata("design:paramtypes", [pos_ticket_settings_service_1.PosTicketSettingsService])
], PosTicketSettingsController);
//# sourceMappingURL=pos-ticket-settings.controller.js.map