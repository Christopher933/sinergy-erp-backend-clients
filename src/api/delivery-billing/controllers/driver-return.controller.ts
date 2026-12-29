import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { TenantModuleValidationGuard } from '../../auth/tenant-module-validation.guard';
import { RequirePermissions } from '../../rbac/decorators/require-permissions.decorator';
import { PermissionGuard } from '../../rbac/guards/permission.guard';
import { CheckShippingDocumentDto, CloseDriverReturnDto, QueryDriverReturnsDto } from '../dto/delivery-billing.dto';
import { DriverReturnService } from '../services/driver-return.service';
import { sendPdf } from '../utils/send-pdf.util';

const ENTITY = 'DriverReturn';

@ApiTags('Retorno de unidad · Caja')
@ApiBearerAuth()
@Controller('tenant/driver-returns')
@UseGuards(JwtAuthGuard, TenantModuleValidationGuard, PermissionGuard)
export class DriverReturnController {
  constructor(private readonly service: DriverReturnService) {}

  @Get()
  @RequirePermissions({ entityType: ENTITY, action: 'Read' })
  @ApiOperation({ summary: 'Choferes por recibir o ya recibidos' })
  list(@Query() query: QueryDriverReturnsDto, @Req() req: any) {
    return this.service.list(req.user.tenant_id, query);
  }

  @Get('report')
  @RequirePermissions({ entityType: ENTITY, action: 'Read' })
  @ApiOperation({ summary: 'PDF de todos los choferes con sus folios' })
  async report(@Query() query: QueryDriverReturnsDto, @Req() req: any, @Res() res: any): Promise<void> {
    sendPdf(res, await this.service.reportPdf(req.user.tenant_id, query));
  }

  @Get(':id')
  @RequirePermissions({ entityType: ENTITY, action: 'Read' })
  @ApiOperation({ summary: 'Documentos y efectivo de un chofer' })
  findOne(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    return this.service.findOne(req.user.tenant_id, id);
  }

  @Get(':id/receipt')
  @RequirePermissions({ entityType: ENTITY, action: 'Read' })
  @ApiOperation({ summary: 'Recibo del retorno de un chofer' })
  async receipt(@Param('id', ParseUUIDPipe) id: string, @Req() req: any, @Res() res: any): Promise<void> {
    sendPdf(res, await this.service.receiptPdf(req.user.tenant_id, id));
  }

  @Post(':id/start')
  @RequirePermissions({ entityType: ENTITY, action: 'Update' })
  @ApiOperation({ summary: 'El chofer llegó: empezar a recibir' })
  start(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    return this.service.start(req.user.tenant_id, req.user.id, id);
  }

  @Post(':id/documents/:documentId')
  @RequirePermissions({ entityType: ENTITY, action: 'Update' })
  @ApiOperation({ summary: 'Marcar un documento: recibido, no aparece o pendiente' })
  check(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('documentId', ParseUUIDPipe) documentId: string,
    @Body() dto: CheckShippingDocumentDto,
    @Req() req: any,
  ) {
    return this.service.check(req.user.tenant_id, req.user.id, id, documentId, dto);
  }

  @Post(':id/close')
  @RequirePermissions({ entityType: ENTITY, action: 'Update' })
  @ApiOperation({ summary: 'Cerrar Caja: registra el efectivo y, si la mercancía ya se revisó, libera la unidad' })
  close(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CloseDriverReturnDto, @Req() req: any) {
    return this.service.close(req.user.tenant_id, req.user.id, id, dto.notes);
  }
}
