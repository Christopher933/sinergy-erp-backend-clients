"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var PaymentComplementsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentComplementsService = void 0;
exports.buildComplementsWorkbook = buildComplementsWorkbook;
const common_1 = require("@nestjs/common");
const ExcelJS = __importStar(require("exceljs"));
const jszip_1 = __importDefault(require("jszip"));
const typeorm_1 = require("typeorm");
const electronic_invoice_service_1 = require("../../electronic-invoicing/services/electronic-invoice.service");
const cfdi_catalog_labels_1 = require("../../electronic-invoicing/utils/cfdi-catalog-labels");
const cfdi_xml_parser_1 = require("../../electronic-invoicing/utils/cfdi-xml.parser");
const payment_cfdi_util_1 = require("../../electronic-invoicing/utils/payment-cfdi.util");
const payment_complements_util_1 = require("../utils/payment-complements.util");
const MAX_ROWS = 1000;
const PDF_BATCH = 10;
let PaymentComplementsService = PaymentComplementsService_1 = class PaymentComplementsService {
    dataSource;
    invoices;
    logger = new common_1.Logger(PaymentComplementsService_1.name);
    constructor(dataSource, invoices) {
        this.dataSource = dataSource;
        this.invoices = invoices;
    }
    async list(tenantId, query) {
        const { rows, hasMore } = await this.find(tenantId, query);
        return { has_more: hasMore, complements: rows.map(({ xml: _xml, ...row }) => row) };
    }
    async download(tenantId, dto) {
        const found = await this.find(tenantId, dto);
        if (found.hasMore)
            throw new common_1.BadRequestException(`Son más de ${MAX_ROWS} complementos. Acorta el periodo.`);
        const wanted = dto.ids?.length ? new Set(dto.ids) : null;
        const rows = wanted ? found.rows.filter((row) => wanted.has(row.id)) : found.rows;
        if (!rows.length)
            throw new common_1.BadRequestException('No hay complementos para descargar en este periodo.');
        const name = `complementos-${dto.date_from}-a-${dto.date_to}`;
        const report = await buildComplementsWorkbook(rows, dto.date_from, dto.date_to);
        if (dto.content === 'excel') {
            return { buffer: report, filename: `${name}.xlsx`, type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };
        }
        const zip = new jszip_1.default();
        const manyIssuers = new Set(rows.map((row) => row.issuer_rfc)).size > 1;
        const path = (row, kind) => `${(0, payment_complements_util_1.complementFolder)(row, manyIssuers, kind)}/${(0, payment_complements_util_1.complementFileName)(row)}.${kind.toLowerCase()}`;
        if (dto.content !== 'pdf') {
            for (const row of rows)
                zip.file(path(row, 'XML'), row.xml);
        }
        if (dto.content !== 'xml') {
            const missing = [];
            for (let index = 0; index < rows.length; index += PDF_BATCH) {
                await Promise.all(rows.slice(index, index + PDF_BATCH).map(async (row) => {
                    const pdf = await this.pdf(tenantId, row.id);
                    if (pdf)
                        zip.file(path(row, 'PDF'), pdf);
                    else
                        missing.push(`${row.folio} · ${row.customer} · ${row.uuid ?? ''}`);
                }));
            }
            if (missing.length)
                zip.file('PDF que faltaron.txt', `No se pudo leer el PDF de:\r\n${missing.sort().join('\r\n')}\r\n`);
        }
        if (dto.content === 'all')
            zip.file('Relación de complementos.xlsx', report);
        return {
            buffer: await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 3 } }),
            filename: `${name}${dto.content === 'all' ? '' : `-${dto.content}`}.zip`,
            type: 'application/zip',
        };
    }
    async pdf(tenantId, id) {
        try {
            return await this.invoices.readPdfBuffer(id, tenantId);
        }
        catch {
            try {
                await this.invoices.getPdfDownload(id, tenantId);
                return await this.invoices.readPdfBuffer(id, tenantId);
            }
            catch (error) {
                this.logger.warn(`Sin PDF del complemento ${id}: ${error instanceof Error ? error.message : error}`);
                return null;
            }
        }
    }
    async find(tenantId, query) {
        if (query.date_from > query.date_to)
            throw new common_1.BadRequestException('La fecha inicial es mayor que la final.');
        const stored = await this.dataSource.query(`SELECT ei.id, ei.uuid, ei.series, ei.folio, ei.rfc_emisor, ei.rfc_receptor, ei.receptor_nombre, ei.stamp_status, ei.sat_status,
              ei.xml_stamped, JSON_UNQUOTE(JSON_EXTRACT(ei.metadata, '$.finkok_environment')) AS environment
         FROM electronic_invoices ei
        WHERE ei.tenant_id = ? AND ei.tipo_comprobante = 'P'
          AND ei.stamp_status IN ('stamped', 'cancel_pending', 'cancel_error', 'cancelled') AND ei.xml_stamped IS NOT NULL
          AND COALESCE(ei.stamped_at, ei.created_at) >= DATE_SUB(?, INTERVAL 1 DAY)
          AND COALESCE(ei.stamped_at, ei.created_at) < DATE_ADD(?, INTERVAL 2 DAY)
          ${query.fiscal_configuration_id ? 'AND ei.fiscal_configuration_id = ?' : ''}
        ORDER BY COALESCE(ei.stamped_at, ei.created_at) DESC LIMIT ${MAX_ROWS + 1}`, [tenantId, query.date_from, query.date_to, ...(query.fiscal_configuration_id ? [query.fiscal_configuration_id] : [])]);
        const rows = stored
            .slice(0, MAX_ROWS)
            .map((row) => this.toRow(row))
            .filter((row) => {
            const day = row.issued_at.slice(0, 10);
            if (day < query.date_from || day > query.date_to)
                return false;
            if (query.state && (row.state === 'cancelled') !== (query.state === 'cancelled'))
                return false;
            return (0, payment_complements_util_1.matchesComplement)(row, query.search ?? '');
        })
            .sort((a, b) => b.issued_at.localeCompare(a.issued_at));
        return { rows, hasMore: stored.length > MAX_ROWS };
    }
    toRow(row) {
        const xml = (0, cfdi_xml_parser_1.normalizeCfdiXml)(row.xml_stamped);
        const cfdi = (0, cfdi_xml_parser_1.parseCfdiXmlForPdf)(xml);
        const payments = (0, payment_cfdi_util_1.readPaymentComplement)(xml);
        return {
            id: row.id,
            issued_at: cfdi.fecha,
            folio: [row.series, row.folio].filter(Boolean).join('-') || String(row.uuid ?? '').slice(0, 8),
            uuid: row.uuid,
            issuer_rfc: row.rfc_emisor,
            customer: row.receptor_nombre || cfdi.receptor.nombre || row.rfc_receptor,
            rfc: row.rfc_receptor,
            payment_date: payments.map((payment) => payment.fecha.slice(0, 10)).sort().at(-1) ?? '',
            methods: [...new Set(payments.map((payment) => payment.formaPago).filter(Boolean))],
            reference: [...new Set(payments.map((payment) => payment.operacion).filter(Boolean))].join(', '),
            ...(0, payment_complements_util_1.complementAmount)(payments),
            state: (0, payment_complements_util_1.complementState)(row.stamp_status, row.sat_status),
            demo: row.environment === 'demo',
            documents: (0, payment_complements_util_1.complementDocuments)(payments),
            xml,
        };
    }
};
exports.PaymentComplementsService = PaymentComplementsService;
exports.PaymentComplementsService = PaymentComplementsService = PaymentComplementsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        electronic_invoice_service_1.ElectronicInvoiceService])
], PaymentComplementsService);
const STATE_LABEL = { live: 'Vigente', cancelling: 'Cancelación en proceso', cancelled: 'Cancelado' };
const excelDay = (day) => (day ? new Date(`${day.slice(0, 10)}T00:00:00Z`) : null);
async function buildComplementsWorkbook(rows, from, to) {
    const workbook = new ExcelJS.Workbook();
    const summary = workbook.addWorksheet('Complementos', { views: [{ state: 'frozen', ySplit: 1 }] });
    const demo = rows.some((row) => row.demo);
    summary.columns = [
        { header: 'Emisión', width: 12, style: { numFmt: 'mmm d yy' } },
        { header: 'Complemento', width: 20 },
        { header: 'Cliente', width: 44 },
        { header: 'RFC', width: 16 },
        { header: 'Fecha de pago', width: 14, style: { numFmt: 'mmm d yy' } },
        { header: 'Forma de pago', width: 32 },
        { header: 'Referencia', width: 20 },
        { header: 'Importe', width: 14, style: { numFmt: '#,##0.00' } },
        { header: 'Moneda', width: 9 },
        { header: 'Facturas', width: 34 },
        { header: 'Estado', width: 22 },
        { header: 'UUID', width: 40 },
        { header: 'RFC emisor', width: 16 },
        ...(demo ? [{ header: 'Ambiente', width: 22 }] : []),
    ];
    const detail = workbook.addWorksheet('Facturas pagadas', { views: [{ state: 'frozen', ySplit: 1 }] });
    detail.columns = [
        { header: 'Complemento', width: 20 },
        { header: 'Cliente', width: 44 },
        { header: 'Factura', width: 22 },
        { header: 'Parcialidad', width: 11 },
        { header: 'Pagado', width: 14, style: { numFmt: '#,##0.00' } },
        { header: 'Saldo', width: 14, style: { numFmt: '#,##0.00' } },
        { header: 'Moneda', width: 9 },
        { header: 'UUID de la factura', width: 40 },
        { header: 'Estado', width: 22 },
    ];
    for (const row of rows) {
        summary.addRow([
            excelDay(row.issued_at),
            row.folio,
            row.customer,
            row.rfc,
            excelDay(row.payment_date),
            row.methods.map((method) => (0, cfdi_catalog_labels_1.labelFormaPago)(method)).join(', '),
            row.reference,
            row.amount,
            row.currency,
            row.documents.map((item) => item.folio).join(', '),
            STATE_LABEL[row.state],
            row.uuid,
            row.issuer_rfc,
            ...(demo ? [row.demo ? 'Demo, sin validez' : 'Producción'] : []),
        ]);
        for (const item of row.documents) {
            detail.addRow([row.folio, row.customer, item.folio, item.installment, item.paid, item.balance, item.currency, item.uuid, STATE_LABEL[row.state]]);
        }
    }
    for (const sheet of [summary, detail]) {
        sheet.eachRow((row, index) => {
            row.font = { name: 'Arial', size: 10, bold: index === 1 };
        });
        sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: sheet.columnCount } };
    }
    workbook.title = `Complementos de pago ${from} a ${to}`;
    return Buffer.from(await workbook.xlsx.writeBuffer());
}
//# sourceMappingURL=payment-complements.service.js.map