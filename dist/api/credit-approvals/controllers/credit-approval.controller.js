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
exports.CreditApprovalController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../../auth/jwt-auth.guard");
const require_permissions_decorator_1 = require("../../rbac/decorators/require-permissions.decorator");
const permission_guard_1 = require("../../rbac/guards/permission.guard");
const credit_approval_dto_1 = require("../dto/credit-approval.dto");
const credit_hold_service_1 = require("../services/credit-hold.service");
const READ = { entityType: 'Accounting', action: 'Read' };
const APPROVE = { entityType: 'Accounting', action: 'ApproveCredit' };
let CreditApprovalController = class CreditApprovalController {
    holds;
    constructor(holds) {
        this.holds = holds;
    }
    list(req) {
        return this.holds.list(req.user.tenant_id);
    }
    count(req) {
        return this.holds.count(req.user.tenant_id);
    }
    approve(orderId, dto, req) {
        return this.holds.approve(req.user.tenant_id, req.user.id, orderId, dto);
    }
    reject(orderId, dto, req) {
        return this.holds.reject(req.user.tenant_id, req.user.id, orderId, dto.note);
    }
    cancelAgreement(id, req) {
        return this.holds.cancelAgreement(req.user.tenant_id, req.user.id, id);
    }
};
exports.CreditApprovalController = CreditApprovalController;
__decorate([
    (0, common_1.Get)(),
    (0, require_permissions_decorator_1.RequirePermissions)(READ),
    (0, swagger_1.ApiOperation)({ summary: 'Órdenes por autorizar, decisiones recientes y acuerdos vigentes' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CreditApprovalController.prototype, "list", null);
__decorate([
    (0, common_1.Get)('count'),
    (0, require_permissions_decorator_1.RequirePermissions)(READ),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CreditApprovalController.prototype, "count", null);
__decorate([
    (0, common_1.Post)('orders/:orderId/approve'),
    (0, common_1.HttpCode)(200),
    (0, require_permissions_decorator_1.RequirePermissions)(APPROVE),
    (0, swagger_1.ApiOperation)({ summary: 'Autorizar una orden, sola o con un acuerdo de pago' }),
    __param(0, (0, common_1.Param)('orderId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, credit_approval_dto_1.ApproveCreditDto, Object]),
    __metadata("design:returntype", void 0)
], CreditApprovalController.prototype, "approve", null);
__decorate([
    (0, common_1.Post)('orders/:orderId/reject'),
    (0, common_1.HttpCode)(204),
    (0, require_permissions_decorator_1.RequirePermissions)(APPROVE),
    __param(0, (0, common_1.Param)('orderId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, credit_approval_dto_1.RejectCreditDto, Object]),
    __metadata("design:returntype", void 0)
], CreditApprovalController.prototype, "reject", null);
__decorate([
    (0, common_1.Post)('agreements/:id/cancel'),
    (0, common_1.HttpCode)(204),
    (0, require_permissions_decorator_1.RequirePermissions)(APPROVE),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], CreditApprovalController.prototype, "cancelAgreement", null);
exports.CreditApprovalController = CreditApprovalController = __decorate([
    (0, swagger_1.ApiTags)('Credit approvals'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('tenant/credit-approvals'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permission_guard_1.PermissionGuard),
    __metadata("design:paramtypes", [credit_hold_service_1.CreditHoldService])
], CreditApprovalController);
//# sourceMappingURL=credit-approval.controller.js.map