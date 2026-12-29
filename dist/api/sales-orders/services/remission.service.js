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
exports.RemissionService = exports.REMISSION_PDF_LABELS = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const document_language_enum_1 = require("../../../common/enums/document-language.enum");
const customer_entity_1 = require("../../../entities/customers/customer.entity");
const electronic_invoice_order_entity_1 = require("../../../entities/electronic-invoicing/electronic-invoice-order.entity");
const sales_order_entity_1 = require("../../../entities/sales-orders/sales-order.entity");
const global_invoice_util_1 = require("../../accounting/utils/global-invoice.util");
const customer_schedule_util_1 = require("../../accounting/utils/customer-schedule.util");
const unclosed_shift_alert_1 = require("../../pos-shifts/utils/unclosed-shift-alert");
const receivables_util_1 = require("../../accounting/utils/receivables.util");
const electronic_invoice_service_1 = require("../../electronic-invoicing/services/electronic-invoice.service");
const order_documents_util_1 = require("../../delivery-billing/utils/order-documents.util");
const document_formats_service_1 = require("../../document-formats/document-formats.service");
const current_delivery_util_1 = require("../utils/current-delivery.util");
const orders_invoice_util_1 = require("../utils/orders-invoice.util");
const order_document_service_1 = require("./order-document.service");
const sales_order_creation_settings_service_1 = require("./sales-order-creation-settings.service");
const sales_order_pdf_service_1 = require("./sales-order-pdf.service");
const sales_order_service_1 = require("./sales-order.service");
exports.REMISSION_PDF_LABELS = { title: 'REMISIÓN', subtitle: 'Nota de remisión' };
let RemissionService = class RemissionService {
    dataSource;
    salesOrders;
    invoices;
    orderPdf;
    settings;
    documents;
    formats;
    constructor(dataSource, salesOrders, invoices, orderPdf, settings, documents, formats) {
        this.dataSource = dataSource;
        this.salesOrders = salesOrders;
        this.invoices = invoices;
        this.orderPdf = orderPdf;
        this.settings = settings;
        this.documents = documents;
        this.formats = formats;
    }
    async pdf(tenantId, orderId) {
        await this.assertEnabled(tenantId);
        let documents = (await (0, order_documents_util_1.loadOrderDocuments)(this.dataSource, tenantId, [orderId])).get(orderId) ?? [];
        if (!documents.length && (await this.documents.numberRemissions(tenantId, [orderId]))) {
            documents = (await (0, order_documents_util_1.loadOrderDocuments)(this.dataSource, tenantId, [orderId])).get(orderId) ?? [];
        }
        return this.documentPdf(tenantId, orderId, documents.find((document) => document.kind === 'RE')?.folio ?? null);
    }
    async documentPdf(tenantId, orderId, folio, redeliveryId = null) {
        const order = await this.salesOrders.loadOrderForPdf(orderId, tenantId);
        if (!order)
            throw new common_1.NotFoundException('Orden de venta no encontrada');
        if (redeliveryId)
            await this.onlyRedelivered(order, redeliveryId);
        const notice = folio?.startsWith('N-');
        const labels = notice ? { title: 'NOTIFICACIÓN', subtitle: 'Notificación de entrega' } : exports.REMISSION_PDF_LABELS;
        const custom = notice ? null : await this.formats.remission(tenantId, order, folio ?? order.folio);
        const buffer = custom ??
            (await this.orderPdf.generatePdf(order, document_language_enum_1.DocumentLanguage.ES, folio ? { ...labels, documentFolio: folio } : labels));
        return { buffer, fileName: `${notice ? 'Notificacion' : 'Remision'}-${folio ?? order.folio}.pdf` };
    }
    async onlyRedelivered(order, redeliveryId) {
        const redelivery = (await (0, current_delivery_util_1.redeliveriesById)(this.dataSource.manager, [redeliveryId])).get(redeliveryId);
        if (!redelivery)
            return;
        order.line_items = (0, current_delivery_util_1.applyRedelivery)(order.line_items ?? [], redelivery);
        const sum = (amount) => Math.round(order.line_items.reduce((total, line) => total + amount(line), 0) * 100) / 100;
        const gross = (line) => Number(line.quantity) * Number(line.unit_price || 0);
        const net = (line) => Number(line.quantity) * Math.max(0, Number(line.unit_price || 0) - Number(line.discount_unit || 0));
        const totals = {
            subtotal: sum(gross),
            discount_total: sum((line) => gross(line) - net(line)),
            iva_total: sum((line) => (net(line) * Number(line.iva_percentage || 0)) / 100),
            ieps_total: sum((line) => (net(line) * Number(line.ieps_percentage || 0)) / 100),
        };
        Object.assign(order, totals, {
            created_at: redelivery.created_at,
            global_discount_amount: 0,
            total: Math.round((totals.subtotal - totals.discount_total + totals.iva_total + totals.ieps_total) * 100) / 100,
        });
    }
    invoice(tenantId, userId, dto) {
        return this.exclusive(tenantId, async () => {
            const customer = await this.customer(tenantId, dto.customer_id);
            const states = await this.selected(tenantId, customer, dto.order_ids);
            for (const { order, invoice, toWeigh } of states) {
                if (invoice)
                    throw new common_1.BadRequestException(`${order.folio} ya tiene factura.`);
                if (toWeigh)
                    throw new common_1.BadRequestException(`${order.folio} tiene productos por pesar. Captura los kilos antes de facturar.`);
                await (0, global_invoice_util_1.assertSalesOrderNotInGlobalInvoice)(this.dataSource.manager, tenantId, order.id);
            }
            const orders = states.map((state) => state.order);
            const [first] = orders;
            if (orders.some((order) => order.fiscal_configuration_id !== first.fiscal_configuration_id)) {
                throw new common_1.BadRequestException('Las remisiones son de distintas razones sociales. Factúralas por separado.');
            }
            if (orders.some((order) => (order.currency || 'MXN') !== 'MXN')) {
                throw new common_1.BadRequestException('Solo se facturan juntas remisiones en pesos.');
            }
            if (orders.some((order) => order.advance_invoice_id)) {
                throw new common_1.BadRequestException('Una de las órdenes tiene anticipo. Factúrala desde su detalle.');
            }
            const built = (0, orders_invoice_util_1.buildOrdersInvoice)({ orders, customer, serie: 'REM', ...dto });
            const invoice = await this.documents.stampNumbered(tenantId, userId, {
                orders,
                customer,
                xml: built.xml,
                series: 'REM',
                folio: first.folio,
                terms: dto.metodo_pago === 'PPD' ? 'credit' : 'cash',
                collectsCash: false,
            }, ({ xml, series, folio }) => this.invoices.stamp(tenantId, userId, {
                fiscal_configuration_id: first.fiscal_configuration_id,
                source_module: 'sales_orders',
                source_id: first.id,
                xml,
                rfc_receptor: built.receptor.rfc,
                receptor_nombre: built.receptor.nombre,
                subtotal: built.subtotal,
                total: built.total,
                currency: 'MXN',
                series,
                folio,
                tipo_comprobante: 'I',
                metadata: {
                    customer_id: customer.id,
                    sales_order_folio: first.folio,
                    grouped_order_ids: orders.map((order) => order.id),
                },
            }));
            await this.dataSource.getRepository(electronic_invoice_order_entity_1.ElectronicInvoiceOrder).insert(orders.map((order) => ({
                tenant_id: tenantId,
                electronic_invoice_id: invoice.id,
                sales_order_id: order.id,
                amount: String(order.total),
            })));
            await (0, customer_schedule_util_1.completeSchedule)(this.dataSource, {
                tenantId,
                partyKey: remissionGroup(customer),
                kind: 'invoicing',
                userId,
                today: (0, unclosed_shift_alert_1.getTodayDateString)(),
            });
            return {
                id: invoice.id,
                sales_order_id: first.id,
                folio: `${invoice.series}-${invoice.folio}`,
                uuid: invoice.uuid,
                total: built.total,
                orders: orders.map((order) => order.folio),
            };
        });
    }
    async selected(tenantId, customer, orderIds) {
        const states = await this.states(tenantId, orderIds);
        const group = remissionGroup(customer);
        if (states.length !== orderIds.length || states.some(({ order }) => !order.customer || remissionGroup(order.customer) !== group)) {
            throw new common_1.BadRequestException('Una de las remisiones ya no existe o es de otra razón social.');
        }
        const cancelled = states.find(({ order }) => order.general_status === 'Cancelada');
        if (cancelled)
            throw new common_1.BadRequestException(`${cancelled.order.folio} está cancelada.`);
        return states;
    }
    async states(tenantId, ids) {
        if (!ids.length)
            return [];
        const orders = await this.dataSource.getRepository(sales_order_entity_1.SalesOrder).find({
            where: { id: (0, typeorm_1.In)(ids), tenant_id: tenantId },
            relations: {
                customer: true,
                fiscal_configuration: true,
                billing_branch: true,
                warehouse: { billing_branch: true },
                line_items: { product: true, product_uom: { uom: true } },
            },
            order: { created_at: 'ASC', folio: 'ASC' },
        });
        return Promise.all(orders.map(async (order) => {
            const vigentes = await this.invoices.findVigenteBySource(tenantId, 'sales_orders', order.id);
            return {
                order,
                invoice: vigentes.find((invoice) => (invoice.tipo_comprobante || 'I') === 'I' && invoice.invoice_role !== 'advance') ?? null,
                toWeigh: (order.line_items ?? []).some((line) => !(Number(line.quantity) > 0)),
            };
        }));
    }
    async customer(tenantId, id) {
        const customer = await this.dataSource.getRepository(customer_entity_1.Customer).findOne({ where: { id, tenant_id: tenantId } });
        if (!customer)
            throw new common_1.NotFoundException('Cliente no encontrado');
        return customer;
    }
    async assertEnabled(tenantId) {
        const rules = await this.settings.getRules(tenantId);
        if (!rules.remissions)
            throw new common_1.ForbiddenException('Las remisiones no están activas en esta organización.');
    }
    async exclusive(tenantId, action) {
        await this.assertEnabled(tenantId);
        const runner = this.dataSource.createQueryRunner();
        const key = `remissions:${tenantId}`;
        try {
            const [row] = await runner.query('SELECT GET_LOCK(?, 0) AS free', [key]);
            if (Number(row?.free) !== 1) {
                throw new common_1.BadRequestException('Se está timbrando otra factura de remisiones. Espera un momento.');
            }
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
exports.RemissionService = RemissionService;
exports.RemissionService = RemissionService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        sales_order_service_1.SalesOrderService,
        electronic_invoice_service_1.ElectronicInvoiceService,
        sales_order_pdf_service_1.SalesOrderPdfService,
        sales_order_creation_settings_service_1.SalesOrderCreationSettingsService,
        order_document_service_1.OrderDocumentService,
        document_formats_service_1.DocumentFormatsService])
], RemissionService);
function remissionGroup(customer) {
    return (0, receivables_util_1.receivableGroupKey)({ customer_id: Number(customer.id), company: '', rfc: customer.fiscal_rfc ?? null });
}
//# sourceMappingURL=remission.service.js.map