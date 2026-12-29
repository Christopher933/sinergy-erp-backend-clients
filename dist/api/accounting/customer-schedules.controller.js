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
exports.CustomerSchedulesController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const require_permissions_decorator_1 = require("../rbac/decorators/require-permissions.decorator");
const permission_guard_1 = require("../rbac/guards/permission.guard");
const customer_schedule_dto_1 = require("./dto/customer-schedule.dto");
const customer_schedule_service_1 = require("./services/customer-schedule.service");
let CustomerSchedulesController = class CustomerSchedulesController {
    schedules;
    constructor(schedules) {
        this.schedules = schedules;
    }
    list(query, req) {
        return this.schedules.list(actor(req), query.kind);
    }
    get(id, query, req) {
        return this.schedules.get(actor(req), id, query.kind);
    }
    save(id, dto, req) {
        return this.schedules.save(actor(req), id, dto);
    }
    remove(id, query, req) {
        return this.schedules.remove(actor(req), id, query.kind);
    }
    done(id, dto, req) {
        return this.schedules.done(actor(req), id, dto.kind);
    }
    send(id, dto, req) {
        return this.schedules.sendStatement(actor(req), id, dto.to_email);
    }
};
exports.CustomerSchedulesController = CustomerSchedulesController;
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: 'Clientes programados para estado de cuenta o facturación' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [customer_schedule_dto_1.ScheduleKindDto, Object]),
    __metadata("design:returntype", void 0)
], CustomerSchedulesController.prototype, "list", null);
__decorate([
    (0, common_1.Get)(':customerId'),
    __param(0, (0, common_1.Param)('customerId', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Query)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, customer_schedule_dto_1.ScheduleKindDto, Object]),
    __metadata("design:returntype", void 0)
], CustomerSchedulesController.prototype, "get", null);
__decorate([
    (0, common_1.Put)(':customerId'),
    __param(0, (0, common_1.Param)('customerId', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, customer_schedule_dto_1.SaveScheduleDto, Object]),
    __metadata("design:returntype", void 0)
], CustomerSchedulesController.prototype, "save", null);
__decorate([
    (0, common_1.Delete)(':customerId'),
    (0, common_1.HttpCode)(204),
    __param(0, (0, common_1.Param)('customerId', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Query)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, customer_schedule_dto_1.ScheduleKindDto, Object]),
    __metadata("design:returntype", void 0)
], CustomerSchedulesController.prototype, "remove", null);
__decorate([
    (0, common_1.Post)(':customerId/done'),
    (0, common_1.HttpCode)(204),
    (0, swagger_1.ApiOperation)({ summary: 'Marcar como hecho y pasar a la siguiente fecha' }),
    __param(0, (0, common_1.Param)('customerId', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, customer_schedule_dto_1.ScheduleKindDto, Object]),
    __metadata("design:returntype", void 0)
], CustomerSchedulesController.prototype, "done", null);
__decorate([
    (0, common_1.Post)(':customerId/send-statement'),
    (0, common_1.HttpCode)(204),
    (0, swagger_1.ApiOperation)({ summary: 'Enviar por correo el estado de cuenta' }),
    __param(0, (0, common_1.Param)('customerId', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, customer_schedule_dto_1.SendStatementDto, Object]),
    __metadata("design:returntype", void 0)
], CustomerSchedulesController.prototype, "send", null);
exports.CustomerSchedulesController = CustomerSchedulesController = __decorate([
    (0, swagger_1.ApiTags)('Customer schedules'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('tenant/customer-schedules'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permission_guard_1.PermissionGuard),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Accounting', action: 'Read' }),
    __metadata("design:paramtypes", [customer_schedule_service_1.CustomerScheduleService])
], CustomerSchedulesController);
const actor = (req) => ({ tenantId: req.user.tenant_id, userId: req.user.id });
//# sourceMappingURL=customer-schedules.controller.js.map