"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeliveryBillingModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const rbac_1 = require("../../entities/rbac");
const auth_module_1 = require("../auth/auth.module");
const tenant_module_validation_guard_1 = require("../auth/tenant-module-validation.guard");
const electronic_invoicing_module_1 = require("../electronic-invoicing/electronic-invoicing.module");
const pos_shifts_module_1 = require("../pos-shifts/pos-shifts.module");
const rbac_module_1 = require("../rbac/rbac.module");
const sales_orders_module_1 = require("../sales-orders/sales-orders.module");
const shippings_module_1 = require("../shippings/shippings.module");
const unit_returns_module_1 = require("../unit-returns/unit-returns.module");
const delivery_billing_controller_1 = require("./controllers/delivery-billing.controller");
const driver_return_controller_1 = require("./controllers/driver-return.controller");
const delivery_billing_service_1 = require("./services/delivery-billing.service");
const driver_return_service_1 = require("./services/driver-return.service");
let DeliveryBillingModule = class DeliveryBillingModule {
};
exports.DeliveryBillingModule = DeliveryBillingModule;
exports.DeliveryBillingModule = DeliveryBillingModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([rbac_1.TenantModule, rbac_1.Module]),
            auth_module_1.AuthModule,
            rbac_module_1.RBACModule,
            sales_orders_module_1.SalesOrdersModule,
            shippings_module_1.ShippingsModule,
            unit_returns_module_1.UnitReturnsModule,
            pos_shifts_module_1.PosShiftsModule,
            electronic_invoicing_module_1.ElectronicInvoicingModule,
        ],
        controllers: [delivery_billing_controller_1.DeliveryBillingController, driver_return_controller_1.DriverReturnController],
        providers: [delivery_billing_service_1.DeliveryBillingService, driver_return_service_1.DriverReturnService, tenant_module_validation_guard_1.TenantModuleValidationGuard],
    })
], DeliveryBillingModule);
//# sourceMappingURL=delivery-billing.module.js.map