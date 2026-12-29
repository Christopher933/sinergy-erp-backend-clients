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
exports.CustomerScheduleService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const customer_schedule_entity_1 = require("../../../entities/accounting/customer-schedule.entity");
const customer_entity_1 = require("../../../entities/customers/customer.entity");
const unclosed_shift_alert_1 = require("../../pos-shifts/utils/unclosed-shift-alert");
const permission_service_1 = require("../../rbac/services/permission.service");
const sales_order_invoice_email_service_1 = require("../../sales-orders/services/sales-order-invoice-email.service");
const customer_debt_ledger_util_1 = require("../utils/customer-debt-ledger.util");
const customer_schedule_util_1 = require("../utils/customer-schedule.util");
const receivables_util_1 = require("../utils/receivables.util");
const receivables_export_service_1 = require("./receivables-export.service");
const receivables_service_1 = require("./receivables.service");
let CustomerScheduleService = class CustomerScheduleService {
    dataSource;
    receivables;
    exports;
    permissions;
    mail;
    constructor(dataSource, receivables, exports, permissions, mail) {
        this.dataSource = dataSource;
        this.receivables = receivables;
        this.exports = exports;
        this.permissions = permissions;
        this.mail = mail;
    }
    async list(actor, kind) {
        const rows = await this.dataSource.query(`SELECT s.party_key, s.customer_id, s.frequency, DATE_FORMAT(s.next_date, '%Y-%m-%d') AS next_date, s.note, s.last_done_at,
              c.name, c.lastname, c.company_name, c.fiscal_razon_social, c.fiscal_rfc AS rfc,
              COALESCE(NULLIF(TRIM(c.email), ''), NULLIF(TRIM(c.additional_email), '')) AS email,
              c.collection_agent_user_id AS agent_id, TRIM(CONCAT_WS(' ', a.first_name, a.last_name)) AS agent,
              TRIM(CONCAT_WS(' ', d.first_name, d.last_name)) AS last_done_by
         FROM acc_customer_schedules s JOIN customers c ON c.id = s.customer_id
         LEFT JOIN users a ON a.id = c.collection_agent_user_id LEFT JOIN users d ON d.id = s.last_done_by
        WHERE s.tenant_id = ? AND s.kind = ? AND s.next_date IS NOT NULL ORDER BY s.next_date, c.fiscal_razon_social`, [actor.tenantId, kind]);
        const debts = new Map();
        const admin = kind === 'statement' && (await this.isCollectionAdmin(actor));
        const today = (0, unclosed_shift_alert_1.getTodayDateString)();
        if (kind === 'statement' && rows.length) {
            const { documents, parties } = await this.receivables.documents(actor.tenantId, { cutDate: today });
            for (const document of documents) {
                if (document.currency !== 'MXN')
                    continue;
                const key = (0, receivables_util_1.receivableGroupKey)(parties.get(document.customer_id));
                const debt = debts.get(key) ?? { balance: 0, overdue: 0 };
                debt.balance += document.balance;
                if (document.due_date < today)
                    debt.overdue += document.balance;
                debts.set(key, debt);
            }
        }
        return rows.map(({ name, lastname, company_name, fiscal_razon_social, ...row }) => ({
            ...row,
            customer: (0, customer_debt_ledger_util_1.customerDebtDisplayName)({ name, lastname, company_name, fiscal_razon_social }),
            due: row.next_date <= today,
            ...(kind === 'statement' ? { ...(debts.get(row.party_key) ?? { balance: 0, overdue: 0 }) } : {}),
            can_edit: kind === 'invoicing' || admin || row.agent_id === actor.userId,
        }));
    }
    async get(actor, customerId, kind) {
        const { key, members } = await this.party(actor.tenantId, customerId);
        const schedule = await this.dataSource
            .getRepository(customer_schedule_entity_1.CustomerSchedule)
            .findOne({ where: { tenant_id: actor.tenantId, party_key: key, kind } });
        return {
            schedule: schedule?.next_date ? { frequency: schedule.frequency, next_date: schedule.next_date, note: schedule.note } : null,
            last_done_at: schedule?.last_done_at ?? null,
            can_edit: await this.canEdit(actor, members, kind),
        };
    }
    async save(actor, customerId, dto) {
        if (dto.next_date < (0, unclosed_shift_alert_1.getTodayDateString)())
            throw new common_1.BadRequestException('La fecha ya pasó. Elige hoy o después.');
        const { key, members } = await this.party(actor.tenantId, customerId);
        await this.assertCanEdit(actor, members, dto.kind);
        const day = dto.next_date.slice(0, 10);
        await this.dataSource.getRepository(customer_schedule_entity_1.CustomerSchedule).upsert({
            tenant_id: actor.tenantId,
            party_key: key,
            customer_id: customerId,
            kind: dto.kind,
            frequency: dto.frequency,
            month_day: Number(day.slice(8)),
            next_date: day,
            note: dto.note?.trim() || null,
            updated_by: actor.userId,
        }, ['tenant_id', 'party_key', 'kind']);
        return this.get(actor, customerId, dto.kind);
    }
    async remove(actor, customerId, kind) {
        const { key, members } = await this.party(actor.tenantId, customerId);
        await this.assertCanEdit(actor, members, kind);
        await this.dataSource.getRepository(customer_schedule_entity_1.CustomerSchedule).delete({ tenant_id: actor.tenantId, party_key: key, kind });
    }
    async done(actor, customerId, kind) {
        const { key, members } = await this.party(actor.tenantId, customerId);
        await this.assertCanEdit(actor, members, kind);
        const moved = await (0, customer_schedule_util_1.completeSchedule)(this.dataSource, {
            tenantId: actor.tenantId,
            partyKey: key,
            kind,
            userId: actor.userId,
            today: (0, unclosed_shift_alert_1.getTodayDateString)(),
            early: true,
        });
        if (!moved)
            throw new common_1.NotFoundException('Este cliente no tiene nada programado.');
    }
    async sendStatement(actor, customerId, toEmail) {
        const { key, members } = await this.party(actor.tenantId, customerId);
        await this.assertCanEdit(actor, members, 'statement');
        const file = await this.exports.statementPdf(actor.tenantId, { customer_id: customerId, scope: 'company', only_pending: true });
        await this.mail.sendViaResend(actor.tenantId, {
            toEmail: toEmail.trim(),
            cc: [],
            subject: 'Estado de cuenta',
            html: '<p>Buen día.</p><p>Le compartimos su estado de cuenta con los documentos pendientes de pago.</p><p>Si ya realizó algún pago, por favor envíenos su comprobante.</p>',
            attachments: [{ filename: file.filename, content: file.buffer.toString('base64') }],
        });
        await (0, customer_schedule_util_1.completeSchedule)(this.dataSource, {
            tenantId: actor.tenantId,
            partyKey: key,
            kind: 'statement',
            userId: actor.userId,
            today: (0, unclosed_shift_alert_1.getTodayDateString)(),
            early: true,
        });
    }
    async party(tenantId, customerId) {
        const repo = this.dataSource.getRepository(customer_entity_1.Customer);
        const customer = await repo.findOne({ where: { id: customerId, tenant_id: tenantId } });
        if (!customer)
            throw new common_1.NotFoundException('Cliente no encontrado');
        const ids = await this.receivables.relatedCustomers(tenantId, customerId, 'company');
        const members = await repo.find({ where: { tenant_id: tenantId, id: (0, typeorm_1.In)(ids) }, select: ['id', 'collection_agent_user_id'] });
        return { key: (0, receivables_util_1.receivableGroupKey)({ customer_id: customerId, company: '', rfc: customer.fiscal_rfc ?? null }), members };
    }
    isCollectionAdmin(actor) {
        return this.permissions.hasPermission(actor.userId, actor.tenantId, 'Accounting', 'ManageStatements');
    }
    async canEdit(actor, members, kind) {
        if (kind === 'invoicing')
            return this.permissions.hasPermission(actor.userId, actor.tenantId, 'electronic_invoices', 'Stamp');
        if (members.some((member) => member.collection_agent_user_id === actor.userId))
            return true;
        return this.isCollectionAdmin(actor);
    }
    async assertCanEdit(actor, members, kind) {
        if (await this.canEdit(actor, members, kind))
            return;
        throw new common_1.ForbiddenException(kind === 'invoicing'
            ? 'No tienes permiso para facturar.'
            : 'Solo su agente de cobranza o el administrador de cobranza pueden cambiar esto.');
    }
};
exports.CustomerScheduleService = CustomerScheduleService;
exports.CustomerScheduleService = CustomerScheduleService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        receivables_service_1.ReceivablesService,
        receivables_export_service_1.ReceivablesExportService,
        permission_service_1.PermissionService,
        sales_order_invoice_email_service_1.SalesOrderInvoiceEmailService])
], CustomerScheduleService);
//# sourceMappingURL=customer-schedule.service.js.map