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
exports.remissionLines = remissionLines;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const document_language_enum_1 = require("../../../common/enums/document-language.enum");
const customer_entity_1 = require("../../../entities/customers/customer.entity");
const electronic_invoice_order_entity_1 = require("../../../entities/electronic-invoicing/electronic-invoice-order.entity");
const sales_order_entity_1 = require("../../../entities/sales-orders/sales-order.entity");
const global_invoice_util_1 = require("../../accounting/utils/global-invoice.util");
const receivables_util_1 = require("../../accounting/utils/receivables.util");
const fiscal_tax_policy_util_1 = require("../../billing/utils/fiscal-tax-policy.util");
const electronic_invoice_service_1 = require("../../electronic-invoicing/services/electronic-invoice.service");
const advance_cfdi_util_1 = require("../../electronic-invoicing/utils/advance-cfdi.util");
const self_invoice_cfdi_xml_util_1 = require("../../self-invoice/utils/self-invoice-cfdi-xml.util");
const sales_order_creation_settings_service_1 = require("./sales-order-creation-settings.service");
const sales_order_pdf_service_1 = require("./sales-order-pdf.service");
const sales_order_service_1 = require("./sales-order.service");
exports.REMISSION_PDF_LABELS = { title: 'REMISIÓN', subtitle: 'Nota de remisión' };
const round = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
let RemissionService = class RemissionService {
    dataSource;
    salesOrders;
    invoices;
    orderPdf;
    settings;
    constructor(dataSource, salesOrders, invoices, orderPdf, settings) {
        this.dataSource = dataSource;
        this.salesOrders = salesOrders;
        this.invoices = invoices;
        this.orderPdf = orderPdf;
        this.settings = settings;
    }
    async pdf(tenantId, orderId) {
        await this.assertEnabled(tenantId);
        const order = await this.salesOrders.loadOrderForPdf(orderId, tenantId);
        if (!order)
            throw new common_1.NotFoundException('Orden de venta no encontrada');
        const buffer = await this.orderPdf.generatePdf(order, document_language_enum_1.DocumentLanguage.ES, exports.REMISSION_PDF_LABELS);
        return { buffer, fileName: `Remision-${order.folio}.pdf` };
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
            const fiscal = first.fiscal_configuration;
            const branch = first.billing_branch ?? first.warehouse?.billing_branch ?? null;
            const lugarExpedicion = (0, advance_cfdi_util_1.fiveDigitPostalCode)(branch?.postal_code);
            if (!fiscal?.rfc || !fiscal.fiscal_regime)
                throw new common_1.BadRequestException('A la razón social que factura le falta RFC o régimen.');
            if (!lugarExpedicion)
                throw new common_1.BadRequestException('La sucursal no tiene código postal.');
            const receptor = {
                rfc: customer.fiscal_rfc?.trim().toUpperCase() ?? '',
                nombre: customer.fiscal_razon_social?.trim().toUpperCase() ?? '',
                domicilioFiscal: (0, advance_cfdi_util_1.fiveDigitPostalCode)(customer.fiscal_postal_code),
                regimenFiscal: dto.regimen_fiscal || customer.fiscal_regimen || '',
                usoCfdi: dto.uso_cfdi,
            };
            const missing = [
                !receptor.rfc && 'RFC',
                !receptor.nombre && 'razón social',
                !receptor.domicilioFiscal && 'código postal fiscal',
                !receptor.regimenFiscal && 'régimen fiscal',
            ].filter(Boolean);
            if (missing.length)
                throw new common_1.BadRequestException(`Al cliente le falta: ${missing.join(', ')}.`);
            if (dto.metodo_pago === 'PUE' && (!dto.forma_pago || dto.forma_pago === '99')) {
                throw new common_1.BadRequestException('Indica con qué se paga.');
            }
            const serie = 'REM';
            const xml = (0, self_invoice_cfdi_xml_util_1.buildSelfInvoiceCfdiXml)({
                serie,
                folio: first.folio,
                fecha: (0, self_invoice_cfdi_xml_util_1.formatCfdiFecha)(new Date()),
                formaPago: dto.metodo_pago === 'PPD' ? '99' : dto.forma_pago,
                metodoPago: dto.metodo_pago,
                lugarExpedicion,
                currency: 'MXN',
                emisor: { rfc: fiscal.rfc, nombre: fiscal.razon_social.trim().toUpperCase(), regimenFiscal: fiscal.fiscal_regime },
                receptor,
                lines: orders.flatMap((order) => remissionLines(order, (0, fiscal_tax_policy_util_1.isFiscalFlagOn)(fiscal.iva_enabled, true), (0, fiscal_tax_policy_util_1.isFiscalFlagOn)(fiscal.ieps_enabled, true))),
            });
            const total = Number((0, global_invoice_util_1.readXmlAttr)(xml.replace(/SubTotal="[^"]*"/, ''), 'Total')) || 0;
            const expected = round(orders.reduce((sum, order) => sum + Number(order.total), 0));
            if (Math.abs(total - expected) > Math.max(1, orders.length * 0.1)) {
                throw new common_1.BadRequestException(`La suma de las remisiones ($${expected.toFixed(2)}) no coincide con la factura ($${total.toFixed(2)}). Revisa los productos.`);
            }
            const invoice = await this.invoices.stamp(tenantId, userId, {
                fiscal_configuration_id: fiscal.id,
                source_module: 'sales_orders',
                source_id: first.id,
                xml,
                rfc_receptor: receptor.rfc,
                receptor_nombre: receptor.nombre,
                subtotal: Number((0, global_invoice_util_1.readXmlAttr)(xml, 'SubTotal')) || 0,
                total,
                currency: 'MXN',
                series: serie,
                folio: first.folio,
                tipo_comprobante: 'I',
                metadata: {
                    customer_id: customer.id,
                    sales_order_folio: first.folio,
                    grouped_order_ids: orders.map((order) => order.id),
                },
            });
            await this.dataSource.getRepository(electronic_invoice_order_entity_1.ElectronicInvoiceOrder).insert(orders.map((order) => ({
                tenant_id: tenantId,
                electronic_invoice_id: invoice.id,
                sales_order_id: order.id,
                amount: String(order.total),
            })));
            return {
                id: invoice.id,
                sales_order_id: first.id,
                folio: `${serie}-${first.folio}`,
                uuid: invoice.uuid,
                total,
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
        sales_order_creation_settings_service_1.SalesOrderCreationSettingsService])
], RemissionService);
function remissionGroup(customer) {
    return (0, receivables_util_1.receivableGroupKey)({ customer_id: Number(customer.id), company: '', rfc: customer.fiscal_rfc ?? null });
}
function remissionLines(order, ivaOn, iepsOn) {
    const lines = (order.line_items ?? []).filter((line) => Number(line.quantity) > 0);
    const gross = lines.reduce((sum, line) => sum + Number(line.quantity) * Number(line.unit_price), 0);
    const discount = Number(order.global_discount_amount) || 0;
    return lines.map((line) => {
        const price = Number(line.unit_price) || 0;
        const share = gross > 0 ? (price / gross) * discount : 0;
        return {
            identifier: order.folio,
            description: line.custom_description?.trim() || line.product?.invoice_description?.trim() || line.product?.name || 'PRODUCTO',
            quantity: Number(line.quantity),
            unitPrice: price,
            discountUnit: (Number(line.discount_unit) || 0) + share,
            ivaPercentage: ivaOn ? Number(line.iva_percentage) || 0 : 0,
            iepsPercentage: iepsOn ? Number(line.ieps_percentage) || 0 : 0,
            satClave: line.product?.sat_clave,
            uomName: line.product_uom?.uom?.name,
        };
    });
}
//# sourceMappingURL=remission.service.js.map