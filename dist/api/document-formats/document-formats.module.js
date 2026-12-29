"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DocumentFormatsModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const s3_service_1 = require("../../common/services/s3.service");
const document_format_entity_1 = require("../../entities/document-formats/document-format.entity");
const sales_order_pdf_service_1 = require("../sales-orders/services/sales-order-pdf.service");
const rbac_module_1 = require("../rbac/rbac.module");
const document_formats_controller_1 = require("./document-formats.controller");
const document_formats_service_1 = require("./document-formats.service");
let DocumentFormatsModule = class DocumentFormatsModule {
};
exports.DocumentFormatsModule = DocumentFormatsModule;
exports.DocumentFormatsModule = DocumentFormatsModule = __decorate([
    (0, common_1.Module)({
        imports: [typeorm_1.TypeOrmModule.forFeature([document_format_entity_1.DocumentFormat]), rbac_module_1.RBACModule],
        controllers: [document_formats_controller_1.DocumentFormatsController],
        providers: [document_formats_service_1.DocumentFormatsService, sales_order_pdf_service_1.SalesOrderPdfService, s3_service_1.S3Service],
        exports: [document_formats_service_1.DocumentFormatsService],
    })
], DocumentFormatsModule);
//# sourceMappingURL=document-formats.module.js.map