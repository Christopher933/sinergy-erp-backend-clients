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
exports.ReceivablesService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const bank_account_entity_1 = require("../../../entities/accounting/bank-account.entity");
const customer_entity_1 = require("../../../entities/customers/customer.entity");
const fiscal_configuration_entity_1 = require("../../../entities/billing/fiscal-configuration.entity");
const user_entity_1 = require("../../../entities/users/user.entity");
const invoiced_order_sql_util_1 = require("../../sales-orders/utils/invoiced-order-sql.util");
const unclosed_shift_alert_1 = require("../../pos-shifts/utils/unclosed-shift-alert");
const customer_debt_ledger_util_1 = require("../utils/customer-debt-ledger.util");
const pending_sale_debt_util_1 = require("../utils/pending-sale-debt.util");
const receivables_util_1 = require("../utils/receivables.util");
const LIVE_SQL = `ei.stamp_status IN ('stamped', 'cancel_pending', 'cancel_error') AND COALESCE(ei.sat_status, '') <> 'Cancelado'`;
const DEFAULT_BUCKET_DAYS = 7;
const userName = (row) => [row.first_name, row.last_name].filter(Boolean).join(' ').trim() || row.email || 'Sin nombre';
let ReceivablesService = class ReceivablesService {
    dataSource;
    constructor(dataSource) {
        this.dataSource = dataSource;
    }
    async aging(tenantId, query) {
        const cutDate = query.cut_date ?? (0, unclosed_shift_alert_1.getTodayDateString)();
        const bucketDays = query.bucket_days ?? DEFAULT_BUCKET_DAYS;
        const [loaded, agents] = await Promise.all([
            this.documents(tenantId, { fiscalConfigurationId: query.fiscal_configuration_id, cutDate }),
            this.agents(tenantId),
        ]);
        const documents = this.filterDocuments(loaded.documents, loaded.parties, query, cutDate);
        const rows = (0, receivables_util_1.buildAging)(documents, loaded.parties, cutDate, bucketDays);
        const currencies = [...new Set(rows.map((row) => row.currency))].sort();
        const listed = new Set(rows.flatMap((row) => row.customer_ids));
        return {
            settled_customers: query.search?.trim()
                ? (await this.searchCustomers(tenantId, query.search.trim())).filter((party) => !listed.has(party.customer_id)).slice(0, 10)
                : [],
            cut_date: cutDate,
            bucket_days: bucketDays,
            bucket_labels: (0, receivables_util_1.agingBucketLabels)(bucketDays),
            rows,
            totals: currencies.map((currency) => ({
                currency,
                customers: rows.filter((row) => row.currency === currency).length,
                ...(0, receivables_util_1.sumAmounts)(rows.filter((row) => row.currency === currency)),
            })),
            agents,
            documents,
            parties: loaded.parties,
        };
    }
    async statement(tenantId, query) {
        const to = query.date_to ?? (0, unclosed_shift_alert_1.getTodayDateString)();
        const from = query.date_from ?? null;
        if (from && from > to)
            throw new common_1.BadRequestException('La fecha inicial es mayor que la final.');
        const onlyPending = query.only_pending ?? false;
        const customerIds = query.customer_id
            ? await this.relatedCustomers(tenantId, query.customer_id, query.scope ?? 'company')
            : undefined;
        const { documents, parties } = await this.documents(tenantId, {
            fiscalConfigurationId: query.fiscal_configuration_id,
            customerIds,
            cutDate: to,
            settled: !onlyPending,
        });
        const sections = (0, receivables_util_1.buildStatement)(documents, parties, { from, to }, onlyPending);
        const main = query.customer_id ? parties.get(query.customer_id) ?? (await this.party(tenantId, query.customer_id)) : null;
        const currencies = [...new Set(sections.map((section) => section.currency))].sort();
        const total = (currency, key) => (0, customer_debt_ledger_util_1.roundDebtMoney)(sections.filter((row) => row.currency === currency).reduce((sum, row) => sum + row[key], 0));
        return {
            date_from: from,
            date_to: to,
            only_pending: onlyPending,
            customer: main,
            customer_ids: customerIds ?? [],
            sections,
            totals: currencies.map((currency) => ({
                currency,
                opening: total(currency, 'opening'),
                charges: total(currency, 'charges'),
                payments: total(currency, 'payments'),
                closing: total(currency, 'closing'),
                overdue: total(currency, 'overdue'),
            })),
        };
    }
    async documents(tenantId, filter) {
        const where = ['so.tenant_id = ?', `so.general_status NOT IN ('Cancelada', 'En cola')`];
        const params = [tenantId];
        const inList = (column, values) => {
            where.push(`${column} IN (${values.map(() => '?').join(', ')})`);
            params.push(...values);
        };
        if (filter.fiscalConfigurationId) {
            where.push('so.fiscal_configuration_id = ?');
            params.push(filter.fiscalConfigurationId);
        }
        if (filter.customerIds) {
            if (!filter.customerIds.length)
                return { documents: [], parties: new Map() };
            inList('so.customer_id', filter.customerIds);
        }
        if (filter.orderIds)
            inList('so.id', filter.orderIds);
        if (!filter.settled) {
            where.push(`(so.payment_status = 'Pendiente' OR EXISTS (
        SELECT 1 FROM inv_s_sales_order_payments lp WHERE lp.sales_order_id = so.id AND lp.payment_date > ?)
        ${filter.uninvoicedSince ? `OR (so.created_at >= ? AND NOT ${invoiced_order_sql_util_1.INVOICED_ORDER_SQL})` : ''})`);
            params.push(filter.cutDate, ...(filter.uninvoicedSince ? [filter.uninvoicedSince] : []));
        }
        const rows = await this.dataSource.query(`SELECT so.id, so.folio, so.total, so.payment_status, so.general_status, so.is_credit,
              so.fiscal_configuration_id, so.customer_id,
              COALESCE(NULLIF(so.currency, ''), 'MXN') AS currency,
              DATE_FORMAT(${(0, unclosed_shift_alert_1.posCalendarDateSql)('so.created_at')}, '%Y-%m-%d') AS day,
              c.name, c.lastname, c.company_name, c.fiscal_razon_social, c.fiscal_rfc, c.collection_agent_user_id,
              IF(cc.credit_enabled = 1, cc.credit_days, NULL) AS credit_days,
              (SELECT DATE_FORMAT(l.due_date, '%Y-%m-%d') FROM acc_customer_debt_ledger l
                WHERE l.tenant_id = so.tenant_id AND l.sales_order_id = so.id AND l.movement_type = 'charge'
                ORDER BY l.occurred_at DESC LIMIT 1) AS ledger_due,
              (SELECT MAX(q.advance_requested_total) FROM inv_s_quotations q
                WHERE q.tenant_id = so.tenant_id AND q.converted_to_sales_order_id = so.id) AS advance_requested
         FROM inv_s_sales_orders so
         INNER JOIN customers c ON c.id = so.customer_id
         LEFT JOIN customer_credits cc ON cc.tenant_id = so.tenant_id AND cc.customer_id = so.customer_id
          AND cc.fiscal_configuration_id = so.fiscal_configuration_id
        WHERE ${where.join(' AND ')}
        ORDER BY so.created_at ASC, so.id ASC`, params);
        const orders = rows.filter((row) => row.day <= filter.cutDate && !(0, customer_debt_ledger_util_1.isWalkInDebtCustomer)(row));
        const parties = new Map();
        for (const row of orders) {
            const id = Number(row.customer_id);
            const known = parties.get(id);
            const days = row.credit_days == null ? null : Number(row.credit_days);
            if (known)
                known.credit_days = Math.max(known.credit_days ?? 0, days ?? 0) || known.credit_days;
            else
                parties.set(id, toParty(id, row, days));
        }
        if (!orders.length)
            return { documents: [], parties };
        const ids = orders.map((order) => order.id);
        const marks = ids.map(() => '?').join(', ');
        const [payments, invoices] = await Promise.all([
            this.dataSource.query(`SELECT id, sales_order_id, amount, payment_method, reference_number, source,
                DATE_FORMAT(payment_date, '%Y-%m-%d') AS day
           FROM inv_s_sales_order_payments
          WHERE tenant_id = ? AND sales_order_id IN (${marks}) AND COALESCE(payment_method, '') <> 'credit'
          ORDER BY payment_date ASC, created_at ASC`, [tenantId, ...ids]),
            this.invoicesByOrder(tenantId, ids),
        ]);
        const paymentsByOrder = groupBy(payments, (row) => row.sales_order_id);
        const documents = orders.flatMap((order) => {
            const own = paymentsByOrder.get(order.id) ?? [];
            const orderInvoices = invoices.get(order.id) ?? [];
            const advancePaid = sum(own.filter((row) => row.source === 'advance').map((row) => row.amount));
            const abonos = own.filter((row) => row.source !== 'advance');
            const notes = orderInvoices.filter((row) => row.invoice_role === 'credit_note');
            const pending = (0, pending_sale_debt_util_1.pendingSaleDebt)({
                total: order.total,
                payment_status: order.payment_status,
                general_status: order.general_status,
                credit_notes: sum(notes.map((row) => row.total)),
                advance_requested: order.advance_requested,
                advance_paid: advancePaid,
                advance_invoiced: sum(orderInvoices.filter((row) => row.invoice_role === 'advance').map((row) => row.total)),
            }, sum(abonos.map((row) => row.amount)));
            const settledMovements = [
                ...abonos.map((row) => ({
                    id: row.id,
                    date: row.day,
                    kind: 'payment',
                    delta: -(0, customer_debt_ledger_util_1.roundDebtMoney)(Number(row.amount)),
                    method: row.payment_method,
                    reference: row.reference_number,
                })),
                ...notes.map((row) => ({
                    id: row.id,
                    date: row.day,
                    kind: 'credit_note',
                    delta: -(0, customer_debt_ledger_util_1.roundDebtMoney)(Number(row.total)),
                    method: null,
                    reference: invoiceFolio(row),
                })),
            ];
            const charge = (0, customer_debt_ledger_util_1.roundDebtMoney)(pending - sum(settledMovements.map((row) => row.delta)));
            if (charge <= 0.009)
                return [];
            const movements = [
                { id: `charge:${order.id}`, date: order.day, kind: 'charge', delta: charge, method: null, reference: null },
                ...settledMovements.filter((row) => row.date <= filter.cutDate),
            ];
            const balance = (0, customer_debt_ledger_util_1.roundDebtMoney)(sum(movements.map((row) => row.delta)));
            const income = orderInvoices.find((row) => row.tipo_comprobante === 'I' && row.invoice_role !== 'advance');
            const creditDays = order.credit_days == null ? 0 : Number(order.credit_days);
            return [
                {
                    sales_order_id: order.id,
                    fiscal_configuration_id: order.fiscal_configuration_id,
                    customer_id: Number(order.customer_id),
                    folio: order.folio,
                    invoice: income ? invoiceFolio(income) : null,
                    invoice_id: income?.id ?? null,
                    payment_method: income ? (Number(income.is_ppd) ? 'PPD' : 'PUE') : null,
                    is_credit: Number(order.is_credit) === 1 || order.credit_days != null,
                    status: order.general_status,
                    currency: order.currency === 'USD' ? 'USD' : 'MXN',
                    date: order.day,
                    due_date: order.ledger_due ?? addDays(order.day, creditDays),
                    total: (0, customer_debt_ledger_util_1.roundDebtMoney)(Number(order.total)),
                    paid: (0, customer_debt_ledger_util_1.roundDebtMoney)(charge - balance),
                    balance,
                    movements,
                },
            ];
        });
        return { documents, parties };
    }
    async payments(tenantId, query) {
        if (query.date_from > query.date_to)
            throw new common_1.BadRequestException('La fecha inicial es mayor que la final.');
        const term = query.search?.trim();
        const like = term ? `%${term.replace(/[\\%_]/g, '\\$&')}%` : null;
        const rows = await this.dataSource.query(`SELECT COALESCE(p.receivable_payment_id, p.id) AS id, MAX(rp.folio) AS folio,
              DATE_FORMAT(MAX(p.payment_date), '%Y-%m-%d') AS date, SUM(p.amount) AS amount, MAX(p.currency) AS currency,
              MAX(p.payment_method) AS method, MAX(p.reference_number) AS reference, MAX(p.source) AS source,
              MAX(so.customer_id) AS customer_id,
              MAX(COALESCE(NULLIF(c.fiscal_razon_social, ''), NULLIF(c.company_name, ''), TRIM(CONCAT_WS(' ', c.name, c.lastname)))) AS customer,
              GROUP_CONCAT(DISTINCT c.name ORDER BY c.name SEPARATOR ', ') AS codes,
              GROUP_CONCAT(so.folio ORDER BY so.created_at SEPARATOR ', ') AS folios, COUNT(*) AS documents,
              MAX(TRIM(CONCAT_WS(' ', u.first_name, u.last_name))) AS created_by, MAX(p.created_at) AS created_at,
              MAX(ba.name) AS account, MAX(rp.complement_status) AS complement_status, MAX(rp.complement_message) AS complement_message
         FROM inv_s_sales_order_payments p
         INNER JOIN inv_s_sales_orders so ON so.id = p.sales_order_id
         INNER JOIN customers c ON c.id = so.customer_id
         LEFT JOIN users u ON u.id = p.created_by
         LEFT JOIN acc_receivable_payments rp ON rp.id = p.receivable_payment_id
         LEFT JOIN acc_bank_accounts ba ON ba.id = rp.bank_account_id
        WHERE p.tenant_id = ? AND p.payment_date BETWEEN ? AND ? AND p.payment_method <> 'credit'
          ${query.fiscal_configuration_id ? 'AND so.fiscal_configuration_id = ?' : ''}
          ${like ? `AND (c.name LIKE ? OR c.fiscal_razon_social LIKE ? OR c.fiscal_rfc LIKE ? OR so.folio LIKE ? OR p.reference_number LIKE ? OR rp.folio LIKE ?)` : ''}
        GROUP BY COALESCE(p.receivable_payment_id, p.id)
        ORDER BY date DESC, created_at DESC LIMIT 501`, [
            tenantId,
            query.date_from,
            query.date_to,
            ...(query.fiscal_configuration_id ? [query.fiscal_configuration_id] : []),
            ...(like ? Array(6).fill(like) : []),
        ]);
        const complements = await this.complementsByPayment(tenantId, rows.filter((row) => row.complement_status === 'stamped').map((row) => row.id));
        return {
            has_more: rows.length > 500,
            payments: rows.slice(0, 500).map((row) => ({
                ...row,
                complement_id: complements.get(row.id) ?? null,
                amount: (0, customer_debt_ledger_util_1.roundDebtMoney)(Number(row.amount)),
                documents: Number(row.documents),
                customer_id: Number(row.customer_id),
            })),
        };
    }
    async complementsByPayment(tenantId, ids) {
        if (!ids.length)
            return new Map();
        const rows = await this.dataSource.query(`SELECT ei.id, JSON_UNQUOTE(JSON_EXTRACT(ei.metadata, '$.receivable_payment_id')) AS payment_id
         FROM electronic_invoices ei
        WHERE ei.tenant_id = ? AND ei.tipo_comprobante = 'P' AND ${LIVE_SQL}
          AND JSON_UNQUOTE(JSON_EXTRACT(ei.metadata, '$.receivable_payment_id')) IN (?)`, [tenantId, ids]);
        return new Map(rows.map((row) => [row.payment_id, row.id]));
    }
    async agents(tenantId) {
        const rows = await this.dataSource.query(`SELECT u.id, u.first_name, u.last_name, u.email,
              (SELECT COUNT(*) FROM customers c WHERE c.tenant_id = u.tenant_id AND c.collection_agent_user_id = u.id) AS customers
         FROM users u INNER JOIN user_status us ON us.id = u.status_id
        WHERE u.tenant_id = ? AND (us.code = 'active' OR EXISTS (SELECT 1 FROM customers c WHERE c.collection_agent_user_id = u.id))
        ORDER BY u.first_name, u.last_name`, [tenantId]);
        return rows.map((row) => ({ id: row.id, name: userName(row), email: row.email, customers: Number(row.customers) }));
    }
    async assignAgent(tenantId, dto) {
        const userId = dto.user_id ?? null;
        if (userId && !(await this.dataSource.getRepository(user_entity_1.User).exists({ where: { id: userId, tenant_id: tenantId } }))) {
            throw new common_1.BadRequestException('Ese usuario no es de esta organización.');
        }
        const result = await this.dataSource
            .createQueryBuilder()
            .update(customer_entity_1.Customer)
            .set({ collection_agent_user_id: userId })
            .where('tenant_id = :tenantId AND id IN (:...ids)', { tenantId, ids: dto.customer_ids })
            .execute();
        return { updated: result.affected ?? 0 };
    }
    async agentPortfolio(tenantId) {
        const rows = await this.dataSource.query(`SELECT c.id, c.name, c.lastname, c.company_name, c.fiscal_razon_social, c.fiscal_rfc, c.collection_agent_user_id,
              (SELECT MAX(cc.credit_days) FROM customer_credits cc WHERE cc.customer_id = c.id AND cc.credit_enabled = 1) AS credit_days
         FROM customers c WHERE c.tenant_id = ? ORDER BY c.fiscal_razon_social, c.name`, [tenantId]);
        return rows
            .filter((row) => !(0, customer_debt_ledger_util_1.isWalkInDebtCustomer)(row))
            .map((row) => toParty(Number(row.id), row, row.credit_days == null ? null : Number(row.credit_days)));
    }
    bankAccounts(tenantId) {
        return this.dataSource
            .getRepository(bank_account_entity_1.BankAccount)
            .find({ where: { tenant_id: tenantId }, order: { is_active: 'DESC', name: 'ASC' } });
    }
    async saveBankAccount(tenantId, dto, id) {
        const repo = this.dataSource.getRepository(bank_account_entity_1.BankAccount);
        const current = id ? await repo.findOne({ where: { id, tenant_id: tenantId } }) : null;
        if (id && !current)
            throw new common_1.NotFoundException('La cuenta no existe.');
        if (dto.account_number.length === 18 && !(0, receivables_util_1.isValidClabe)(dto.account_number)) {
            throw new common_1.BadRequestException('La CLABE no es correcta: revisa los dígitos.');
        }
        const fiscal = await this.dataSource
            .getRepository(fiscal_configuration_entity_1.FiscalConfiguration)
            .exists({ where: { id: dto.fiscal_configuration_id, tenant_id: tenantId } });
        if (!fiscal)
            throw new common_1.BadRequestException('Elige la razón social de la cuenta.');
        const same = await repo.findOne({
            where: { fiscal_configuration_id: dto.fiscal_configuration_id, account_number: dto.account_number },
        });
        if (same && same.id !== id)
            throw new common_1.BadRequestException('Esa cuenta ya está dada de alta.');
        return repo.save(repo.create({ ...current, ...dto, tenant_id: tenantId, is_active: dto.is_active ?? current?.is_active ?? true }));
    }
    filterDocuments(documents, parties, query, cutDate) {
        const term = query.search?.trim().toLowerCase();
        return documents.filter((document) => {
            const party = parties.get(document.customer_id);
            const overdue = (0, receivables_util_1.daysBetween)(document.due_date, cutDate) > 0;
            if (query.status === 'overdue' && !overdue)
                return false;
            if (query.status === 'upcoming' && overdue)
                return false;
            if (query.sale_type === 'credit' && !document.is_credit)
                return false;
            if (query.sale_type === 'cash' && document.is_credit)
                return false;
            if (query.agent && (party.agent_id ?? 'none') !== query.agent)
                return false;
            if (!term)
                return true;
            return [party.code, party.company, party.rfc, document.folio, document.invoice].some((value) => value?.toLowerCase().includes(term));
        });
    }
    async searchCustomers(tenantId, term) {
        const like = `%${term.replace(/[\\%_]/g, '\\$&')}%`;
        const rows = await this.dataSource.query(`SELECT c.id, c.name, c.lastname, c.company_name, c.fiscal_razon_social, c.fiscal_rfc, c.collection_agent_user_id
         FROM customers c
        WHERE c.tenant_id = ? AND (CONCAT_WS(' ', c.name, c.lastname) LIKE ? OR c.company_name LIKE ? OR c.fiscal_razon_social LIKE ? OR c.fiscal_rfc LIKE ?)
        ORDER BY c.name LIMIT 30`, [tenantId, like, like, like, like]);
        return rows.filter((row) => !(0, customer_debt_ledger_util_1.isWalkInDebtCustomer)(row)).map((row) => toParty(Number(row.id), row, null));
    }
    async party(tenantId, id) {
        const customer = await this.dataSource.getRepository(customer_entity_1.Customer).findOne({ where: { id, tenant_id: tenantId } });
        if (!customer)
            throw new common_1.NotFoundException('Cliente no encontrado');
        return toParty(id, customer, null);
    }
    async relatedCustomers(tenantId, id, scope) {
        const party = await this.party(tenantId, id);
        if (scope === 'branch' || !(0, receivables_util_1.receivableGroupKey)(party).startsWith('rfc:'))
            return [id];
        const rows = await this.dataSource.query('SELECT id FROM customers WHERE tenant_id = ? AND UPPER(TRIM(fiscal_rfc)) = ?', [tenantId, party.rfc.trim().toUpperCase()]);
        return rows.map((row) => Number(row.id));
    }
    async invoicesByOrder(tenantId, ids) {
        const marks = ids.map(() => '?').join(', ');
        const columns = `ei.id, ei.series, ei.folio, ei.total, COALESCE(ei.tipo_comprobante, 'I') AS tipo_comprobante, ei.invoice_role,
      LOCATE('MetodoPago="PPD"', ei.xml_stamped) > 0 AS is_ppd,
      DATE_FORMAT(${(0, unclosed_shift_alert_1.posCalendarDateSql)('ei.created_at')}, '%Y-%m-%d') AS day`;
        const [own, grouped] = await Promise.all([
            this.dataSource.query(`SELECT ei.source_id AS order_id, ${columns} FROM electronic_invoices ei
          WHERE ei.tenant_id = ? AND ei.source_module = 'sales_orders' AND ei.source_id IN (${marks}) AND ${LIVE_SQL}
          ORDER BY ei.total DESC`, [tenantId, ...ids]),
            this.dataSource.query(`SELECT eio.sales_order_id AS order_id, ${columns} FROM electronic_invoice_orders eio
          INNER JOIN electronic_invoices ei ON ei.id = eio.electronic_invoice_id
          WHERE eio.tenant_id = ? AND eio.sales_order_id IN (${marks}) AND ei.source_id <> eio.sales_order_id
            AND COALESCE(ei.tipo_comprobante, 'I') = 'I' AND ${LIVE_SQL}`, [tenantId, ...ids]),
        ]);
        return groupBy([...own, ...grouped], (row) => row.order_id);
    }
};
exports.ReceivablesService = ReceivablesService;
exports.ReceivablesService = ReceivablesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource])
], ReceivablesService);
function toParty(id, row, creditDays) {
    const code = [row.name, row.lastname].filter(Boolean).join(' ').trim();
    const company = (0, customer_debt_ledger_util_1.customerDebtDisplayName)(row);
    return {
        customer_id: id,
        code: code || company,
        company,
        rfc: row.fiscal_rfc?.trim() || null,
        agent_id: row.collection_agent_user_id ?? null,
        credit_days: creditDays,
    };
}
function invoiceFolio(row) {
    return [row.series, row.folio].filter(Boolean).join('-') || 'Sin folio';
}
function sum(values) {
    return (0, customer_debt_ledger_util_1.roundDebtMoney)(values.reduce((total, value) => total + Number(value || 0), 0));
}
function addDays(day, days) {
    return new Date(Date.parse(`${day}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}
function groupBy(rows, key) {
    const map = new Map();
    for (const row of rows)
        map.set(key(row), [...(map.get(key(row)) ?? []), row]);
    return map;
}
//# sourceMappingURL=receivables.service.js.map