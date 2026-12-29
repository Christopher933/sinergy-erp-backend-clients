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
exports.DriverReturnService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const uuid_1 = require("uuid");
const shipping_document_entity_1 = require("../../../entities/logistics/shipping-document.entity");
const shipping_entity_1 = require("../../../entities/logistics/shipping.entity");
const pos_sale_payment_method_enum_1 = require("../../../entities/pos/pos-sale-payment-method.enum");
const pos_shift_abono_entity_1 = require("../../../entities/pos/pos-shift-abono.entity");
const pos_shifts_service_1 = require("../../pos-shifts/pos-shifts.service");
const unclosed_shift_alert_1 = require("../../pos-shifts/utils/unclosed-shift-alert");
const control_desk_settings_service_1 = require("../../realtime/control-desk-settings.service");
const sales_order_service_1 = require("../../sales-orders/services/sales-order.service");
const shipping_delivery_service_1 = require("../../shippings/services/shipping-delivery.service");
const unit_returns_service_1 = require("../../unit-returns/unit-returns.service");
const delivery_gate_util_1 = require("../utils/delivery-gate.util");
const driver_return_util_1 = require("../utils/driver-return.util");
const driver_sheets_pdf_util_1 = require("../utils/driver-sheets-pdf.util");
const order_documents_util_1 = require("../utils/order-documents.util");
const SHIPPING_SQL = `
  SELECT sh.id, sh.folio, DATE_FORMAT(sh.shipping_date, '%Y-%m-%d') AS date, sh.status, COALESCE(sh.cash_started_at, sh.return_started_at) AS started_at, sh.cash_closed_at,
         sh.cash_expected, sh.cash_received, sh.cash_notes, sh.returned_at, t.name AS truck_name, t.placa AS truck_placa,
         b.code AS branch_name,
         COALESCE(NULLIF(TRIM(CONCAT_WS(' ', u.first_name, u.last_name)), ''), u.email, sh.external_carrier_name) AS driver_name,
         NULLIF(TRIM(CONCAT_WS(' ', cu.first_name, cu.last_name)), '') AS cashier_name,
         (SELECT ps.name FROM planner_shipments ps WHERE ps.shipping_id = sh.id LIMIT 1) AS planner_name
    FROM shippings sh
    LEFT JOIN trucks t ON t.id = sh.truck_id
    LEFT JOIN users u ON u.id = sh.driver_id
    LEFT JOIN users cu ON cu.id = sh.cash_closed_by
    LEFT JOIN billing_branches b ON b.id = sh.origin_billing_branch_id
   WHERE sh.tenant_id = ? AND EXISTS (SELECT 1 FROM shipping_stops s WHERE s.shipping_id = sh.id)`;
