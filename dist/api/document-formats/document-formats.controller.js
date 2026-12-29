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
exports.DocumentFormatsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const document_language_enum_1 = require("../../common/enums/document-language.enum");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const require_permissions_decorator_1 = require("../rbac/decorators/require-permissions.decorator");
const permission_guard_1 = require("../rbac/guards/permission.guard");
const remission_service_1 = require("../sales-orders/services/remission.service");
const sales_order_pdf_service_1 = require("../sales-orders/services/sales-order-pdf.service");
const document_formats_service_1 = require("./document-formats.service");
const document_format_dto_1 = require("./dto/document-format.dto");
const READ = { entityType: 'FiscalConfiguration', action: 'Read' };
const UPDATE = { entityType: 'FiscalConfiguration', action: 'Update' };
let DocumentFormatsController = class DocumentFormatsController {
    formats;
    orderPdf;
    constructor(formats, orderPdf) {
        this.formats = formats;
        this.orderPdf = orderPdf;
    }
    list(req) {
        return this.formats.list(req.user.tenantId);
    }
    save(id, document, dto, req) {
        return this.formats.save(req.user.tenantId, req.user.id, id, document, dto);
    }
    async preview(id, document, dto, req) {
        const { order, buffer } = await this.formats.preview(req.user.tenantId, id, document, dto);
        const pdf = buffer ?? (await this.orderPdf.generatePdf(order, document_language_enum_1.DocumentLanguage.ES, { ...remission_service_1.REMISSION_PDF_LABELS, documentFolio: 'RE-0' }));
        return new common_1.StreamableFile(pdf, { type: 'application/pdf', disposition: 'inline; filename="muestra.pdf"' });
    }
};
exports.DocumentFormatsController = DocumentFormatsController;
__decorate([
    (0, common_1.Get)(),
    (0, require_permissions_decorator_1.RequirePermissions)(READ),
    (0, swagger_1.ApiOperation)({ summary: 'Catálogo de formatos y el que usa cada razón social' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], DocumentFormatsController.prototype, "list", null);
__decorate([
    (0, common_1.Put)(':fiscalConfigurationId/:document'),
    (0, require_permissions_decorator_1.RequirePermissions)(UPDATE),
    (0, swagger_1.ApiOperation)({ summary: 'Elegir el formato de un documento para una razón social' }),
    __param(0, (0, common_1.Param)('fiscalConfigurationId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Param)('document')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, document_format_dto_1.SaveDocumentFormatDto, Object]),
    __metadata("design:returntype", void 0)
], DocumentFormatsController.prototype, "save", null);
__decorate([
    (0, common_1.Post)(':fiscalConfigurationId/:document/preview'),
    (0, common_1.HttpCode)(200),
    (0, require_permissions_decorator_1.RequirePermissions)(READ),
    (0, swagger_1.ApiOperation)({ summary: 'PDF de muestra con las opciones enviadas, sin guardar' }),
    __param(0, (0, common_1.Param)('fiscalConfigurationId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Param)('document')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, document_format_dto_1.SaveDocumentFormatDto, Object]),
    __metadata("design:returntype", Promise)
], DocumentFormatsController.prototype, "preview", null);
exports.DocumentFormatsController = DocumentFormatsController = __decorate([
    (0, swagger_1.ApiTags)('Document Formats'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('tenant/document-formats'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permission_guard_1.PermissionGuard),
    __metadata("design:paramtypes", [document_formats_service_1.DocumentFormatsService,
        sales_order_pdf_service_1.SalesOrderPdfService])
], DocumentFormatsController);
//# sourceMappingURL=document-formats.controller.js.map