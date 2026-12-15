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
exports.IclockController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const attendance_service_1 = require("./attendance.service");
let IclockController = class IclockController {
    attendance;
    constructor(attendance) {
        this.attendance = attendance;
    }
    options(sn, req) {
        return this.attendance.admsOptions(sn, clientIp(req));
    }
    upload(sn, table, body, req) {
        return this.attendance.admsUpload(sn, table ?? '', body, clientIp(req));
    }
    getRequest(sn, info, req) {
        return this.attendance.admsGetRequest(sn, info, clientIp(req));
    }
    deviceCmd(sn, req) {
        return this.attendance.admsPing(sn, clientIp(req));
    }
    ping(sn, req) {
        return this.attendance.admsPing(sn, clientIp(req));
    }
};
exports.IclockController = IclockController;
__decorate([
    (0, common_1.Get)('cdata'),
    (0, common_1.Header)('Content-Type', 'text/plain'),
    __param(0, (0, common_1.Query)('SN')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], IclockController.prototype, "options", null);
__decorate([
    (0, common_1.Post)('cdata'),
    (0, common_1.HttpCode)(200),
    (0, common_1.Header)('Content-Type', 'text/plain'),
    __param(0, (0, common_1.Query)('SN')),
    __param(1, (0, common_1.Query)('table')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object, Object]),
    __metadata("design:returntype", void 0)
], IclockController.prototype, "upload", null);
__decorate([
    (0, common_1.Get)('getrequest'),
    (0, common_1.Header)('Content-Type', 'text/plain'),
    __param(0, (0, common_1.Query)('SN')),
    __param(1, (0, common_1.Query)('INFO')),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", void 0)
], IclockController.prototype, "getRequest", null);
__decorate([
    (0, common_1.Post)('devicecmd'),
    (0, common_1.HttpCode)(200),
    (0, common_1.Header)('Content-Type', 'text/plain'),
    __param(0, (0, common_1.Query)('SN')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], IclockController.prototype, "deviceCmd", null);
__decorate([
    (0, common_1.Get)('ping'),
    (0, common_1.Header)('Content-Type', 'text/plain'),
    __param(0, (0, common_1.Query)('SN')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], IclockController.prototype, "ping", null);
exports.IclockController = IclockController = __decorate([
    (0, swagger_1.ApiExcludeController)(),
    (0, common_1.Controller)('iclock'),
    __metadata("design:paramtypes", [attendance_service_1.AttendanceService])
], IclockController);
function clientIp(req) {
    const forwarded = String(req.headers?.['x-forwarded-for'] ?? '').split(',')[0].trim();
    return forwarded || req.ip || req.socket?.remoteAddress || '';
}
//# sourceMappingURL=iclock.controller.js.map