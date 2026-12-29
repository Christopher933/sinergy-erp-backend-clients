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
exports.SatConnection = void 0;
const typeorm_1 = require("typeorm");
let SatConnection = class SatConnection {
    id;
    tenant_id;
    fiscal_configuration_id;
    certificate;
    private_key_encrypted;
    private_key_iv;
    password_encrypted;
    password_iv;
    status;
    expires_on;
    since;
    requested_to;
    auto_draft;
    last_sync_at;
    last_error;
    created_by;
    created_at;
    updated_at;
};
exports.SatConnection = SatConnection;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], SatConnection.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], SatConnection.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], SatConnection.prototype, "fiscal_configuration_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text' }),
    __metadata("design:type", String)
], SatConnection.prototype, "certificate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', select: false }),
    __metadata("design:type", String)
], SatConnection.prototype, "private_key_encrypted", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 32, select: false }),
    __metadata("design:type", String)
], SatConnection.prototype, "private_key_iv", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', select: false }),
    __metadata("design:type", String)
], SatConnection.prototype, "password_encrypted", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 32, select: false }),
    __metadata("design:type", String)
], SatConnection.prototype, "password_iv", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 10, default: 'active' }),
    __metadata("design:type", String)
], SatConnection.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date' }),
    __metadata("design:type", String)
], SatConnection.prototype, "expires_on", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date' }),
    __metadata("design:type", String)
], SatConnection.prototype, "since", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', nullable: true }),
    __metadata("design:type", Object)
], SatConnection.prototype, "requested_to", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'tinyint', width: 1, default: 0 }),
    __metadata("design:type", Boolean)
], SatConnection.prototype, "auto_draft", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true }),
    __metadata("design:type", Object)
], SatConnection.prototype, "last_sync_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 300, nullable: true }),
    __metadata("design:type", Object)
], SatConnection.prototype, "last_error", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], SatConnection.prototype, "created_by", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], SatConnection.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], SatConnection.prototype, "updated_at", void 0);
exports.SatConnection = SatConnection = __decorate([
    (0, typeorm_1.Entity)('sat_connections'),
    (0, typeorm_1.Index)('UQ_sat_connection_fiscal', ['fiscal_configuration_id'], { unique: true })
], SatConnection);
//# sourceMappingURL=sat-connection.entity.js.map