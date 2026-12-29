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
exports.DriverReturnController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../../auth/jwt-auth.guard");
const tenant_module_validation_guard_1 = require("../../auth/tenant-module-validation.guard");
const require_permissions_decorator_1 = require("../../rbac/decorators/require-permissions.decorator");
const permission_guard_1 = require("../../rbac/guards/permission.guard");
const delivery_billing_dto_1 = require("../dto/delivery-billing.dto");
const driver_return_service_1 = require("../services/driver-return.service");
const send_pdf_util_1 = require("../utils/send-pdf.util");
const ENTITY = 'DriverReturn';
let DriverReturnController = class DriverReturnController {
    service;
    constructor(service) {
        this.service = service;
    }
    list(query, req) {
        return this.service.list(req.user.tenant_id, query);
    }
    async report(query, req, res) {
        (0, send_pdf_util_1.sendPdf)(res, await this.service.reportPdf(req.user.tenant_id, query));
    }
    findOne(id, req) {
        return this.service.findOne(req.user.tenant_id, id);
    }
    async receipt(id, req, res) {
        (0, send_pdf_util_1.sendPdf)(res, await this.service.receiptPdf(req.user.tenant_id, id));
    }
    start(id, req) {
        return this.service.start(req.user.tenant_id, req.user.id, id);
    }
    check(id, documentId, dto, req) {
        return this.service.check(req.user.tenant_id, req.user.id, id, documentId, dto);
    }
    close(id, dto, req) {
        return this.service.close(req.user.tenant_id, req.user.id, id, dto.notes);
    }
};
exports.DriverReturnController = DriverReturnController;
__decorate([
    (0, common_1.Get)(),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Choferes por recibir o ya recibidos' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [delivery_billing_dto_1.QueryDriverReturnsDto, Object]),
    __metadata("design:returntype", void 0)
], DriverReturnController.prototype, "list", null);
__decorate([
    (0, common_1.Get)('report'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'PDF de todos los choferes con sus folios' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [delivery_billing_dto_1.QueryDriverReturnsDto, Object, Object]),
    __metadata("design:returntype", Promise)
], DriverReturnController.prototype, "report", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Documentos y efectivo de un chofer' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], DriverReturnController.prototype, "findOne", null);
__decorate([
    (0, common_1.Get)(':id/receipt'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Recibo del retorno de un chofer' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], DriverReturnController.prototype, "receipt", null);
__decorate([
    (0, common_1.Post)(':id/start'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Update' }),
    (0, swagger_1.ApiOperation)({ summary: 'El chofer llegó: empezar a recibir' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], DriverReturnController.prototype, "start", null);
__decorate([
    (0, common_1.Post)(':id/documents/:documentId'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Update' }),
    (0, swagger_1.ApiOperation)({ summary: 'Marcar un documento: recibido, no aparece o pendiente' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Param)('documentId', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, delivery_billing_dto_1.CheckShippingDocumentDto, Object]),
    __metadata("design:returntype", void 0)
], DriverReturnController.prototype, "check", null);
__decorate([
    (0, common_1.Post)(':id/close'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Update' }),
    (0, swagger_1.ApiOperation)({ summary: 'Cerrar Caja: registra el efectivo y, si la mercancía ya se revisó, libera la unidad' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, delivery_billing_dto_1.CloseDriverReturnDto, Object]),
    __metadata("design:returntype", void 0)
], DriverReturnController.prototype, "close", null);
exports.DriverReturnController = DriverReturnController = __decorate([
    (0, swagger_1.ApiTags)('Retorno de unidad · Caja'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('tenant/driver-returns'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, tenant_module_validation_guard_1.TenantModuleValidationGuard, permission_guard_1.PermissionGuard),
    __metadata("design:paramtypes", [driver_return_service_1.DriverReturnService])
], DriverReturnController);
//# sourceMappingURL=driver-return.controller.js.map