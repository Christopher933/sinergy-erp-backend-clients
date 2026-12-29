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
exports.PaymentApplicationService = void 0;
exports.documentTag = documentTag;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const customer_entity_1 = require("../../../entities/customers/customer.entity");
const advance_cfdi_util_1 = require("../../electronic-invoicing/utils/advance-cfdi.util");
const unclosed_shift_alert_1 = require("../../pos-shifts/utils/unclosed-shift-alert");
const order_documents_util_1 = require("../../delivery-billing/utils/order-documents.util");
const payment_application_util_1 = require("../utils/payment-application.util");
const order_document_service_1 = require("../../sales-orders/services/order-document.service");
const receivables_service_1 = require("./receivables.service");
let PaymentApplicationService = class PaymentApplicationService {
    dataSource;
    receivables;
    orderDocuments;
    constructor(dataSource, receivables, orderDocuments) {
        this.dataSource = dataSource;
        this.receivables = receivables;
        this.orderDocuments = orderDocuments;
    }
    async companies(tenantId, query) {
        const today = (0, unclosed_shift_alert_1.getTodayDateString)();
        const { documents, parties } = await this.receivables.documents(tenantId, {
            fiscalConfigurationId: query.fiscal_configuration_id,
            cutDate: today,
            uninvoicedSince: query.kind === 'remission' ? (0, payment_application_util_1.previousMonthStart)(today) : undefined,
        });
        const listed = query.kind === 'remission' ? await this.onlyRemissions(tenantId, documents) : documents;
        return { companies: (0, payment_application_util_1.buildApplicationCompanies)(listed, parties, today, query.search, query.kind) };
    }
    async documents(tenantId, customerId, query) {
        const today = (0, unclosed_shift_alert_1.getTodayDateString)();
        const customerIds = await this.receivables.relatedCustomers(tenantId, customerId, 'company');
        const [{ documents, parties }, customer] = await Promise.all([
            this.receivables.documents(tenantId, {
                fiscalConfigurationId: query.fiscal_configuration_id,
                customerIds,
                cutDate: today,
                uninvoicedSince: query.kind === 'remission' ? (0, payment_application_util_1.previousMonthStart)(today) : undefined,
            }),
            this.dataSource.getRepository(customer_entity_1.Customer).findOneOrFail({ where: { id: customerId, tenant_id: tenantId } }),
        ]);
        const candidates = documents.filter((document) => (0, payment_application_util_1.isApplicationDocument)(document, query.kind ?? 'invoice'));
        const open = query.kind === 'remission' ? await this.onlyRemissions(tenantId, candidates) : candidates;
        const ids = open.map((document) => document.sales_order_id);
        const [toWeigh, folios] = await Promise.all([
            query.kind === 'remission' ? this.toWeigh(tenantId, ids) : new Set(),
            (0, order_documents_util_1.loadOrderDocuments)(this.dataSource, tenantId, ids),
        ]);
        return {
            customer: {
                id: customer.id,
                name: customer.fiscal_razon_social?.trim() || customer.company_name || [customer.name, customer.lastname].filter(Boolean).join(' '),
                razon_social: customer.fiscal_razon_social?.trim() || null,
                rfc: customer.fiscal_rfc?.trim().toUpperCase() || null,
                postal_code: (0, advance_cfdi_util_1.fiveDigitPostalCode)(customer.fiscal_postal_code) || null,
                regimen: customer.fiscal_regimen ?? null,
            },
            not_out: candidates.length - open.length,
            documents: open.map(({ movements: _movements, ...document }) => ({
                ...document,
                ...documentTag(document, folios.get(document.sales_order_id)),
                branch: parties.get(document.customer_id).code,
                to_weigh: toWeigh.has(document.sales_order_id),
            })),
        };
    }
    async onlyRemissions(tenantId, documents) {
        const pending = documents.filter((document) => !document.invoice);
        if (!(await this.orderDocuments.usesFolios(tenantId)))
            return pending;
        const ids = pending.map((document) => document.sales_order_id);
        await this.orderDocuments.numberRemissions(tenantId, ids);
        const folios = await (0, order_documents_util_1.loadOrderDocuments)(this.dataSource, tenantId, ids);
        return pending.filter((document) => folios.get(document.sales_order_id)?.some((view) => view.kind === 'RE'));
    }
    async toWeigh(tenantId, ids) {
        if (!ids.length)
            return new Set();
        const rows = await this.dataSource.query(`SELECT DISTINCT so.id FROM inv_s_sales_orders so
         INNER JOIN inv_s_sales_order_details d ON d.sales_order_id = so.id
        WHERE so.tenant_id = ? AND so.id IN (?) AND d.quantity <= 0`, [tenantId, ids]);
        return new Set(rows.map((row) => row.id));
    }
};
exports.PaymentApplicationService = PaymentApplicationService;
exports.PaymentApplicationService = PaymentApplicationService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        receivables_service_1.ReceivablesService,
        order_document_service_1.OrderDocumentService])
], PaymentApplicationService);
function documentTag(document, views = []) {
    const own = document.invoice_id
        ? views.find((view) => view.id && view.electronic_invoice_id === document.invoice_id)
        : views.find((view) => view.kind === 'RE');
    if (own)
        return { document_kind: own.kind, document_folio: own.folio };
    if (!document.invoice_id)
        return { document_kind: null, document_folio: null };
    return { document_kind: document.payment_method === 'PPD' && document.is_credit ? 'CR' : 'CN', document_folio: null };
}
//# sourceMappingURL=payment-application.service.js.map