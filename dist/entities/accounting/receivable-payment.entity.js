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
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReceivablePayment = void 0;
const typeorm_1 = require("typeorm");
let ReceivablePayment = class ReceivablePayment {
    id;
    tenant_id;
    folio;
    bank_account_id;
    complement_status;
    complement_message;
    created_by;
    created_at;
};
exports.ReceivablePayment = ReceivablePayment;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], ReceivablePayment.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], ReceivablePayment.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 24 }),
    __metadata("design:type", String)
], ReceivablePayment.prototype, "folio", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], ReceivablePayment.prototype, "bank_account_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 12, default: 'pending' }),
    __metadata("design:type", String)
], ReceivablePayment.prototype, "complement_status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 500, nullable: true }),
    __metadata("design:type", Object)
], ReceivablePayment.prototype, "complement_message", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], ReceivablePayment.prototype, "created_by", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], ReceivablePayment.prototype, "created_at", void 0);
exports.ReceivablePayment = ReceivablePayment = __decorate([
    (0, typeorm_1.Entity)('acc_receivable_payments'),
    (0, typeorm_1.Index)('uq_acc_receivable_payment_folio', ['tenant_id', 'folio'], { unique: true })
], ReceivablePayment);
//# sourceMappingURL=receivable-payment.entity.js.map