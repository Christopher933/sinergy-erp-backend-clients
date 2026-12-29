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
exports.ExternalCartaPorteService = void 0;
exports.extractCfdiUuid = extractCfdiUuid;
exports.isPdfFile = isPdfFile;
exports.assertCartaPorteXml = assertCartaPorteXml;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const shipping_entity_1 = require("../../../entities/logistics/shipping.entity");
const s3_service_1 = require("../../../common/services/s3.service");
const MAX_BYTES = 10 * 1024 * 1024;
function extractCfdiUuid(xml) {
    const tfd = xml.match(/<(?:\w+:)?TimbreFiscalDigital\b[^>]*>/i)?.[0];
    const uuid = tfd?.match(/\bUUID\s*=\s*"([0-9a-fA-F-]{36})"/)?.[1];
    return uuid ? uuid.toUpperCase() : null;
}
function isPdfFile(file) {
    return file.buffer.subarray(0, 5).toString('latin1') === '%PDF-';
}
function assertCartaPorteXml(xml) {
    if (!/<(?:\w+:)?Comprobante\b/i.test(xml)) {
        throw new common_1.BadRequestException('El XML no es un CFDI');
    }
    if (!/<(?:\w+:)?CartaPorte\b/i.test(xml)) {
        throw new common_1.BadRequestException('El XML no trae el complemento Carta Porte');
    }
}
let ExternalCartaPorteService = class ExternalCartaPorteService {
    repo;
    s3;
    constructor(repo, s3) {
        this.repo = repo;
        this.s3 = s3;
    }
    async upload(id, tenantId, userId, files) {
        const shipping = await this.load(id, tenantId);
        if (!shipping.is_external_carrier) {
            throw new common_1.BadRequestException('Solo los viajes con unidad externa llevan carta porte del transportista');
        }
        if (shipping.status === 'Cancelado') {
            throw new common_1.BadRequestException('El viaje está cancelado');
        }
        const { pdf, xml } = files;
        if (!pdf && !xml)
            throw new common_1.BadRequestException('Sube el PDF o el XML de la carta porte');
        for (const file of [pdf, xml]) {
            if (file && file.size > MAX_BYTES)
                throw new common_1.BadRequestException('El archivo pasa de 10 MB');
        }
        if (pdf && !isPdfFile(pdf))
            throw new common_1.BadRequestException('El archivo PDF no es válido');
        const patch = {
            external_carta_porte_uploaded_at: new Date(),
            external_carta_porte_uploaded_by: userId,
        };
        if (xml) {
            const text = xml.buffer.toString('utf8');
            assertCartaPorteXml(text);
            patch.external_carta_porte_uuid = extractCfdiUuid(text);
            patch.external_carta_porte_xml = await this.put(shipping, 'xml', xml, 'application/xml');
        }
        if (pdf) {
            patch.external_carta_porte_pdf = await this.put(shipping, 'pdf', pdf, 'application/pdf');
        }
        await this.repo.update({ id, tenant_id: tenantId }, patch);
        return this.load(id, tenantId);
    }
    async downloadUrl(id, tenantId, kind) {
        const shipping = await this.load(id, tenantId);
        const key = this.keyOf(shipping, kind);
        if (!key)
            throw new common_1.NotFoundException('El viaje no tiene ese archivo de carta porte');
        return { url: await this.s3.getSignedUrl(key, 900) };
    }
    async remove(id, tenantId, kind) {
        const shipping = await this.load(id, tenantId);
        const key = this.keyOf(shipping, kind);
        if (!key)
            throw new common_1.NotFoundException('El viaje no tiene ese archivo de carta porte');
        await this.s3.deleteFile(key).catch(() => undefined);
        const patch = kind === 'pdf'
            ? { external_carta_porte_pdf: null }
            : { external_carta_porte_xml: null, external_carta_porte_uuid: null };
        const other = kind === 'pdf' ? shipping.external_carta_porte_xml : shipping.external_carta_porte_pdf;
        if (!other) {
            patch.external_carta_porte_uploaded_at = null;
            patch.external_carta_porte_uploaded_by = null;
        }
        await this.repo.update({ id, tenant_id: tenantId }, patch);
        return this.load(id, tenantId);
    }
    keyOf(shipping, kind) {
        return kind === 'pdf' ? shipping.external_carta_porte_pdf : shipping.external_carta_porte_xml;
    }
    async put(shipping, kind, file, mimeType) {
        const previous = this.keyOf(shipping, kind);
        const key = await this.s3.uploadEntityFile(shipping.tenant_id, 'shippings', shipping.id, `external-carta-porte-${kind}`, file.buffer, `${shipping.folio}.${kind}`, mimeType);
        if (previous)
            await this.s3.deleteFile(previous).catch(() => undefined);
        return key;
    }
    async load(id, tenantId) {
        const shipping = await this.repo.findOne({ where: { id, tenant_id: tenantId } });
        if (!shipping)
            throw new common_1.NotFoundException('Viaje no encontrado');
        return shipping;
    }
};
exports.ExternalCartaPorteService = ExternalCartaPorteService;
exports.ExternalCartaPorteService = ExternalCartaPorteService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(shipping_entity_1.Shipping)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        s3_service_1.S3Service])
], ExternalCartaPorteService);
//# sourceMappingURL=external-carta-porte.service.js.map