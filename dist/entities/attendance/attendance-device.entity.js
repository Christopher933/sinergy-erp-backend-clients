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
exports.AttendanceDevice = void 0;
const typeorm_1 = require("typeorm");
let AttendanceDevice = class AttendanceDevice {
    id;
    tenant_id;
    serial_number;
    name;
    location;
    timezone;
    timezone_offset;
    is_active;
    last_seen_at;
    last_ip;
    device_info;
    created_at;
    updated_at;
};
exports.AttendanceDevice = AttendanceDevice;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], AttendanceDevice.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'tenant_id', type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], AttendanceDevice.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 50 }),
    __metadata("design:type", String)
], AttendanceDevice.prototype, "serial_number", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120 }),
    __metadata("design:type", String)
], AttendanceDevice.prototype, "name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 150, nullable: true }),
    __metadata("design:type", Object)
], AttendanceDevice.prototype, "location", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64, default: 'America/Tijuana' }),
    __metadata("design:type", String)
], AttendanceDevice.prototype, "timezone", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'smallint', default: -8 }),
    __metadata("design:type", Number)
], AttendanceDevice.prototype, "timezone_offset", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true }),
    __metadata("design:type", Boolean)
], AttendanceDevice.prototype, "is_active", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true }),
    __metadata("design:type", Object)
], AttendanceDevice.prototype, "last_seen_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64, nullable: true }),
    __metadata("design:type", Object)
], AttendanceDevice.prototype, "last_ip", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: true }),
    __metadata("design:type", Object)
], AttendanceDevice.prototype, "device_info", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], AttendanceDevice.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], AttendanceDevice.prototype, "updated_at", void 0);
exports.AttendanceDevice = AttendanceDevice = __decorate([
    (0, typeorm_1.Entity)('attendance_devices'),
    (0, typeorm_1.Index)('UQ_attendance_devices_serial', ['serial_number'], { unique: true }),
    (0, typeorm_1.Index)('IDX_attendance_devices_tenant', ['tenant_id'])
], AttendanceDevice);
//# sourceMappingURL=attendance-device.entity.js.map