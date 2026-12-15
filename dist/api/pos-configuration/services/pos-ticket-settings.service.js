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
exports.PosTicketSettingsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const pos_ticket_settings_entity_1 = require("../../../entities/pos/pos-ticket-settings.entity");
const pos_ticket_options_util_1 = require("../../sales-orders/utils/pos-ticket-options.util");
let PosTicketSettingsService = class PosTicketSettingsService {
    repo;
    dataSource;
    constructor(repo, dataSource) {
        this.repo = repo;
        this.dataSource = dataSource;
    }
    async overview(tenantId) {
        const [rows, fiscals, branches] = await Promise.all([
            this.repo.find({ where: { tenant_id: tenantId } }),
            this.dataSource.query(`SELECT id, razon_social FROM fiscal_configurations WHERE tenant_id = ? ORDER BY razon_social`, [tenantId]),
            this.dataSource.query(`SELECT b.id, b.code, b.city, b.fiscal_configuration_id
           FROM billing_branches b
           JOIN fiscal_configurations fc ON fc.id = b.fiscal_configuration_id
          WHERE fc.tenant_id = ? AND b.status = 1
          ORDER BY b.code`, [tenantId]),
        ]);
        const saved = rows.map((r) => ({
            scope_key: r.scope_key,
            fiscal_configuration_id: r.fiscal_configuration_id,
            billing_branch_id: r.billing_branch_id,
            options: (0, pos_ticket_options_util_1.sanitizeTicketOptions)(r.options),
            updated_at: r.updated_at,
        }));
        return {
            defaults: pos_ticket_options_util_1.FULL_TICKET_OPTIONS,
            presets: { full: pos_ticket_options_util_1.FULL_TICKET_OPTIONS, short: pos_ticket_options_util_1.SHORT_TICKET_OPTIONS },
            fiscal_configurations: fiscals,
            branches: branches.map((b) => ({
                id: b.id,
                name: b.code,
                city: b.city?.trim() || null,
                fiscal_configuration_id: b.fiscal_configuration_id,
            })),
            saved,
            effective: {
                org: (0, pos_ticket_options_util_1.resolveTicketOptions)(rows, null, null),
                fiscal: Object.fromEntries(fiscals.map((f) => [f.id, (0, pos_ticket_options_util_1.resolveTicketOptions)(rows, f.id, null)])),
                branch: Object.fromEntries(branches.map((b) => [b.id, (0, pos_ticket_options_util_1.resolveTicketOptions)(rows, b.fiscal_configuration_id, b.id)])),
            },
        };
    }
    async save(tenantId, userId, scope, options) {
        const target = await this.resolveScope(tenantId, scope);
        const clean = (0, pos_ticket_options_util_1.sanitizeTicketOptions)(options);
        const existing = await this.repo.findOne({ where: { tenant_id: tenantId, scope_key: target.scope_key } });
        const row = existing ??
            this.repo.create({
                tenant_id: tenantId,
                scope_key: target.scope_key,
                fiscal_configuration_id: target.fiscal_configuration_id,
                billing_branch_id: target.billing_branch_id,
            });
        row.options = clean;
        row.updated_by = userId;
        await this.repo.save(row);
        return this.overview(tenantId);
    }
    async reset(tenantId, scope) {
        const target = await this.resolveScope(tenantId, scope);
        await this.repo.delete({ tenant_id: tenantId, scope_key: target.scope_key });
        return this.overview(tenantId);
    }
    async resolveScope(tenantId, scope) {
        const branchId = scope.billing_branch_id || null;
        const fiscalId = scope.fiscal_configuration_id || null;
        if (branchId) {
            const rows = await this.dataSource.query(`SELECT b.fiscal_configuration_id FROM billing_branches b
           JOIN fiscal_configurations fc ON fc.id = b.fiscal_configuration_id
          WHERE b.id = ? AND fc.tenant_id = ? LIMIT 1`, [branchId, tenantId]);
            if (!rows.length)
                throw new common_1.NotFoundException('Sucursal no encontrada');
            return {
                scope_key: `br:${branchId}`,
                fiscal_configuration_id: rows[0].fiscal_configuration_id,
                billing_branch_id: branchId,
            };
        }
        if (fiscalId) {
            const rows = await this.dataSource.query(`SELECT 1 FROM fiscal_configurations WHERE id = ? AND tenant_id = ? LIMIT 1`, [fiscalId, tenantId]);
            if (!rows.length)
                throw new common_1.NotFoundException('Razón social no encontrada');
            return { scope_key: `fc:${fiscalId}`, fiscal_configuration_id: fiscalId, billing_branch_id: null };
        }
        if (!tenantId)
            throw new common_1.BadRequestException('Organización no válida');
        return { scope_key: 'org', fiscal_configuration_id: null, billing_branch_id: null };
    }
};
exports.PosTicketSettingsService = PosTicketSettingsService;
exports.PosTicketSettingsService = PosTicketSettingsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(pos_ticket_settings_entity_1.PosTicketSettings)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.DataSource])
], PosTicketSettingsService);
//# sourceMappingURL=pos-ticket-settings.service.js.map