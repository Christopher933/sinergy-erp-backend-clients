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
exports.UpdateAttendanceDeviceDto = exports.CreateAttendanceDeviceDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const attendance_timezone_util_1 = require("../attendance-timezone.util");
class CreateAttendanceDeviceDto {
    serial_number;
    name;
    location;
    timezone;
}
exports.CreateAttendanceDeviceDto = CreateAttendanceDeviceDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(/^[A-Za-z0-9-]{4,50}$/, { message: 'Número de serie inválido' }),
    __metadata("design:type", String)
], CreateAttendanceDeviceDto.prototype, "serial_number", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], CreateAttendanceDeviceDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(150),
    __metadata("design:type", Object)
], CreateAttendanceDeviceDto.prototype, "location", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(attendance_timezone_util_1.ATTENDANCE_TIMEZONE_VALUES, { message: 'Zona horaria inválida' }),
    __metadata("design:type", String)
], CreateAttendanceDeviceDto.prototype, "timezone", void 0);
class UpdateAttendanceDeviceDto extends (0, swagger_1.PartialType)(CreateAttendanceDeviceDto) {
    is_active;
}
exports.UpdateAttendanceDeviceDto = UpdateAttendanceDeviceDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateAttendanceDeviceDto.prototype, "is_active", void 0);
//# sourceMappingURL=attendance-device.dto.js.map