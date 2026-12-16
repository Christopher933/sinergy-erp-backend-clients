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
exports.UpdateAiSettingsDto = void 0;
const class_validator_1 = require("class-validator");
const ai_constants_1 = require("../ai.constants");
class UpdateAiSettingsDto {
    provider;
    api_key;
    model;
    is_enabled;
}
exports.UpdateAiSettingsDto = UpdateAiSettingsDto;
__decorate([
    (0, class_validator_1.IsIn)(ai_constants_1.AI_PROVIDERS.map((provider) => provider.code), { message: 'Proveedor de IA no válido' }),
    __metadata("design:type", String)
], UpdateAiSettingsDto.prototype, "provider", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata("design:type", String)
], UpdateAiSettingsDto.prototype, "api_key", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(100),
    __metadata("design:type", String)
], UpdateAiSettingsDto.prototype, "model", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateAiSettingsDto.prototype, "is_enabled", void 0);
//# sourceMappingURL=update-ai-settings.dto.js.map