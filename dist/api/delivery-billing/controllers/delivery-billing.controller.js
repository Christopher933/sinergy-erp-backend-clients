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
exports.DeliveryBillingController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../../auth/jwt-auth.guard");
const tenant_module_validation_guard_1 = require("../../auth/tenant-module-validation.guard");
const require_permissions_decorator_1 = require("../../rbac/decorators/require-permissions.decorator");
const permission_guard_1 = require("../../rbac/guards/permission.guard");
const delivery_billing_dto_1 = require("../dto/delivery-billing.dto");
const delivery_billing_service_1 = require("../services/delivery-billing.service");
const send_pdf_util_1 = require("../utils/send-pdf.util");
const ENTITY = 'DeliveryBilling';
let DeliveryBillingController = class DeliveryBillingController {
    service;
    constructor(service) {
        this.service = service;
    }
    list(query, req) {
        return this.service.list(req.user.tenant_id, query);
    }
    series(req) {
        return this.service.series(req.user.tenant_id);
    }
    updateSeries(dto, req) {
        return this.service.updateSeries(req.user.tenant_id, dto);
    }
    create(id, dto, req) {
        return this.service.create(req.user.tenant_id, req.user.id, id, dto);
    }
    async documentPdf(id, shippingId, req, res) {
        (0, send_pdf_util_1.sendPdf)(res, await this.service.documentPdf(req.user.tenant_id, id, shippingId));
    }
    cancel(id, req) {
        return this.service.cancel(req.user.tenant_id, req.user.id, id);
    }
    async sheet(id, req, res) {
        (0, send_pdf_util_1.sendPdf)(res, await this.service.driverSheet(req.user.tenant_id, id));
    }
};
exports.DeliveryBillingController = DeliveryBillingController;
__decorate([
    (0, common_1.Get)(),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Envíos del rango con el documento de cada orden' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [delivery_billing_dto_1.QueryDeliveryBillingDto, Object]),
    __metadata("design:returntype", void 0)
], DeliveryBillingController.prototype, "list", null);
__decorate([
    (0, common_1.Get)('series'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Siguiente folio de RE, CN, CR y N' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], DeliveryBillingController.prototype, "series", null);
__decorate([
    (0, common_1.Put)('series'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Create' }),
    (0, swagger_1.ApiOperation)({ summary: 'Definir el siguiente folio de una serie' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [delivery_billing_dto_1.UpdateDocumentSeriesDto, Object]),
    __metadata("design:returntype", void 0)
], DeliveryBillingController.prototype, "updateSeries", null);
__decorate([
    (0, common_1.Post)('orders/:id/document'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Create' }),
    (0, swagger_1.ApiOperation)({ summary: 'Generar factura, remisión o notificación de una orden' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, delivery_billing_dto_1.CreateOrderDocumentDto, Object]),
    __metadata("design:returntype", void 0)
], DeliveryBillingController.prototype, "create", null);
__decorate([
    (0, common_1.Get)('orders/:id/pdf'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'PDF del documento de la orden' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Query)('shipping_id', new common_1.ParseUUIDPipe({ optional: true }))),
    __param(2, (0, common_1.Req)()),
    __param(3, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object, Object]),
    __metadata("design:returntype", Promise)
], DeliveryBillingController.prototype, "documentPdf", null);
__decorate([
    (0, common_1.Delete)('documents/:id'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Create' }),
    (0, swagger_1.ApiOperation)({ summary: 'Cancelar una remisión o notificación que no ha salido' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], DeliveryBillingController.prototype, "cancel", null);
__decorate([
    (0, common_1.Get)('shippings/:id/sheet'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Hoja del chofer' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], DeliveryBillingController.prototype, "sheet", null);
exports.DeliveryBillingController = DeliveryBillingController = __decorate([
    (0, swagger_1.ApiTags)('Facturación de envíos'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('tenant/delivery-billing'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, tenant_module_validation_guard_1.TenantModuleValidationGuard, permission_guard_1.PermissionGuard),
    __metadata("design:paramtypes", [delivery_billing_service_1.DeliveryBillingService])
], DeliveryBillingController);
//# sourceMappingURL=delivery-billing.controller.js.map