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
var BackgroundProcessLogService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.BackgroundProcessLogService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const uuid_1 = require("uuid");
const background_process_log_entity_1 = require("../../entities/background-processes/background-process-log.entity");
let BackgroundProcessLogService = BackgroundProcessLogService_1 = class BackgroundProcessLogService {
    repo;
    logger = new common_1.Logger(BackgroundProcessLogService_1.name);
    constructor(repo) {
        this.repo = repo;
    }
    async log(input) {
        try {
            await this.repo.insert({
                id: (0, uuid_1.v4)(),
                tenant_id: input.tenantId,
                process_code: input.processCode,
                event: input.event,
                trigger_source: input.trigger ?? null,
                source_label: input.sourceLabel?.slice(0, 120) ?? null,
                sales_order_id: input.salesOrderId ?? null,
                sales_order_folio: input.salesOrderFolio ?? null,
                product_id: input.productId ?? null,
                product_name: input.productName?.slice(0, 255) ?? null,
                quantity: input.quantity === null || input.quantity === undefined ? null : input.quantity.toFixed(3),
                uom: input.uom?.slice(0, 40) ?? null,
                message: input.message.slice(0, 500),
                user_id: input.userId ?? null,
            });
        }
        catch (error) {
            this.logger.warn(`No se pudo guardar la bitácora (${input.processCode}): ${error.message}`);
        }
    }
    async list(tenantId, query) {
        const page = Math.max(1, Number(query.page) || 1);
        const limit = Math.min(100, Math.max(1, Number(query.limit) || 50));
        const qb = this.repo
            .createQueryBuilder('log')
            .where('log.tenant_id = :tenantId', { tenantId })
            .orderBy('log.created_at', 'DESC')
            .addOrderBy('log.id', 'DESC')
            .skip((page - 1) * limit)
            .take(limit);
        if (query.process)
            qb.andWhere('log.process_code = :process', { process: query.process });
        if (query.event)
            qb.andWhere('log.event = :event', { event: query.event });
        const search = String(query.search ?? '').trim();
        if (search) {
            qb.andWhere(new typeorm_2.Brackets((sub) => {
                sub
                    .where('log.sales_order_folio LIKE :term', { term: `%${search}%` })
                    .orWhere('log.product_name LIKE :term', { term: `%${search}%` })
                    .orWhere('log.source_label LIKE :term', { term: `%${search}%` })
                    .orWhere('log.message LIKE :term', { term: `%${search}%` });
            }));
        }
        const [data, total] = await qb.getManyAndCount();
        return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
    }
    async lastActivity(tenantId, processCode) {
        const row = await this.repo.findOne({
            where: { tenant_id: tenantId, process_code: processCode },
            order: { created_at: 'DESC' },
            select: ['created_at'],
        });
        return row?.created_at ?? null;
    }
    async countSince(tenantId, processCode, since) {
        const rows = await this.repo
            .createQueryBuilder('log')
            .select('log.event', 'event')
            .addSelect('COUNT(*)', 'total')
            .where('log.tenant_id = :tenantId AND log.process_code = :processCode AND log.created_at >= :since', {
            tenantId,
            processCode,
            since,
        })
            .groupBy('log.event')
            .getRawMany();
        return Object.fromEntries(rows.map((row) => [row.event, Number(row.total)]));
    }
};
exports.BackgroundProcessLogService = BackgroundProcessLogService;
exports.BackgroundProcessLogService = BackgroundProcessLogService = BackgroundProcessLogService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(background_process_log_entity_1.BackgroundProcessLog)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], BackgroundProcessLogService);
//# sourceMappingURL=background-process-log.service.js.map