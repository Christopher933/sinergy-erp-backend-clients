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
var OrderDocumentService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrderDocumentService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const uuid_1 = require("uuid");
const order_document_entity_1 = require("../../../entities/sales-orders/order-document.entity");
const order_documents_util_1 = require("../../delivery-billing/utils/order-documents.util");
const control_desk_settings_service_1 = require("../../realtime/control-desk-settings.service");
let OrderDocumentService = OrderDocumentService_1 = class OrderDocumentService {
    dataSource;
    settings;
    logger = new common_1.Logger(OrderDocumentService_1.name);
    constructor(dataSource, settings) {
        this.dataSource = dataSource;
        this.settings = settings;
    }
    async stampNumbered(tenantId, userId, input, stamp) {
        const { billing_before_departure } = await this.settings.get(tenantId);
        if (!billing_before_departure) {
            return stamp({ xml: input.xml, series: input.series ?? undefined, folio: input.folio });
        }
        const terms = input.terms ?? (0, order_documents_util_1.orderTerms)(input.orders[0], !!input.customer?.credit_enabled);
        const kind = (0, order_documents_util_1.invoiceKind)(input.xml, terms);
        return this.numbered(tenantId, kind, async (number) => {
            const folio = String(number);
            const invoice = await stamp({ xml: (0, order_documents_util_1.withSeriesAndFolio)(input.xml, kind, folio), series: kind, folio });
            return {
                result: invoice,
                rows: input.orders.map((order) => ({
                    orderId: order.id,
                    invoiceId: invoice.id,
                    collectsCash: input.collectsCash ?? order.delivery_payment === 'cash',
                })),
                userId,
            };
        });
    }
    async create(tenantId, userId, orderId, kind, collectsCash) {
        return this.numbered(tenantId, kind, async (number) => ({
            result: { folio: (0, order_documents_util_1.documentFolio)(kind, number) },
            rows: [{ orderId, invoiceId: null, collectsCash }],
            userId,
        }));
    }
    async series(tenantId) {
        const entries = await Promise.all(order_document_entity_1.ORDER_DOCUMENT_KINDS.map(async (kind) => [kind, await this.next(this.dataSource, tenantId, kind)]));
        return Object.fromEntries(entries);
    }
    async setNext(tenantId, kind, nextNumber) {
        await this.exclusive(tenantId, kind, async (query) => {
            const used = await this.lastUsed(query, tenantId, kind);
            if (nextNumber <= used) {
                throw new common_1.BadRequestException(`Ya existe ${(0, order_documents_util_1.documentFolio)(kind, used)}. El siguiente debe ser mayor.`);
            }
            await this.saveNext(query, tenantId, kind, nextNumber);
        });
    }
    numbered(tenantId, kind, action) {
        return this.exclusive(tenantId, kind, async (query) => {
            const number = await this.next(query, tenantId, kind);
            const { result, rows, userId } = await action(number);
            await this.saveNext(query, tenantId, kind, number + 1);
            try {
                for (const row of rows) {
                    await query.query(`INSERT INTO order_documents (id, tenant_id, sales_order_id, kind, number, electronic_invoice_id, collects_cash, created_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [(0, uuid_1.v4)(), tenantId, row.orderId, kind, number, row.invoiceId, row.collectsCash ? 1 : 0, userId]);
                }
            }
            catch (error) {
                this.logger.error(`${(0, order_documents_util_1.documentFolio)(kind, number)}: ${error.message}`);
                if (!rows.some((row) => row.invoiceId))
                    throw error;
            }
            return result;
        });
    }
    async next(query, tenantId, kind) {
        const [row] = await query.query(`SELECT next_number AS next FROM order_document_series WHERE tenant_id = ? AND kind = ?`, [
            tenantId,
            kind,
        ]);
        return Math.max(Number(row?.next ?? 1), (await this.lastUsed(query, tenantId, kind)) + 1);
    }
    async lastUsed(query, tenantId, kind) {
        const [row] = await query.query(`SELECT MAX(number) AS last FROM order_documents WHERE tenant_id = ? AND kind = ?`, [tenantId, kind]);
        return Number(row?.last ?? 0);
    }
    saveNext(query, tenantId, kind, next) {
        return query.query(`INSERT INTO order_document_series (tenant_id, kind, next_number) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE next_number = VALUES(next_number)`, [tenantId, kind, next]);
    }
    async exclusive(tenantId, kind, action) {
        const runner = this.dataSource.createQueryRunner();
        const key = `odoc:${tenantId}:${kind}`;
        try {
            const [row] = await runner.query('SELECT GET_LOCK(?, 30) AS free', [key]);
            if (Number(row?.free) !== 1) {
                throw new common_1.BadRequestException('Se está generando otro documento de la misma serie. Intenta de nuevo.');
            }
            try {
                return await action(runner);
            }
            finally {
                await runner.query('SELECT RELEASE_LOCK(?)', [key]);
            }
        }
        finally {
            await runner.release();
        }
    }
};
exports.OrderDocumentService = OrderDocumentService;
exports.OrderDocumentService = OrderDocumentService = OrderDocumentService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        control_desk_settings_service_1.ControlDeskSettingsService])
], OrderDocumentService);
//# sourceMappingURL=order-document.service.js.map