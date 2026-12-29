import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Put, Query, Req, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { TenantModuleValidationGuard } from '../../auth/tenant-module-validation.guard';
import { RequirePermissions } from '../../rbac/decorators/require-permissions.decorator';
import { PermissionGuard } from '../../rbac/guards/permission.guard';
import { CreateOrderDocumentDto, QueryDeliveryBillingDto, UpdateDocumentSeriesDto } from '../dto/delivery-billing.dto';
import { DeliveryBillingService } from '../services/delivery-billing.service';
import { sendPdf } from '../utils/send-pdf.util';

const ENTITY = 'DeliveryBilling';

@ApiTags('Facturación de envíos')
@ApiBearerAuth()
@Controller('tenant/delivery-billing')
@UseGuards(JwtAuthGuard, TenantModuleValidationGuard, PermissionGuard)
export class DeliveryBillingController {
  constructor(private readonly service: DeliveryBillingService) {}

  @Get()
  @RequirePermissions({ entityType: ENTITY, action: 'Read' })
  @ApiOperation({ summary: 'Envíos del rango con el documento de cada orden' })
  list(@Query() query: QueryDeliveryBillingDto, @Req() req: any) {
    return this.service.list(req.user.tenant_id, query);
  }

  @Get('series')
  @RequirePermissions({ entityType: ENTITY, action: 'Read' })
  @ApiOperation({ summary: 'Siguiente folio de RE, CN, CR y N' })
  series(@Req() req: any) {
    return this.service.series(req.user.tenant_id);
  }

  @Put('series')
  @RequirePermissions({ entityType: ENTITY, action: 'Create' })
  @ApiOperation({ summary: 'Definir el siguiente folio de una serie' })
  updateSeries(@Body() dto: UpdateDocumentSeriesDto, @Req() req: any) {
    return this.service.updateSeries(req.user.tenant_id, dto);
  }

  @Post('orders/:id/document')
  @RequirePermissions({ entityType: ENTITY, action: 'Create' })
  @ApiOperation({ summary: 'Generar factura, remisión o notificación de una orden' })
  create(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateOrderDocumentDto, @Req() req: any) {
    return this.service.create(req.user.tenant_id, req.user.id, id, dto);
  }

  @Get('orders/:id/pdf')
  @RequirePermissions({ entityType: ENTITY, action: 'Read' })
  @ApiOperation({ summary: 'PDF del documento de la orden' })
  async documentPdf(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('shipping_id', new ParseUUIDPipe({ optional: true })) shippingId: string | undefined,
    @Req() req: any,
    @Res() res: any,
  ): Promise<void> {
    sendPdf(res, await this.service.documentPdf(req.user.tenant_id, id, shippingId));
  }

  @Delete('documents/:id')
  @RequirePermissions({ entityType: ENTITY, action: 'Create' })
  @ApiOperation({ summary: 'Cancelar una remisión o notificación que no ha salido' })
  cancel(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    return this.service.cancel(req.user.tenant_id, req.user.id, id);
  }

  /** También la imprime Logística al iniciar el viaje. */
  @Get('shippings/:id/sheet')
  @RequirePermissions({ entityType: ENTITY, action: 'Read' })
  @ApiOperation({ summary: 'Hoja del chofer' })
  async sheet(@Param('id', ParseUUIDPipe) id: string, @Req() req: any, @Res() res: any): Promise<void> {
    sendPdf(res, await this.service.driverSheet(req.user.tenant_id, id));
  }
}
