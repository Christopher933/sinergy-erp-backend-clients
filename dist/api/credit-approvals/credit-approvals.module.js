"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreditApprovalsModule = void 0;
const common_1 = require("@nestjs/common");
const receivables_service_1 = require("../accounting/services/receivables.service");
const customers_module_1 = require("../customers/customers.module");
const rbac_module_1 = require("../rbac/rbac.module");
const credit_approval_controller_1 = require("./controllers/credit-approval.controller");
const credit_hold_service_1 = require("./services/credit-hold.service");
let CreditApprovalsModule = class CreditApprovalsModule {
};
exports.CreditApprovalsModule = CreditApprovalsModule;
exports.CreditApprovalsModule = CreditApprovalsModule = __decorate([
    (0, common_1.Module)({
        imports: [rbac_module_1.RBACModule, customers_module_1.CustomersModule],
        controllers: [credit_approval_controller_1.CreditApprovalController],
        providers: [credit_hold_service_1.CreditHoldService, receivables_service_1.ReceivablesService],
        exports: [credit_hold_service_1.CreditHoldService],
    })
], CreditApprovalsModule);
//# sourceMappingURL=credit-approvals.module.js.map