import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { S3Service } from '../../common/services/s3.service';
import { BillingBranch } from '../../entities/billing/billing-branch.entity';
import { FiscalConfiguration } from '../../entities/billing/fiscal-configuration.entity';
import { DocumentFormat } from '../../entities/document-formats/document-format.entity';
import { SalesOrder } from '../../entities/sales-orders/sales-order.entity';
import { renderSheet } from '../delivery-billing/utils/driver-sheets-pdf.util';
import {
  DOCUMENT_CATALOG,
  findDocument,
  findFormat,
  FormatOptions,
  normalizeOptions,
  STANDARD_FORMAT,
} from './document-format.catalog';
import { SaveDocumentFormatDto } from './dto/document-format.dto';
import { buildRemissionPromissory, RemissionFormatInput } from './formats/remission-promissory.format';
import { sampleOrder } from './formats/sample-order';

export interface ResolvedFormat {
  format: string;
  options: FormatOptions;
}

/** Formatos de remisión con dibujo propio. El estándar no está aquí: lo hace el PDF de la orden. */
const REMISSION_BUILDERS: Record<string, (input: RemissionFormatInput) => Record<string, unknown>> = {
  promissory: buildRemissionPromissory,
};

/** Qué formato usa cada razón social. Toda lectura y escritura lleva organización: una nunca ve ni cambia lo de otra. */
@Injectable()
export class DocumentFormatsService {
  private readonly logger = new Logger(DocumentFormatsService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly s3: S3Service,
  ) {}

  /** Catálogo y lo elegido por cada razón social de la organización. */
  async list(tenantId: string) {
    const [issuers, rows] = await Promise.all([
      this.dataSource.getRepository(FiscalConfiguration).find({
        where: { tenant_id: tenantId },
        select: ['id', 'razon_social', 'rfc', 'logo', 'brand_color_start'],
        order: { razon_social: 'ASC' },
      }),
      this.dataSource.query(
        `SELECT f.fiscal_configuration_id, f.document, f.format, f.options, f.updated_at,
                TRIM(CONCAT_WS(' ', u.first_name, u.last_name)) AS updated_by
           FROM document_formats f LEFT JOIN users u ON u.id = f.updated_by
          WHERE f.tenant_id = ?`,
        [tenantId],
      ) as Promise<any[]>,
    ]);
    return {
      documents: DOCUMENT_CATALOG,
      issuers: issuers.map((issuer) => ({
        id: issuer.id,
        name: issuer.razon_social,
        rfc: issuer.rfc,
        has_logo: !!issuer.logo,
        formats: Object.fromEntries(
          DOCUMENT_CATALOG.map((document) => {
            const row = rows.find((item) => item.fiscal_configuration_id === issuer.id && item.document === document.key);
            return [
              document.key,
              { ...this.normalize(document.key, row), updated_at: row?.updated_at ?? null, updated_by: row?.updated_by || null },
            ];
          }),
        ),
      })),
    };
  }

  /** Lo que usa una razón social. Sin registro, o si algo falla, el estándar: imprimir nunca se detiene por esto. */
  async resolve(tenantId: string, fiscalConfigurationId: string, document: string): Promise<ResolvedFormat> {
    try {
      const row = await this.dataSource.getRepository(DocumentFormat).findOne({
        where: { tenant_id: tenantId, fiscal_configuration_id: fiscalConfigurationId, document },
      });
      return this.normalize(document, row);
    } catch (error) {
      this.logger.warn(`Formato de ${document}: ${(error as Error).message}`);
      return { format: STANDARD_FORMAT, options: {} };
    }
  }

  async save(tenantId: string, userId: string, fiscalConfigurationId: string, document: string, dto: SaveDocumentFormatDto) {
    await this.issuer(tenantId, fiscalConfigurationId);
    const next = this.requested(document, dto);
    await this.dataSource.getRepository(DocumentFormat).upsert(
      {
        tenant_id: tenantId,
        fiscal_configuration_id: fiscalConfigurationId,
        document,
        format: next.format,
        options: next.options as any,
        updated_by: userId,
      },
      ['tenant_id', 'fiscal_configuration_id', 'document'],
    );
    return this.list(tenantId);
  }

