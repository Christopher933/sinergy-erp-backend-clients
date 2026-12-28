import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { RequirePermissions } from '../../rbac/decorators/require-permissions.decorator';
import { PermissionGuard } from '../../rbac/guards/permission.guard';
import { InvoiceRemissionsDto } from '../dto/remission.dto';
import { RemissionService } from '../services/remission.service';

@ApiTags('Remissions')
@ApiBearerAuth()
@Controller('tenant/remissions')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class RemissionController {
  constructor(private readonly remissions: RemissionService) {}

  @Get('orders/:id/pdf')
  @RequirePermissions({ entityType: 'sales_orders', action: 'Read' })
  @ApiOperation({ summary: 'Nota de remisión de una orden' })
  async pdf(@Param('id', ParseUUIDPipe) id: string, @Req() req: any, @Res() res: any): Promise<void> {
    const { buffer, fileName } = await this.remissions.pdf(req.user.tenant_id, id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
    res.send(buffer);
  }

  @Post('invoice')
  @RequirePermissions(
    { entityType: 'Accounting', action: 'Read' },
    { entityType: 'electronic_invoices', action: 'Stamp' },
  )
  @ApiOperation({ summary: 'Facturar varias remisiones en un solo CFDI' })
  invoice(@Body() dto: InvoiceRemissionsDto, @Req() req: any) {
    return this.remissions.invoice(req.user.tenant_id, req.user.id, dto);
  }
}
