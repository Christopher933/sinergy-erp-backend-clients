import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Req, StreamableFile, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { DocumentLanguage } from '../../common/enums/document-language.enum';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import { REMISSION_PDF_LABELS } from '../sales-orders/services/remission.service';
import { SalesOrderPdfService } from '../sales-orders/services/sales-order-pdf.service';
import { DocumentFormatsService } from './document-formats.service';
import { SaveDocumentFormatDto } from './dto/document-format.dto';

const READ = { entityType: 'FiscalConfiguration', action: 'Read' };
const UPDATE = { entityType: 'FiscalConfiguration', action: 'Update' };

@ApiTags('Document Formats')
@ApiBearerAuth()
@Controller('tenant/document-formats')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class DocumentFormatsController {
  constructor(
    private readonly formats: DocumentFormatsService,
    private readonly orderPdf: SalesOrderPdfService,
  ) {}

  @Get()
  @RequirePermissions(READ)
  @ApiOperation({ summary: 'Catálogo de formatos y el que usa cada razón social' })
  list(@Req() req: any) {
    return this.formats.list(req.user.tenantId);
  }

  @Put(':fiscalConfigurationId/:document')
  @RequirePermissions(UPDATE)
  @ApiOperation({ summary: 'Elegir el formato de un documento para una razón social' })
  save(
    @Param('fiscalConfigurationId', ParseUUIDPipe) id: string,
    @Param('document') document: string,
    @Body() dto: SaveDocumentFormatDto,
    @Req() req: any,
  ) {
    return this.formats.save(req.user.tenantId, req.user.id, id, document, dto);
  }

  @Post(':fiscalConfigurationId/:document/preview')
  @HttpCode(200)
  @RequirePermissions(READ)
  @ApiOperation({ summary: 'PDF de muestra con las opciones enviadas, sin guardar' })
  async preview(
    @Param('fiscalConfigurationId', ParseUUIDPipe) id: string,
    @Param('document') document: string,
    @Body() dto: SaveDocumentFormatDto,
    @Req() req: any,
  ): Promise<StreamableFile> {
    const { order, buffer } = await this.formats.preview(req.user.tenantId, id, document, dto);
    const pdf =
      buffer ?? (await this.orderPdf.generatePdf(order, DocumentLanguage.ES, { ...REMISSION_PDF_LABELS, documentFolio: 'RE-0' }));
    return new StreamableFile(pdf, { type: 'application/pdf', disposition: 'inline; filename="muestra.pdf"' });
  }
}
