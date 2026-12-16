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
exports.BackgroundProcessesController = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const jwt_permission_util_1 = require("../rbac/utils/jwt-permission.util");
const background_process_log_service_1 = require("./background-process-log.service");
const sales_order_stock_wait_service_1 = require("../sales-orders/services/sales-order-stock-wait.service");
let BackgroundProcessesController = class BackgroundProcessesController {
    logs;
    moduleRef;
    constructor(logs, moduleRef) {
        this.logs = logs;
        this.moduleRef = moduleRef;
    }
    async list(req) {
        this.assertRead(req.user);
        const tenantId = req.user.tenant_id;
        const stockWait = this.stockWait();
        const policy = await stockWait.policy(tenantId);
        const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
        return [
            {
                code: sales_order_stock_wait_service_1.STOCK_WAITING_ORDERS_PROCESS,
                name: 'Surtir órdenes en espera',
                description: 'Cuando entra inventario (recepción de compra, ajuste, traspaso o una orden cancelada), aparta mercancía para las órdenes que se crearon sin stock, en orden de fecha de entrega. Si ya alcanza todo, la orden pasa a Reservada.',
                module: 'Ventas',
                enabled: policy.allowOutOfStock || policy.backorders,
                enabled_by: policy.allowOutOfStock
                    ? 'Órdenes sin stock (Configuración › Órdenes de venta)'
                    : policy.backorders
                        ? 'Faltantes en otra orden (Proceso de Mesa de Control)'
                        : null,
                schedule: 'Al recibir inventario, al cancelar y cada 10 minutos',
                waiting_orders: await stockWait.waitingCount(tenantId),
                last_run_at: stockWait.lastRunAt(tenantId),
                last_activity_at: await this.logs.lastActivity(tenantId, sales_order_stock_wait_service_1.STOCK_WAITING_ORDERS_PROCESS),
                last_24h: await this.logs.countSince(tenantId, sales_order_stock_wait_service_1.STOCK_WAITING_ORDERS_PROCESS, since),
            },
        ];
    }
    logsList(req, process, event, search, page, limit) {
        this.assertRead(req.user);
        return this.logs.list(req.user.tenant_id, {
            process: process?.trim() || undefined,
            event: event?.trim() || undefined,
            search,
            page: Number(page) || 1,
            limit: Number(limit) || 50,
        });
    }
    async run(code, req) {
        if (!(0, jwt_permission_util_1.userHasJwtPermission)(req.user, 'sales_orders', 'Update')) {
            throw new common_1.ForbiddenException('No puedes correr este proceso');
        }
        if (code !== sales_order_stock_wait_service_1.STOCK_WAITING_ORDERS_PROCESS)
            throw new common_1.NotFoundException('Proceso no encontrado');
        return this.stockWait().run(req.user.tenant_id, { trigger: 'manual', userId: req.user.id, sourceLabel: 'Correr ahora' });
    }
    stockWait() {
        return this.moduleRef.get(sales_order_stock_wait_service_1.SalesOrderStockWaitService, { strict: false });
    }
    assertRead(user) {
        if (!(0, jwt_permission_util_1.userHasJwtPermission)(user, 'sales_orders', 'Read') && !(0, jwt_permission_util_1.userHasJwtPermission)(user, 'sales_orders', 'Update')) {
            throw new common_1.ForbiddenException('No puedes ver los procesos en segundo plano');
        }
    }
};
exports.BackgroundProcessesController = BackgroundProcessesController;
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: 'Procesos en segundo plano de la organización, con su estado' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BackgroundProcessesController.prototype, "list", null);
__decorate([
    (0, common_1.Get)('logs'),
    (0, swagger_1.ApiOperation)({ summary: 'Bitácora: qué hizo cada proceso (más reciente primero)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('process')),
    __param(2, (0, common_1.Query)('event')),
    __param(3, (0, common_1.Query)('search')),
    __param(4, (0, common_1.Query)('page')),
    __param(5, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String, String, String]),
    __metadata("design:returntype", void 0)
], BackgroundProcessesController.prototype, "logsList", null);
__decorate([
    (0, common_1.Post)(':code/run'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({ summary: 'Correr el proceso ahora' }),
    __param(0, (0, common_1.Param)('code')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], BackgroundProcessesController.prototype, "run", null);
exports.BackgroundProcessesController = BackgroundProcessesController = __decorate([
    (0, swagger_1.ApiTags)('Procesos en segundo plano'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('tenant/background-processes'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __metadata("design:paramtypes", [background_process_log_service_1.BackgroundProcessLogService,
        core_1.ModuleRef])
], BackgroundProcessesController);
//# sourceMappingURL=background-processes.controller.js.map