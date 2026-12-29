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
exports.SaveBankAccountDto = exports.AssignCollectionAgentDto = exports.CreateReceivablePaymentDto = exports.DownloadComplementsDto = exports.QueryComplementsDto = exports.QueryReceivablePaymentsDto = exports.QueryStatementDto = exports.ExportReceivablesDto = exports.QueryPaymentApplicationDto = exports.QueryReceivablesDto = void 0;
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const pos_sale_payment_method_enum_1 = require("../../../entities/pos/pos-sale-payment-method.enum");
const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const DAY_MESSAGE = 'La fecha debe venir como AAAA-MM-DD.';
const upper = ({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value);
const trimmed = ({ value }) => (typeof value === 'string' ? value.trim() : value);
const flag = ({ value }) => value === true || value === 'true' || value === '1';
class QueryReceivablesDto {
    fiscal_configuration_id;
    cut_date;
    bucket_days;
    status;
    sale_type;
    agent;
    search;
}
exports.QueryReceivablesDto = QueryReceivablesDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], QueryReceivablesDto.prototype, "fiscal_configuration_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(DAY, { message: DAY_MESSAGE }),
    __metadata("design:type", String)
], QueryReceivablesDto.prototype, "cut_date", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(90),
    __metadata("design:type", Number)
], QueryReceivablesDto.prototype, "bucket_days", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['all', 'overdue', 'upcoming']),
    __metadata("design:type", String)
], QueryReceivablesDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['all', 'credit', 'cash']),
    __metadata("design:type", String)
], QueryReceivablesDto.prototype, "sale_type", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(36),
    __metadata("design:type", String)
], QueryReceivablesDto.prototype, "agent", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(80),
    __metadata("design:type", String)
], QueryReceivablesDto.prototype, "search", void 0);
class QueryPaymentApplicationDto {
    kind;
    fiscal_configuration_id;
    search;
}
exports.QueryPaymentApplicationDto = QueryPaymentApplicationDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['invoice', 'remission']),
    __metadata("design:type", String)
], QueryPaymentApplicationDto.prototype, "kind", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], QueryPaymentApplicationDto.prototype, "fiscal_configuration_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(80),
    __metadata("design:type", String)
], QueryPaymentApplicationDto.prototype, "search", void 0);
class ExportReceivablesDto extends QueryReceivablesDto {
    detail;
}
exports.ExportReceivablesDto = ExportReceivablesDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['company', 'branch', 'document']),
    __metadata("design:type", String)
], ExportReceivablesDto.prototype, "detail", void 0);
class QueryStatementDto {
    customer_id;
    scope;
    fiscal_configuration_id;
    date_from;
    date_to;
    only_pending;
}
exports.QueryStatementDto = QueryStatementDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], QueryStatementDto.prototype, "customer_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['company', 'branch']),
    __metadata("design:type", String)
], QueryStatementDto.prototype, "scope", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], QueryStatementDto.prototype, "fiscal_configuration_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(DAY, { message: DAY_MESSAGE }),
    __metadata("design:type", String)
], QueryStatementDto.prototype, "date_from", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(DAY, { message: DAY_MESSAGE }),
    __metadata("design:type", String)
], QueryStatementDto.prototype, "date_to", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Transform)(flag),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], QueryStatementDto.prototype, "only_pending", void 0);
class QueryReceivablePaymentsDto {
    date_from;
    date_to;
    fiscal_configuration_id;
    search;
}
exports.QueryReceivablePaymentsDto = QueryReceivablePaymentsDto;
__decorate([
    (0, class_validator_1.Matches)(DAY, { message: DAY_MESSAGE }),
    __metadata("design:type", String)
], QueryReceivablePaymentsDto.prototype, "date_from", void 0);
__decorate([
    (0, class_validator_1.Matches)(DAY, { message: DAY_MESSAGE }),
    __metadata("design:type", String)
], QueryReceivablePaymentsDto.prototype, "date_to", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], QueryReceivablePaymentsDto.prototype, "fiscal_configuration_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(80),
    __metadata("design:type", String)
], QueryReceivablePaymentsDto.prototype, "search", void 0);
class QueryComplementsDto extends QueryReceivablePaymentsDto {
    state;
}
exports.QueryComplementsDto = QueryComplementsDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['live', 'cancelled']),
    __metadata("design:type", String)
], QueryComplementsDto.prototype, "state", void 0);
class DownloadComplementsDto extends QueryComplementsDto {
    content;
    ids;
}
exports.DownloadComplementsDto = DownloadComplementsDto;
__decorate([
    (0, class_validator_1.IsIn)(['all', 'pdf', 'xml', 'excel']),
    __metadata("design:type", String)
], DownloadComplementsDto.prototype, "content", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(1000),
    (0, class_validator_1.IsUUID)('all', { each: true }),
    __metadata("design:type", Array)
], DownloadComplementsDto.prototype, "ids", void 0);
class CreateReceivablePaymentDto {
    order_ids;
    amounts;
    amount;
    payment_method;
    payment_date;
    reference_number;
    bank_account_id;
    expected_pending;
}
exports.CreateReceivablePaymentDto = CreateReceivablePaymentDto;
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1),
    (0, class_validator_1.ArrayMaxSize)(200),
    (0, class_validator_1.ArrayUnique)(),
    (0, class_validator_1.IsUUID)('all', { each: true }),
    __metadata("design:type", Array)
], CreateReceivablePaymentDto.prototype, "order_ids", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(200),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }, { each: true }),
    (0, class_validator_1.Min)(0.01, { each: true }),
    __metadata("design:type", Array)
], CreateReceivablePaymentDto.prototype, "amounts", void 0);
__decorate([
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(0.01),
    __metadata("design:type", Number)
], CreateReceivablePaymentDto.prototype, "amount", void 0);
__decorate([
    (0, class_validator_1.IsIn)([pos_sale_payment_method_enum_1.PosSalePaymentMethod.TRANSFER, pos_sale_payment_method_enum_1.PosSalePaymentMethod.CASH, pos_sale_payment_method_enum_1.PosSalePaymentMethod.CHECK, pos_sale_payment_method_enum_1.PosSalePaymentMethod.CARD]),
    __metadata("design:type", String)
], CreateReceivablePaymentDto.prototype, "payment_method", void 0);
__decorate([
    (0, class_validator_1.Matches)(DAY, { message: DAY_MESSAGE }),
    __metadata("design:type", String)
], CreateReceivablePaymentDto.prototype, "payment_date", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(100),
    __metadata("design:type", String)
], CreateReceivablePaymentDto.prototype, "reference_number", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreateReceivablePaymentDto.prototype, "bank_account_id", void 0);
__decorate([
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], CreateReceivablePaymentDto.prototype, "expected_pending", void 0);
class AssignCollectionAgentDto {
    customer_ids;
    user_id;
}
exports.AssignCollectionAgentDto = AssignCollectionAgentDto;
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1),
    (0, class_validator_1.ArrayMaxSize)(1000),
    (0, class_validator_1.ArrayUnique)(),
    (0, class_validator_1.IsInt)({ each: true }),
    __metadata("design:type", Array)
], AssignCollectionAgentDto.prototype, "customer_ids", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", Object)
], AssignCollectionAgentDto.prototype, "user_id", void 0);
class SaveBankAccountDto {
    fiscal_configuration_id;
    name;
    bank_name;
    bank_rfc;
    account_number;
    is_active;
}
exports.SaveBankAccountDto = SaveBankAccountDto;
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], SaveBankAccountDto.prototype, "fiscal_configuration_id", void 0);
__decorate([
    (0, class_transformer_1.Transform)(trimmed),
    (0, class_validator_1.Matches)(/\S/, { message: 'Escribe un nombre para la cuenta.' }),
    (0, class_validator_1.MaxLength)(80),
    __metadata("design:type", String)
], SaveBankAccountDto.prototype, "name", void 0);
__decorate([
    (0, class_transformer_1.Transform)(trimmed),
    (0, class_validator_1.Matches)(/\S/, { message: 'Escribe el banco.' }),
    (0, class_validator_1.MaxLength)(80),
    __metadata("design:type", String)
], SaveBankAccountDto.prototype, "bank_name", void 0);
__decorate([
    (0, class_transformer_1.Transform)(upper),
    (0, class_validator_1.Matches)(/^[A-ZÑ&]{3}\d{6}[A-Z\d]{3}$/, { message: 'El RFC del banco no es válido.' }),
    __metadata("design:type", String)
], SaveBankAccountDto.prototype, "bank_rfc", void 0);
__decorate([
    (0, class_transformer_1.Transform)(({ value }) => (typeof value === 'string' ? value.replace(/\s/g, '') : value)),
    (0, class_validator_1.Matches)(/^(\d{10}|\d{18})$/, { message: 'Escribe la CLABE (18 dígitos) o el número de cuenta (10 dígitos).' }),
    __metadata("design:type", String)
], SaveBankAccountDto.prototype, "account_number", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], SaveBankAccountDto.prototype, "is_active", void 0);
//# sourceMappingURL=receivables.dto.js.map