let DriverReturnService = class DriverReturnService {
    dataSource;
    rules;
    salesOrders;
    shifts;
    unitReturns;
    delivery;
    constructor(dataSource, rules, salesOrders, shifts, unitReturns, delivery) {
        this.dataSource = dataSource;
        this.rules = rules;
        this.salesOrders = salesOrders;
        this.shifts = shifts;
        this.unitReturns = unitReturns;
        this.delivery = delivery;
    }
    async list(tenantId, query) {
        await this.assertEnabled(tenantId);
        const params = [tenantId];
        let where = '';
        const add = (sql, ...values) => {
            where += ` AND ${sql}`;
            params.push(...values);
        };
        const status = query.status ?? 'pending';
        if (status === 'pending')
            add(`sh.status = 'En Ruta'`);
        else if (status === 'closed')
            add(`(sh.status <> 'En Ruta' AND sh.cash_closed_at IS NOT NULL)`);
        else
            add(`(sh.status = 'En Ruta' OR sh.cash_closed_at IS NOT NULL)`);
        if (query.billing_branch_id)
            add('sh.origin_billing_branch_id = ?', query.billing_branch_id);
        if (query.date_from)
            add('sh.shipping_date >= ?', query.date_from.slice(0, 10));
        if (query.date_to)
            add('sh.shipping_date <= ?', query.date_to.slice(0, 10));
        return this.load(tenantId, `${where} ORDER BY sh.shipping_date DESC, sh.created_at DESC LIMIT 200`, params);
    }
    async findOne(tenantId, id) {
        await this.assertEnabled(tenantId);
        const shipping = await this.shipping(tenantId, id);
        if (shipping.status === 'En Ruta' && !shipping.cash_closed_at) {
            await (0, delivery_gate_util_1.syncShippingDocuments)(this.dataSource, tenantId, id);
        }
        return this.view(tenantId, id);
    }
    async start(tenantId, userId, id) {
        await this.openShipping(tenantId, id);
        await this.dataSource.query(`UPDATE shippings
          SET cash_started_at = COALESCE(cash_started_at, NOW()),
              return_started_by = IF(return_started_at IS NULL, ?, return_started_by),
              return_started_at = COALESCE(return_started_at, NOW())
        WHERE id = ? AND tenant_id = ?`, [userId, id, tenantId]);
        await this.delivery.emitChange(tenantId, id, { return_started: true, source: 'cash' });
        return this.findOne(tenantId, id);
    }
    async check(tenantId, userId, id, documentId, dto) {
        await this.openShipping(tenantId, id);
        const repo = this.dataSource.getRepository(shipping_document_entity_1.ShippingDocument);
        const document = await repo.findOne({ where: { id: documentId, shipping_id: id, tenant_id: tenantId } });
        if (!document)
            throw new common_1.NotFoundException('Documento no encontrado');
        if (document.payment_id)
            throw new common_1.BadRequestException(`El efectivo de ${document.folio} ya quedó registrado.`);
        const received = dto.status === 'received';
        if (received && document.collects_cash && dto.amount_received == null) {
            throw new common_1.BadRequestException(`Indica cuánto efectivo entregó el chofer por ${document.folio}.`);
        }
        await repo.update({ id: document.id }, {
            status: dto.status,
            amount_received: received && document.collects_cash ? dto.amount_received : null,
            notes: dto.notes?.trim() || null,
            checked_at: dto.status === 'pending' ? null : new Date(),
            checked_by: dto.status === 'pending' ? null : userId,
        });
        await this.dataSource.query(`UPDATE shippings SET cash_started_at = COALESCE(cash_started_at, NOW()) WHERE id = ? AND tenant_id = ?`, [id, tenantId]);
        return this.view(tenantId, id);
    }
    async close(tenantId, userId, id, notes) {
        return this.exclusive(id, async () => {
            const shipping = await this.openShipping(tenantId, id);
            const view = await this.findOne(tenantId, id);
            if (view.blockers.length)
                throw new common_1.BadRequestException(view.blockers[0]);
            await this.registerCash(tenantId, userId, shipping, view);
            await this.dataSource.getRepository(shipping_entity_1.Shipping).update({ id, tenant_id: tenantId }, {
                cash_started_at: shipping.cash_started_at ?? new Date(),
                cash_closed_at: new Date(),
                cash_closed_by: userId,
                cash_expected: view.cash_expected,
                cash_received: view.cash_received,
                cash_notes: notes?.trim() || null,
            });
            let warnings = [];
            if (view.goods_reviewed) {
                try {
                    ({ warnings } = await this.unitReturns.close(id, tenantId, userId, { notes: undefined }));
                }
                catch (error) {
                    warnings = [`Caja quedó cerrada, pero el envío no se terminó: ${error.message}`];
                }
            }
            else {
                await this.delivery.emitChange(tenantId, id, { source: 'cash' });
            }
            return { ...(await this.view(tenantId, id)), warnings };
        });
    }
    async receiptPdf(tenantId, id) {
        const view = await this.findOne(tenantId, id);
        return { buffer: await (0, driver_sheets_pdf_util_1.renderSheet)((0, driver_sheets_pdf_util_1.buildReturnReceipt)(view)), fileName: `Retorno-${view.folio ?? 'envio'}.pdf` };
    }
    async reportPdf(tenantId, query) {
        const views = await this.list(tenantId, query);
        if (!views.length)
            throw new common_1.BadRequestException('No hay choferes con esos filtros.');
        return { buffer: await (0, driver_sheets_pdf_util_1.renderSheet)((0, driver_sheets_pdf_util_1.buildDriversReport)(views, query)), fileName: 'Reporte-de-choferes.pdf' };
    }
    async registerCash(tenantId, userId, shipping, view) {
        const rows = view.documents.filter((document) => document.collects_cash && !document.payment_id && (document.amount_received ?? 0) > 0);
        const documents = this.dataSource.getRepository(shipping_document_entity_1.ShippingDocument);
        if (rows.length) {
            const branchId = shipping.origin_billing_branch_id;
            const { shift } = branchId ? await this.shifts.resolveBranchCajaShift(tenantId, branchId) : { shift: null };
            if (!shift)
                throw new common_1.BadRequestException('No hay corte abierto en la sucursal. Ábrelo en Caja para recibir el efectivo.');
            const abonos = this.dataSource.getRepository(pos_shift_abono_entity_1.PosShiftAbono);
            for (const row of rows) {
                const amount = row.amount_received;
                const { payment } = await this.salesOrders.createPayment(row.sales_order_id, {
                    amount,
                    payment_date: (0, unclosed_shift_alert_1.getTodayDateString)(),
                    payment_method: pos_sale_payment_method_enum_1.PosSalePaymentMethod.CASH,
                    currency: 'MXN',
                    notes: `Cobró ${view.driver_name ?? 'el chofer'} · ${view.folio ?? 'envío'} · ${row.folio}`,
                }, tenantId, userId, 'pos_cobranza');
                await documents.update({ id: row.id }, { payment_id: payment.id });
                await abonos.save(abonos.create({
                    id: (0, uuid_1.v4)(),
                    tenant_id: tenantId,
                    sales_order_id: row.sales_order_id,
                    pos_daily_shift_id: shift.id,
                    sales_order_payment_id: payment.id,
                    payment_method: pos_sale_payment_method_enum_1.PosSalePaymentMethod.CASH,
                    amount_mxn: amount,
                    amount_cash_mxn: amount,
                    created_by: userId,
                }));
            }
        }
        for (const row of view.documents)
            await documents.update({ id: row.id }, { amount_expected: row.expected });
    }
    async view(tenantId, id) {
        const [view] = await this.load(tenantId, ' AND sh.id = ?', [tenantId, id]);
        if (!view)
            throw new common_1.NotFoundException('Envío no encontrado');
        return view;
    }
    async load(tenantId, where, params) {
        const shippings = await this.dataSource.query(`${SHIPPING_SQL}${where}`, params);
        if (!shippings.length)
            return [];
        const marks = shippings.map(() => '?').join(', ');
        const ids = shippings.map((row) => row.id);
        const rows = await this.dataSource.query(`SELECT st.shipping_id, st.sales_order_id, st.stop_sequence, st.delivery_status, st.approved_status, so.folio AS order_folio, so.total,
              c.company_name, c.name AS customer_first, c.lastname AS customer_last, r.name AS route_name,
              sd.id, sd.folio, sd.kind, sd.collects_cash, sd.amount_due, sd.amount_expected, sd.amount_received, sd.status, sd.notes, sd.payment_id,
              (SELECT COALESCE(SUM(${LINE_AMOUNT('l.returned_good_quantity + l.returned_damaged_quantity')}), 0)
                 FROM shipping_stop_lines l JOIN inv_s_sales_order_details d ON d.id = l.sales_order_detail_id
                WHERE l.shipping_stop_id = st.id AND l.pending_action = 'drop') AS dropped,
              (SELECT COALESCE(SUM(${LINE_AMOUNT('d.quantity')}), 0) FROM inv_s_sales_order_details d WHERE d.sales_order_id = so.id) AS gross
         FROM shipping_stops st
         JOIN inv_s_sales_orders so ON so.id = st.sales_order_id
         LEFT JOIN customers c ON c.id = so.customer_id
         LEFT JOIN logistics_routes r ON r.id = c.default_route_id
         LEFT JOIN shipping_documents sd ON sd.shipping_id = st.shipping_id AND sd.sales_order_id = st.sales_order_id
        WHERE st.tenant_id = ? AND st.shipping_id IN (${marks})
        ORDER BY st.stop_sequence`, [tenantId, ...ids]);
        const balances = await (0, order_documents_util_1.loadOrderBalances)(this.dataSource, tenantId, [...new Set(rows.map((row) => row.sales_order_id))]);
        return shippings.map((shipping) => {
            const own = rows.filter((row) => row.shipping_id === shipping.id);
            const closed = !!shipping.cash_closed_at;
            return (0, driver_return_util_1.summarizeReturn)({
                id: shipping.id,
                folio: shipping.folio,
                date: shipping.date,
                status: shipping.status,
                driver_name: shipping.driver_name,
                unit: [shipping.truck_name, shipping.truck_placa].filter(Boolean).join(' · ') || null,
                branch_name: shipping.branch_name,
                route: shipping.planner_name || [...new Set(own.map((row) => row.route_name).filter(Boolean))].join(', ') || null,
                started_at: iso(shipping.started_at),
                closed_at: iso(shipping.cash_closed_at),
                cashier_name: shipping.cashier_name,
                notes: shipping.cash_notes,
                returned_at: iso(shipping.returned_at),
                goods_done: own.filter((row) => !!row.approved_status).length,
                goods_reviewed: own.every((row) => !!row.approved_status),
                documents: own.map((row) => {
                    const balance = balances.get(row.sales_order_id) ?? 0;
                    const collects = Number(row.collects_cash) === 1;
                    const outcome = row.approved_status ?? row.delivery_status ?? null;
                    const dropped = Number(row.gross) > 0 ? (Number(row.dropped) / Number(row.gross)) * Number(row.total) : 0;
                    return {
                        id: row.id ?? null,
                        sales_order_id: row.sales_order_id,
                        order_folio: row.order_folio,
                        customer_name: row.company_name?.trim() || [row.customer_first, row.customer_last].filter(Boolean).join(' ').trim() || 'Cliente',
                        folio: row.folio ?? null,
                        kind: row.kind ?? null,
                        collects_cash: collects,
                        amount_due: Number(row.amount_due) || 0,
                        expected: closed || row.payment_id
                            ? Number(row.amount_expected ?? row.amount_received ?? 0)
                            : (0, driver_return_util_1.expectedCash)({ collects, outcome, balance, dropped }),
                        balance,
                        amount_received: row.amount_received == null ? null : Number(row.amount_received),
                        outcome,
                        status: row.status ?? 'pending',
                        notes: row.notes ?? null,
                        payment_id: row.payment_id ?? null,
                    };
                }),
            });
        });
    }
    async shipping(tenantId, id) {
        const shipping = await this.dataSource.getRepository(shipping_entity_1.Shipping).findOne({ where: { id, tenant_id: tenantId } });
        if (!shipping)
            throw new common_1.NotFoundException('Envío no encontrado');
        return shipping;
    }
    async openShipping(tenantId, id) {
        await this.assertEnabled(tenantId);
        const shipping = await this.shipping(tenantId, id);
        if (shipping.cash_closed_at)
            throw new common_1.BadRequestException('Caja ya cerró este retorno.');
        if (shipping.status !== 'En Ruta')
            throw new common_1.BadRequestException('El viaje no está en ruta.');
        return shipping;
    }
    async assertEnabled(tenantId) {
        const { cash_return } = await this.rules.get(tenantId);
        if (!cash_return)
            throw new common_1.ForbiddenException('La recepción de choferes en Caja no está activa en esta organización.');
    }
    async exclusive(id, action) {
        const runner = this.dataSource.createQueryRunner();
        const key = `driver-return:${id}`;
        try {
            const [row] = await runner.query('SELECT GET_LOCK(?, 0) AS free', [key]);
            if (Number(row?.free) !== 1)
                throw new common_1.BadRequestException('Este retorno se está cerrando. Espera un momento.');
            try {
                return await action();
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
exports.DriverReturnService = DriverReturnService;
exports.DriverReturnService = DriverReturnService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        control_desk_settings_service_1.ControlDeskSettingsService,
        sales_order_service_1.SalesOrderService,
        pos_shifts_service_1.PosShiftsService,
        unit_returns_service_1.UnitReturnsService,
        shipping_delivery_service_1.ShippingDeliveryService])
], DriverReturnService);
function LINE_AMOUNT(quantity) {
    return `(${quantity}) * GREATEST(0, d.unit_price - COALESCE(d.discount_unit, 0)) * (1 + (COALESCE(d.iva_percentage, 0) + COALESCE(d.ieps_percentage, 0)) / 100)`;
}
function iso(value) {
    return value ? new Date(value).toISOString() : null;
}
//# sourceMappingURL=driver-return.service.js.map