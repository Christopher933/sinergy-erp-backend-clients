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
exports.RemissionController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../../auth/jwt-auth.guard");
const require_permissions_decorator_1 = require("../../rbac/decorators/require-permissions.decorator");
const permission_guard_1 = require("../../rbac/guards/permission.guard");
const remission_dto_1 = require("../dto/remission.dto");
const remission_service_1 = require("../services/remission.service");
let RemissionController = class RemissionController {
    remissions;
    constructor(remissions) {
        this.remissions = remissions;
    }
    async pdf(id, req, res) {
        const { buffer, fileName } = await this.remissions.pdf(req.user.tenant_id, id);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
        res.send(buffer);
    }
    invoice(dto, req) {
        return this.remissions.invoice(req.user.tenant_id, req.user.id, dto);
    }
};
exports.RemissionController = RemissionController;
__decorate([
    (0, common_1.Get)('orders/:id/pdf'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'sales_orders', action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Nota de remisión de una orden' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], RemissionController.prototype, "pdf", null);
__decorate([
    (0, common_1.Post)('invoice'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Accounting', action: 'Read' }, { entityType: 'electronic_invoices', action: 'Stamp' }),
    (0, swagger_1.ApiOperation)({ summary: 'Facturar varias remisiones en un solo CFDI' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [remission_dto_1.InvoiceRemissionsDto, Object]),
    __metadata("design:returntype", void 0)
], RemissionController.prototype, "invoice", null);
exports.RemissionController = RemissionController = __decorate([
    (0, swagger_1.ApiTags)('Remissions'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('tenant/remissions'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permission_guard_1.PermissionGuard),
    __metadata("design:paramtypes", [remission_service_1.RemissionService])
], RemissionController);
//# sourceMappingURL=remission.controller.js.map