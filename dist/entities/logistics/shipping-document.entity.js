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
exports.ShippingDocument = exports.SHIPPING_DOCUMENT_STATUSES = void 0;
const typeorm_1 = require("typeorm");
exports.SHIPPING_DOCUMENT_STATUSES = ['pending', 'received', 'missing'];
let ShippingDocument = class ShippingDocument {
    id;
    tenant_id;
    shipping_id;
    sales_order_id;
    folio;
    kind;
    collects_cash;
    amount_due;
    status;
    amount_expected;
    amount_received;
    notes;
    checked_at;
    checked_by;
    payment_id;
    created_at;
};
exports.ShippingDocument = ShippingDocument;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], ShippingDocument.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], ShippingDocument.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], ShippingDocument.prototype, "shipping_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], ShippingDocument.prototype, "sales_order_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 40 }),
    __metadata("design:type", String)
], ShippingDocument.prototype, "folio", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 2 }),
    __metadata("design:type", String)
], ShippingDocument.prototype, "kind", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], ShippingDocument.prototype, "collects_cash", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 14, scale: 2, default: 0 }),
    __metadata("design:type", Number)
], ShippingDocument.prototype, "amount_due", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 10, default: 'pending' }),
    __metadata("design:type", String)
], ShippingDocument.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 14, scale: 2, nullable: true }),
    __metadata("design:type", Object)
], ShippingDocument.prototype, "amount_expected", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 14, scale: 2, nullable: true }),
    __metadata("design:type", Object)
], ShippingDocument.prototype, "amount_received", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 300, nullable: true }),
    __metadata("design:type", Object)
], ShippingDocument.prototype, "notes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Object)
], ShippingDocument.prototype, "checked_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], ShippingDocument.prototype, "checked_by", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], ShippingDocument.prototype, "payment_id", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], ShippingDocument.prototype, "created_at", void 0);
exports.ShippingDocument = ShippingDocument = __decorate([
    (0, typeorm_1.Entity)('shipping_documents'),
    (0, typeorm_1.Index)('uq_shipping_documents_order', ['shipping_id', 'sales_order_id'], { unique: true }),
    (0, typeorm_1.Index)('idx_shipping_documents_tenant', ['tenant_id'])
], ShippingDocument);
//# sourceMappingURL=shipping-document.entity.js.map