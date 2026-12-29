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
exports.CustomerSchedule = exports.SCHEDULE_FREQUENCIES = exports.SCHEDULE_KINDS = void 0;
const typeorm_1 = require("typeorm");
exports.SCHEDULE_KINDS = ['statement', 'invoicing'];
exports.SCHEDULE_FREQUENCIES = ['once', 'weekly', 'biweekly', 'monthly'];
let CustomerSchedule = class CustomerSchedule {
    id;
    tenant_id;
    party_key;
    customer_id;
    kind;
    frequency;
    month_day;
    next_date;
    note;
    last_done_at;
    last_done_by;
    updated_by;
    created_at;
    updated_at;
};
exports.CustomerSchedule = CustomerSchedule;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], CustomerSchedule.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], CustomerSchedule.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 60 }),
    __metadata("design:type", String)
], CustomerSchedule.prototype, "party_key", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int' }),
    __metadata("design:type", Number)
], CustomerSchedule.prototype, "customer_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 12 }),
    __metadata("design:type", String)
], CustomerSchedule.prototype, "kind", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 12 }),
    __metadata("design:type", String)
], CustomerSchedule.prototype, "frequency", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'tinyint', unsigned: true }),
    __metadata("design:type", Number)
], CustomerSchedule.prototype, "month_day", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', nullable: true }),
    __metadata("design:type", Object)
], CustomerSchedule.prototype, "next_date", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 200, nullable: true }),
    __metadata("design:type", Object)
], CustomerSchedule.prototype, "note", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Object)
], CustomerSchedule.prototype, "last_done_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], CustomerSchedule.prototype, "last_done_by", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], CustomerSchedule.prototype, "updated_by", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], CustomerSchedule.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], CustomerSchedule.prototype, "updated_at", void 0);
exports.CustomerSchedule = CustomerSchedule = __decorate([
    (0, typeorm_1.Entity)('acc_customer_schedules'),
    (0, typeorm_1.Index)('uq_customer_schedule', ['tenant_id', 'party_key', 'kind'], { unique: true })
], CustomerSchedule);
//# sourceMappingURL=customer-schedule.entity.js.map