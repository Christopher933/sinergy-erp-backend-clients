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
exports.DriverLicenseReaderService = void 0;
const common_1 = require("@nestjs/common");
const ai_client_service_1 = require("./ai-client.service");
const driver_license_util_1 = require("../utils/driver-license.util");
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
let DriverLicenseReaderService = class DriverLicenseReaderService {
    ai;
    constructor(ai) {
        this.ai = ai;
    }
    async read(tenantId, file) {
        if (!file?.buffer?.length)
            throw new common_1.BadRequestException('Sube la foto de la licencia');
        const mediaType = String(file.mimetype || '').toLowerCase();
        if (!IMAGE_TYPES.includes(mediaType)) {
            throw new common_1.BadRequestException('La licencia debe ser una foto JPG, PNG o WEBP');
        }
        if (file.buffer.length > MAX_IMAGE_BYTES) {
            throw new common_1.BadRequestException('La foto pesa más de 5 MB. Toma otra con menos resolución.');
        }
        const raw = await this.ai.extractFromImage(tenantId, {
            imageBase64: file.buffer.toString('base64'),
            mediaType,
            instructions: driver_license_util_1.DRIVER_LICENSE_INSTRUCTIONS,
            schema: driver_license_util_1.DRIVER_LICENSE_SCHEMA,
        });
        return (0, driver_license_util_1.normalizeDriverLicense)(raw);
    }
};
exports.DriverLicenseReaderService = DriverLicenseReaderService;
exports.DriverLicenseReaderService = DriverLicenseReaderService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [ai_client_service_1.AiClientService])
], DriverLicenseReaderService);
//# sourceMappingURL=driver-license-reader.service.js.map