  /** PDF de muestra con lo que hay en pantalla, sin guardarlo. `null` = estándar, que dibuja quien llama. */
  async preview(tenantId: string, fiscalConfigurationId: string, document: string, dto: SaveDocumentFormatDto) {
    const issuer = await this.issuer(tenantId, fiscalConfigurationId);
    const next = this.requested(document, dto);
    const branch = await this.dataSource
      .getRepository(BillingBranch)
      .findOne({ where: { fiscal_configuration_id: issuer.id }, order: { created_at: 'ASC' } });
    const order = sampleOrder(issuer, branch);
    return { order, buffer: await this.remission(tenantId, order, 'RE-0', next) };
  }

  /** Remisión en el formato elegido, o `null` si es el estándar. */
  async remission(tenantId: string, order: SalesOrder, folio: string, chosen?: ResolvedFormat): Promise<Buffer | null> {
    const { format, options } = chosen ?? (await this.resolve(tenantId, order.fiscal_configuration_id, 'remission'));
    const build = REMISSION_BUILDERS[format];
    if (!build) return null;
    const [logo, creditDays] = await Promise.all([
      this.logo(order.fiscal_configuration?.logo),
      order.customer_id ? this.creditDays(tenantId, order) : 0,
    ]);
    return renderSheet(build({ order, folio, logo, creditDays, options }) as never);
  }

  private normalize(document: string, row?: { format?: string; options?: unknown } | null): ResolvedFormat {
    const definition = (row?.format && findFormat(document, row.format)) || findFormat(document, STANDARD_FORMAT)!;
    const raw = typeof row?.options === 'string' ? JSON.parse(row.options) : row?.options;
    return { format: definition.key, options: normalizeOptions(definition, raw) };
  }

  private requested(document: string, dto: SaveDocumentFormatDto): ResolvedFormat {
    if (!findDocument(document)) throw new NotFoundException('Documento no encontrado');
    const definition = findFormat(document, dto.format);
    if (!definition) throw new BadRequestException('Ese formato no existe.');
    return { format: definition.key, options: normalizeOptions(definition, dto.options) };
  }

  private async issuer(tenantId: string, id: string): Promise<FiscalConfiguration> {
    const issuer = await this.dataSource.getRepository(FiscalConfiguration).findOne({ where: { id, tenant_id: tenantId } });
    if (!issuer) throw new NotFoundException('Razón social no encontrada');
    return issuer;
  }

  /** Lo que se paga al recibir vence el mismo día. */
  private async creditDays(tenantId: string, order: SalesOrder): Promise<number> {
    if (order.delivery_payment && order.delivery_payment !== 'credit') return 0;
    const [row] = await this.dataSource.query(
      `SELECT credit_days FROM customer_credits
        WHERE tenant_id = ? AND customer_id = ? AND fiscal_configuration_id = ? AND credit_enabled = 1 LIMIT 1`,
      [tenantId, order.customer_id, order.fiscal_configuration_id],
    );
    return Number(row?.credit_days) || 0;
  }

  /** pdfmake solo acepta PNG y JPG; sin logo la hoja sale igual. */
  private async logo(key?: string | null): Promise<string | null> {
    if (!key) return null;
    try {
      const { buffer } = await this.s3.getFile(key);
      const type = buffer[0] === 0x89 && buffer[1] === 0x50 ? 'image/png' : buffer[0] === 0xff && buffer[1] === 0xd8 ? 'image/jpeg' : null;
      return type && `data:${type};base64,${buffer.toString('base64')}`;
    } catch (error) {
      this.logger.warn(`Logo del documento: ${(error as Error).message}`);
      return null;
    }
  }
}
