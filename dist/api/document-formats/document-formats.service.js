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
var DocumentFormatsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.DocumentFormatsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const s3_service_1 = require("../../common/services/s3.service");
const billing_branch_entity_1 = require("../../entities/billing/billing-branch.entity");
const fiscal_configuration_entity_1 = require("../../entities/billing/fiscal-configuration.entity");
const document_format_entity_1 = require("../../entities/document-formats/document-format.entity");
const driver_sheets_pdf_util_1 = require("../delivery-billing/utils/driver-sheets-pdf.util");
const document_format_catalog_1 = require("./document-format.catalog");
const remission_promissory_format_1 = require("./formats/remission-promissory.format");
const sample_order_1 = require("./formats/sample-order");
const REMISSION_BUILDERS = {
    promissory: remission_promissory_format_1.buildRemissionPromissory,
};
let DocumentFormatsService = DocumentFormatsService_1 = class DocumentFormatsService {
    dataSource;
    s3;
    logger = new common_1.Logger(DocumentFormatsService_1.name);
    constructor(dataSource, s3) {
        this.dataSource = dataSource;
        this.s3 = s3;
    }
    async list(tenantId) {
        const [issuers, rows] = await Promise.all([
            this.dataSource.getRepository(fiscal_configuration_entity_1.FiscalConfiguration).find({
                where: { tenant_id: tenantId },
                select: ['id', 'razon_social', 'rfc', 'logo', 'brand_color_start'],
                order: { razon_social: 'ASC' },
            }),
            this.dataSource.query(`SELECT f.fiscal_configuration_id, f.document, f.format, f.options, f.updated_at,
                TRIM(CONCAT_WS(' ', u.first_name, u.last_name)) AS updated_by
           FROM document_formats f LEFT JOIN users u ON u.id = f.updated_by
          WHERE f.tenant_id = ?`, [tenantId]),
        ]);
        return {
            documents: document_format_catalog_1.DOCUMENT_CATALOG,
            issuers: issuers.map((issuer) => ({
                id: issuer.id,
                name: issuer.razon_social,
                rfc: issuer.rfc,
                has_logo: !!issuer.logo,
                formats: Object.fromEntries(document_format_catalog_1.DOCUMENT_CATALOG.map((document) => {
                    const row = rows.find((item) => item.fiscal_configuration_id === issuer.id && item.document === document.key);
                    return [
                        document.key,
                        { ...this.normalize(document.key, row), updated_at: row?.updated_at ?? null, updated_by: row?.updated_by || null },
                    ];
                })),
            })),
        };
    }
    async resolve(tenantId, fiscalConfigurationId, document) {
        try {
            const row = await this.dataSource.getRepository(document_format_entity_1.DocumentFormat).findOne({
                where: { tenant_id: tenantId, fiscal_configuration_id: fiscalConfigurationId, document },
            });
            return this.normalize(document, row);
        }
        catch (error) {
            this.logger.warn(`Formato de ${document}: ${error.message}`);
            return { format: document_format_catalog_1.STANDARD_FORMAT, options: {} };
        }
    }
    async save(tenantId, userId, fiscalConfigurationId, document, dto) {
        await this.issuer(tenantId, fiscalConfigurationId);
        const next = this.requested(document, dto);
        await this.dataSource.getRepository(document_format_entity_1.DocumentFormat).upsert({
            tenant_id: tenantId,
            fiscal_configuration_id: fiscalConfigurationId,
            document,
            format: next.format,
            options: next.options,
            updated_by: userId,
        }, ['tenant_id', 'fiscal_configuration_id', 'document']);
        return this.list(tenantId);
    }
    async preview(tenantId, fiscalConfigurationId, document, dto) {
        const issuer = await this.issuer(tenantId, fiscalConfigurationId);
        const next = this.requested(document, dto);
        const branch = await this.dataSource
            .getRepository(billing_branch_entity_1.BillingBranch)
            .findOne({ where: { fiscal_configuration_id: issuer.id }, order: { created_at: 'ASC' } });
        const order = (0, sample_order_1.sampleOrder)(issuer, branch);
        return { order, buffer: await this.remission(tenantId, order, 'RE-0', next) };
    }
    async remission(tenantId, order, folio, chosen) {
        const { format, options } = chosen ?? (await this.resolve(tenantId, order.fiscal_configuration_id, 'remission'));
        const build = REMISSION_BUILDERS[format];
        if (!build)
            return null;
        const [logo, creditDays] = await Promise.all([
            this.logo(order.fiscal_configuration?.logo),
            order.customer_id ? this.creditDays(tenantId, order) : 0,
        ]);
        return (0, driver_sheets_pdf_util_1.renderSheet)(build({ order, folio, logo, creditDays, options }));
    }
    normalize(document, row) {
        const definition = (row?.format && (0, document_format_catalog_1.findFormat)(document, row.format)) || (0, document_format_catalog_1.findFormat)(document, document_format_catalog_1.STANDARD_FORMAT);
        const raw = typeof row?.options === 'string' ? JSON.parse(row.options) : row?.options;
        return { format: definition.key, options: (0, document_format_catalog_1.normalizeOptions)(definition, raw) };
    }
    requested(document, dto) {
        if (!(0, document_format_catalog_1.findDocument)(document))
            throw new common_1.NotFoundException('Documento no encontrado');
        const definition = (0, document_format_catalog_1.findFormat)(document, dto.format);
        if (!definition)
            throw new common_1.BadRequestException('Ese formato no existe.');
        return { format: definition.key, options: (0, document_format_catalog_1.normalizeOptions)(definition, dto.options) };
    }
    async issuer(tenantId, id) {
        const issuer = await this.dataSource.getRepository(fiscal_configuration_entity_1.FiscalConfiguration).findOne({ where: { id, tenant_id: tenantId } });
        if (!issuer)
            throw new common_1.NotFoundException('Razón social no encontrada');
        return issuer;
    }
    async creditDays(tenantId, order) {
        if (order.delivery_payment && order.delivery_payment !== 'credit')
            return 0;
        const [row] = await this.dataSource.query(`SELECT credit_days FROM customer_credits
        WHERE tenant_id = ? AND customer_id = ? AND fiscal_configuration_id = ? AND credit_enabled = 1 LIMIT 1`, [tenantId, order.customer_id, order.fiscal_configuration_id]);
        return Number(row?.credit_days) || 0;
    }
    async logo(key) {
        if (!key)
            return null;
        try {
            const { buffer } = await this.s3.getFile(key);
            const type = buffer[0] === 0x89 && buffer[1] === 0x50 ? 'image/png' : buffer[0] === 0xff && buffer[1] === 0xd8 ? 'image/jpeg' : null;
            return type && `data:${type};base64,${buffer.toString('base64')}`;
        }
        catch (error) {
            this.logger.warn(`Logo del documento: ${error.message}`);
            return null;
        }
    }
};
exports.DocumentFormatsService = DocumentFormatsService;
exports.DocumentFormatsService = DocumentFormatsService = DocumentFormatsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        s3_service_1.S3Service])
], DocumentFormatsService);
//# sourceMappingURL=document-formats.service.js.map