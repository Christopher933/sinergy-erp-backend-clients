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
exports.AttendancePunch = void 0;
const typeorm_1 = require("typeorm");
let AttendancePunch = class AttendancePunch {
    id;
    tenant_id;
    device_id;
    employee_id;
    device_pin;
    punched_at;
    punch_date;
    punch_state;
    verify_type;
    raw_line;
    created_at;
};
exports.AttendancePunch = AttendancePunch;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], AttendancePunch.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'tenant_id', type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], AttendancePunch.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], AttendancePunch.prototype, "device_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], AttendancePunch.prototype, "employee_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 30 }),
    __metadata("design:type", String)
], AttendancePunch.prototype, "device_pin", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime' }),
    __metadata("design:type", String)
], AttendancePunch.prototype, "punched_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date' }),
    __metadata("design:type", String)
], AttendancePunch.prototype, "punch_date", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'smallint', default: 0 }),
    __metadata("design:type", Number)
], AttendancePunch.prototype, "punch_state", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'smallint', default: 0 }),
    __metadata("design:type", Number)
], AttendancePunch.prototype, "verify_type", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], AttendancePunch.prototype, "raw_line", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], AttendancePunch.prototype, "created_at", void 0);
exports.AttendancePunch = AttendancePunch = __decorate([
    (0, typeorm_1.Entity)('attendance_punches'),
    (0, typeorm_1.Index)('UQ_attendance_punch', ['device_id', 'device_pin', 'punched_at'], { unique: true }),
    (0, typeorm_1.Index)('IDX_attendance_punch_tenant_date', ['tenant_id', 'punch_date']),
    (0, typeorm_1.Index)('IDX_attendance_punch_employee', ['employee_id', 'punch_date'])
], AttendancePunch);
//# sourceMappingURL=attendance-punch.entity.js.map