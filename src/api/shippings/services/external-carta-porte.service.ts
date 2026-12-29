import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Shipping } from '../../../entities/logistics/shipping.entity';
import { S3Service } from '../../../common/services/s3.service';

export type ExternalCartaPorteKind = 'pdf' | 'xml';

export interface ExternalCartaPorteFiles {
  pdf?: Express.Multer.File;
  xml?: Express.Multer.File;
}

const MAX_BYTES = 10 * 1024 * 1024;

/** Folio fiscal (UUID) del TimbreFiscalDigital de un CFDI. */
export function extractCfdiUuid(xml: string): string | null {
  const tfd = xml.match(/<(?:\w+:)?TimbreFiscalDigital\b[^>]*>/i)?.[0];
  const uuid = tfd?.match(/\bUUID\s*=\s*"([0-9a-fA-F-]{36})"/)?.[1];
  return uuid ? uuid.toUpperCase() : null;
}

export function isPdfFile(file: Pick<Express.Multer.File, 'buffer' | 'originalname'>): boolean {
  return file.buffer.subarray(0, 5).toString('latin1') === '%PDF-';
}

/** XML de un CFDI con complemento Carta Porte. */
export function assertCartaPorteXml(xml: string): void {
  if (!/<(?:\w+:)?Comprobante\b/i.test(xml)) {
    throw new BadRequestException('El XML no es un CFDI');
  }
  if (!/<(?:\w+:)?CartaPorte\b/i.test(xml)) {
    throw new BadRequestException('El XML no trae el complemento Carta Porte');
  }
}

/** Carta porte emitida por el transportista externo: se sube su PDF y/o XML al viaje. */
@Injectable()
export class ExternalCartaPorteService {
  constructor(
    @InjectRepository(Shipping) private readonly repo: Repository<Shipping>,
    private readonly s3: S3Service,
  ) {}

  async upload(
    id: string,
    tenantId: string,
    userId: string,
    files: ExternalCartaPorteFiles,
  ): Promise<Shipping> {
    const shipping = await this.load(id, tenantId);
    if (!shipping.is_external_carrier) {
      throw new BadRequestException('Solo los viajes con unidad externa llevan carta porte del transportista');
    }
    if (shipping.status === 'Cancelado') {
      throw new BadRequestException('El viaje está cancelado');
    }
    const { pdf, xml } = files;
    if (!pdf && !xml) throw new BadRequestException('Sube el PDF o el XML de la carta porte');
    for (const file of [pdf, xml]) {
      if (file && file.size > MAX_BYTES) throw new BadRequestException('El archivo pasa de 10 MB');
    }
    if (pdf && !isPdfFile(pdf)) throw new BadRequestException('El archivo PDF no es válido');

    const patch: Partial<Shipping> = {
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

  async downloadUrl(id: string, tenantId: string, kind: ExternalCartaPorteKind) {
    const shipping = await this.load(id, tenantId);
    const key = this.keyOf(shipping, kind);
    if (!key) throw new NotFoundException('El viaje no tiene ese archivo de carta porte');
    return { url: await this.s3.getSignedUrl(key, 900) };
  }

  async remove(id: string, tenantId: string, kind: ExternalCartaPorteKind): Promise<Shipping> {
    const shipping = await this.load(id, tenantId);
    const key = this.keyOf(shipping, kind);
    if (!key) throw new NotFoundException('El viaje no tiene ese archivo de carta porte');
    await this.s3.deleteFile(key).catch(() => undefined);
    const patch: Partial<Shipping> =
      kind === 'pdf'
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

  private keyOf(shipping: Shipping, kind: ExternalCartaPorteKind): string | null {
    return kind === 'pdf' ? shipping.external_carta_porte_pdf : shipping.external_carta_porte_xml;
  }

  /** Sube el archivo y borra el anterior del mismo tipo. */
  private async put(
    shipping: Shipping,
    kind: ExternalCartaPorteKind,
    file: Express.Multer.File,
    mimeType: string,
  ): Promise<string> {
    const previous = this.keyOf(shipping, kind);
    const key = await this.s3.uploadEntityFile(
      shipping.tenant_id,
      'shippings',
      shipping.id,
      `external-carta-porte-${kind}`,
      file.buffer,
      `${shipping.folio}.${kind}`,
      mimeType,
    );
    if (previous) await this.s3.deleteFile(previous).catch(() => undefined);
    return key;
  }

  private async load(id: string, tenantId: string): Promise<Shipping> {
    const shipping = await this.repo.findOne({ where: { id, tenant_id: tenantId } });
    if (!shipping) throw new NotFoundException('Viaje no encontrado');
    return shipping;
  }
}
