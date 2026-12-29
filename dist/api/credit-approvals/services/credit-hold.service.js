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
var CreditHoldService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreditHoldService = void 0;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
const typeorm_1 = require("typeorm");
const credit_agreement_entity_1 = require("../../../entities/customers/credit-agreement.entity");
const credit_hold_entity_1 = require("../../../entities/customers/credit-hold.entity");
const customer_entity_1 = require("../../../entities/customers/customer.entity");
const sales_order_entity_1 = require("../../../entities/sales-orders/sales-order.entity");
const receivables_service_1 = require("../../accounting/services/receivables.service");
const customer_debt_ledger_util_1 = require("../../accounting/utils/customer-debt-ledger.util");
const receivables_util_1 = require("../../accounting/utils/receivables.util");
const customer_credit_service_1 = require("../../customers/services/customer-credit.service");
const order_documents_util_1 = require("../../delivery-billing/utils/order-documents.util");
const unclosed_shift_alert_1 = require("../../pos-shifts/utils/unclosed-shift-alert");
const control_desk_settings_service_1 = require("../../realtime/control-desk-settings.service");
const credit_hold_util_1 = require("../utils/credit-hold.util");
const OPEN_STATUSES = ['Creada', 'Reservada', 'En Selección', 'Lista para envío', 'Lista para entrega', 'En camión'];
const money = (value) => Math.round(value * 100) / 100;
let CreditHoldService = CreditHoldService_1 = class CreditHoldService {
    dataSource;
    receivables;
    credits;
    rules;
    logger = new common_1.Logger(CreditHoldService_1.name);
    constructor(dataSource, receivables, credits, rules) {
        this.dataSource = dataSource;
        this.receivables = receivables;
        this.credits = credits;
        this.rules = rules;
    }
    async sync(tenantId, orderId) {
        if (!(await this.rules.get(tenantId)).credit_hold)
            return;
        try {
            await this.evaluate(tenantId, orderId);
        }
        catch (error) {
            this.logger.error(`No se pudo revisar el crédito de ${orderId}: ${error.message}`);
            await this.dataSource
                .query(`INSERT IGNORE INTO sales_order_credit_holds (id, tenant_id, sales_order_id, customer_id, status, reasons, order_total)
           SELECT UUID(), tenant_id, id, customer_id, 'pending', 'unchecked', total FROM inv_s_sales_orders
            WHERE id = ? AND tenant_id = ? AND sales_order_type <> 'POS' AND customer_id IS NOT NULL`, [orderId, tenantId])
                .catch((err) => this.logger.error(`Tampoco se pudo retener ${orderId}: ${err.message}`));
        }
    }
    async evaluate(tenantId, orderId) {
        const repo = this.dataSource.getRepository(credit_hold_entity_1.CreditHold);
        const [order, hold] = await Promise.all([
            this.dataSource.getRepository(sales_order_entity_1.SalesOrder).findOne({ where: { id: orderId, tenant_id: tenantId }, relations: ['customer'] }),
            repo.findOne({ where: { sales_order_id: orderId, tenant_id: tenantId } }),
        ]);
        const release = async () => {
            if (hold && hold.status !== 'released')
                await repo.update({ id: hold.id }, { status: 'released', agreement_id: null });
        };
        if (!order?.customer ||
            order.sales_order_type === 'POS' ||
            order.payment_status === 'Pagado' ||
            !OPEN_STATUSES.includes(order.general_status) ||
            (0, customer_debt_ledger_util_1.isWalkInDebtCustomer)(order.customer)) {
            return release();
        }
        const credit = await this.credits.getSnapshotForFiscal(order.customer, order.fiscal_configuration_id);
        if ((0, order_documents_util_1.orderTerms)(order, credit.credit_enabled) !== 'credit')
            return release();
        const today = (0, unclosed_shift_alert_1.getTodayDateString)();
        const customerIds = await this.receivables.relatedCustomers(tenantId, order.customer_id, 'company');
        const { documents, parties } = await this.receivables.documents(tenantId, { customerIds, cutDate: today });
        const pesos = documents.filter((document) => document.currency === 'MXN');
        const total = (rows) => money(rows.reduce((sum, row) => sum + row.balance, 0));
        const debt = total(pesos);
        const overdue = total(pesos.filter((row) => row.sales_order_id !== orderId && (0, receivables_util_1.daysBetween)(row.due_date, today) > 0));
        const own = total(pesos.filter((row) => row.customer_id === order.customer_id && row.fiscal_configuration_id === order.fiscal_configuration_id));
        const reasons = (0, credit_hold_util_1.creditHoldReasons)({
            credit_enabled: credit.credit_enabled,
            overdue,
            used: credit.credit_currency === 'MXN' ? own : credit.credit_used,
            limit: credit.credit_amount,
        });
        if (!reasons.length)
            return release();
        const orderTotal = Number(order.total);
        if (hold && !hold.agreement_id && (0, credit_hold_util_1.decisionStands)(hold.status, Number(hold.order_total), orderTotal))
            return;
        const party = parties.get(order.customer_id);
        const agreement = party ? await this.activeAgreement(tenantId, (0, receivables_util_1.receivableGroupKey)(party), today) : null;
        const covered = (0, credit_hold_util_1.agreementCovers)(agreement, debt, today);
        const waived = !covered && credit.allow_credit_exceed && reasons.length === 1 && reasons[0] === 'limit';
        await repo.save({
            ...(hold ?? { tenant_id: tenantId, sales_order_id: orderId }),
            customer_id: order.customer_id,
            status: covered || waived ? 'approved' : 'pending',
            reasons: reasons.join(','),
            order_total: orderTotal,
            overdue,
            debt,
            credit_limit: credit.credit_enabled ? credit.credit_amount : null,
            agreement_id: covered ? agreement.id : null,
            note: covered ? agreement.note : waived ? 'Permiso para exceder el límite, del perfil del cliente.' : null,
            decided_by: covered ? agreement.created_by : null,
            decided_at: covered || waived ? new Date() : null,
        });
        if (waived)
            await this.credits.consumeExceedWaiver(tenantId, order.customer_id, order.fiscal_configuration_id);
    }
    activeAgreement(tenantId, partyKey, today) {
        return this.dataSource
            .getRepository(credit_agreement_entity_1.CreditAgreement)
            .createQueryBuilder('a')
            .where('a.tenant_id = :tenantId AND a.party_key = :partyKey AND a.cancelled_at IS NULL AND a.promised_date >= :today', {
            tenantId,
            partyKey,
            today,
        })
            .orderBy('a.created_at', 'DESC')
            .getOne();
    }
    async refresh(tenantId) {
        const pending = await this.dataSource
            .getRepository(credit_hold_entity_1.CreditHold)
            .find({ where: { tenant_id: tenantId, status: 'pending' }, select: ['sales_order_id'], order: { created_at: 'ASC' }, take: 200 });
        for (let index = 0; index < pending.length; index += 5) {
            await Promise.all(pending.slice(index, index + 5).map((row) => this.sync(tenantId, row.sales_order_id)));
        }
    }
    async sweep() {
        try {
            const rows = await this.dataSource.query(`SELECT DISTINCT tenant_id FROM sales_order_credit_holds WHERE status = 'pending'`);
            for (const { tenant_id } of rows)
                await this.refresh(tenant_id);
        }
        catch (error) {
            this.logger.warn(`Órdenes por autorizar: ${error.message}`);
        }
    }
    async count(tenantId) {
        if (!(await this.rules.get(tenantId)).credit_hold)
            return { pending: 0 };
        return { pending: await this.dataSource.getRepository(credit_hold_entity_1.CreditHold).count({ where: { tenant_id: tenantId, status: 'pending' } }) };
    }
    async list(tenantId) {
        await this.refresh(tenantId);
        const [orders, agreements] = await Promise.all([
            this.dataSource.query(`SELECT h.sales_order_id, h.customer_id, h.status, h.reasons, h.order_total, h.overdue, h.debt, h.credit_limit, h.note,
                h.agreement_id IS NOT NULL AS by_agreement, h.decided_at, h.created_at, so.folio, so.total, so.general_status,
                DATE_FORMAT(so.expected_delivery_date, '%Y-%m-%d') AS delivery_date,
                COALESCE(NULLIF(c.fiscal_razon_social, ''), NULLIF(c.company_name, ''), TRIM(CONCAT_WS(' ', c.name, c.lastname))) AS customer,
                TRIM(CONCAT_WS(' ', c.name, c.lastname)) AS branch,
                TRIM(CONCAT_WS(' ', s.first_name, s.last_name)) AS seller, TRIM(CONCAT_WS(' ', d.first_name, d.last_name)) AS decided_by
           FROM sales_order_credit_holds h
           JOIN inv_s_sales_orders so ON so.id = h.sales_order_id
           JOIN customers c ON c.id = h.customer_id
           LEFT JOIN users s ON s.id = COALESCE(so.assigned_seller_user_id, so.seller_user_id, so.created_by)
           LEFT JOIN users d ON d.id = h.decided_by
          WHERE h.tenant_id = ? AND (h.status = 'pending' OR (h.status IN ('approved', 'rejected') AND h.decided_at >= NOW() - INTERVAL 30 DAY))
          ORDER BY h.status = 'pending' DESC, IF(h.status = 'pending', so.expected_delivery_date, NULL), h.decided_at DESC LIMIT 300`, [tenantId]),
            this.dataSource.query(`SELECT a.id, a.customer_id, DATE_FORMAT(a.promised_date, '%Y-%m-%d') AS promised_date, a.max_debt, a.note, a.created_at,
                COALESCE(NULLIF(c.fiscal_razon_social, ''), NULLIF(c.company_name, ''), TRIM(CONCAT_WS(' ', c.name, c.lastname))) AS customer,
                TRIM(CONCAT_WS(' ', u.first_name, u.last_name)) AS created_by
           FROM customer_credit_agreements a
           JOIN customers c ON c.id = a.customer_id LEFT JOIN users u ON u.id = a.created_by
          WHERE a.tenant_id = ? AND a.cancelled_at IS NULL AND a.promised_date >= ? ORDER BY a.promised_date`, [tenantId, (0, unclosed_shift_alert_1.getTodayDateString)()]),
        ]);
        return {
            orders: orders.map((row) => ({
                ...row,
                reasons: (0, credit_hold_util_1.splitReasons)(row.reasons),
                by_agreement: Number(row.by_agreement) === 1,
                order_total: Number(row.total),
                overdue: Number(row.overdue),
                debt: Number(row.debt),
                credit_limit: row.credit_limit == null ? null : Number(row.credit_limit),
            })),
            agreements: agreements.map((row) => ({ ...row, max_debt: Number(row.max_debt) })),
        };
    }
    async approve(tenantId, userId, orderId, dto) {
        const note = dto.note?.trim() || null;
        if (!dto.promised_date) {
            await this.decide(tenantId, userId, orderId, 'approved', note);
            return { approved: 1 };
        }
        if (!note)
            throw new common_1.BadRequestException('Escribe en qué quedaron con el cliente.');
        if (dto.promised_date < (0, unclosed_shift_alert_1.getTodayDateString)())
            throw new common_1.BadRequestException('La fecha del acuerdo ya pasó.');
        const hold = await this.pendingHold(tenantId, orderId);
        if (Number(hold.debt) > dto.max_debt + 0.01) {
            throw new common_1.BadRequestException(`El adeudo máximo no cubre lo que ya debe con esta orden: ${Number(hold.debt).toFixed(2)}.`);
        }
        const customer = await this.dataSource.getRepository(customer_entity_1.Customer).findOneByOrFail({ id: hold.customer_id, tenant_id: tenantId });
        const partyKey = (0, receivables_util_1.receivableGroupKey)({ customer_id: customer.id, rfc: customer.fiscal_rfc?.trim() || null });
        await this.dataSource.transaction(async (manager) => {
            await manager
                .createQueryBuilder()
                .update(credit_agreement_entity_1.CreditAgreement)
                .set({ cancelled_at: new Date(), cancelled_by: userId })
                .where('tenant_id = :tenantId AND party_key = :partyKey AND cancelled_at IS NULL', { tenantId, partyKey })
                .execute();
            await manager.save(credit_agreement_entity_1.CreditAgreement, {
                tenant_id: tenantId,
                party_key: partyKey,
                customer_id: customer.id,
                promised_date: dto.promised_date.slice(0, 10),
                max_debt: dto.max_debt,
                note,
                created_by: userId,
            });
        });
        const ids = await this.receivables.relatedCustomers(tenantId, customer.id, 'company');
        const repo = this.dataSource.getRepository(credit_hold_entity_1.CreditHold);
        const waiting = await repo.find({ where: { tenant_id: tenantId, status: 'pending', customer_id: (0, typeorm_1.In)(ids) } });
        for (const row of waiting)
            await this.sync(tenantId, row.sales_order_id);
        const left = await repo.count({ where: { id: (0, typeorm_1.In)(waiting.map((row) => row.id)), status: 'pending' } });
        return { approved: waiting.length - left };
    }
    async reject(tenantId, userId, orderId, note) {
        if (!note.trim())
            throw new common_1.BadRequestException('Escribe el motivo.');
        await this.decide(tenantId, userId, orderId, 'rejected', note.trim());
    }
    async cancelAgreement(tenantId, userId, id) {
        const result = await this.dataSource
            .createQueryBuilder()
            .update(credit_agreement_entity_1.CreditAgreement)
            .set({ cancelled_at: new Date(), cancelled_by: userId })
            .where('id = :id AND tenant_id = :tenantId AND cancelled_at IS NULL', { id, tenantId })
            .execute();
        if (!result.affected)
            throw new common_1.NotFoundException('Ese acuerdo ya no está vigente.');
    }
    async decide(tenantId, userId, orderId, status, note) {
        const order = await this.dataSource
            .getRepository(sales_order_entity_1.SalesOrder)
            .findOne({ where: { id: orderId, tenant_id: tenantId }, select: ['id', 'total'] });
        const result = await this.dataSource.getRepository(credit_hold_entity_1.CreditHold).update({ tenant_id: tenantId, sales_order_id: orderId, status: (0, typeorm_1.In)(status === 'approved' ? ['pending', 'rejected'] : ['pending']) }, { status, note, decided_by: userId, decided_at: new Date(), agreement_id: null, order_total: Number(order?.total ?? 0) });
        if (!result.affected)
            throw new common_1.BadRequestException('Esa orden ya no está por autorizar. Actualiza la lista.');
    }
    async pendingHold(tenantId, orderId) {
        const hold = await this.dataSource
            .getRepository(credit_hold_entity_1.CreditHold)
            .findOne({ where: { tenant_id: tenantId, sales_order_id: orderId, status: 'pending' } });
        if (!hold)
            throw new common_1.BadRequestException('Esa orden ya no está por autorizar. Actualiza la lista.');
        return hold;
    }
};
exports.CreditHoldService = CreditHoldService;
__decorate([
    (0, schedule_1.Cron)('0 */5 * * * *'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], CreditHoldService.prototype, "sweep", null);
exports.CreditHoldService = CreditHoldService = CreditHoldService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        receivables_service_1.ReceivablesService,
        customer_credit_service_1.CustomerCreditService,
        control_desk_settings_service_1.ControlDeskSettingsService])
], CreditHoldService);
//# sourceMappingURL=credit-hold.service.js.map