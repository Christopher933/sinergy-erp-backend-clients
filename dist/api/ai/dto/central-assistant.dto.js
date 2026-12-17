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
exports.AssistantWhatsappSendDto = exports.CentralAssistantTurnDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
class CentralAssistantTurnDto {
    message;
    history;
}
exports.CentralAssistantTurnDto = CentralAssistantTurnDto;
__decorate([
    (0, swagger_1.ApiProperty)({ required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(4000),
    __metadata("design:type", String)
], CentralAssistantTurnDto.prototype, "message", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ required: false, description: 'JSON: [{ role: "user" | "assistant", text }]' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(60000),
    __metadata("design:type", String)
], CentralAssistantTurnDto.prototype, "history", void 0);
class AssistantWhatsappSendDto {
    phone;
    customer_id;
    save_phone;
    message;
}
exports.AssistantWhatsappSendDto = AssistantWhatsappSendDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Número a 10 dígitos o con lada de país' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(32),
    __metadata("design:type", String)
], AssistantWhatsappSendDto.prototype, "phone", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(36),
    __metadata("design:type", String)
], AssistantWhatsappSendDto.prototype, "customer_id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ required: false, description: '"true" para guardar el número en el cliente' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(5),
    __metadata("design:type", String)
], AssistantWhatsappSendDto.prototype, "save_phone", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(4000),
    __metadata("design:type", String)
], AssistantWhatsappSendDto.prototype, "message", void 0);
//# sourceMappingURL=central-assistant.dto.js.map