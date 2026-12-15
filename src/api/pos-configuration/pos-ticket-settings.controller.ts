import { Body, Controller, Delete, Get, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsObject, IsOptional, IsUUID } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { PosTicketSettingsService } from './services/pos-ticket-settings.service';

export class TicketScopeQueryDto {
  @IsOptional()
  @IsUUID()
  fiscal_configuration_id?: string;

  @IsOptional()
  @IsUUID()
  billing_branch_id?: string;
}

export class SavePosTicketSettingsDto extends TicketScopeQueryDto {
  /** Opciones del ticket que cambia este nivel (ver pos-ticket-options.util). */
  @IsObject()
  options: Record<string, unknown>;
}

/** Configuración › Punto de venta › Ticket (organización, razón social o sucursal). */
@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller('tenant/pos-ticket-settings')
@ApiTags('POS ticket settings')
@ApiBearerAuth()
export class PosTicketSettingsController {
  constructor(private readonly service: PosTicketSettingsService) {}

  @Get()
  @RequirePermissions({ entityType: 'settings', action: 'ViewMenu' })
  @ApiOperation({ summary: 'Configuración del ticket por nivel y la efectiva de cada razón social y sucursal' })
  overview(@Req() req) {
    return this.service.overview(req.user.tenant_id ?? req.user.tenantId);
  }

  @Put()
  @RequirePermissions({ entityType: 'settings', action: 'ViewMenu' })
  @ApiOperation({ summary: 'Guardar el ticket de la organización, una razón social o una sucursal' })
  save(@Body() dto: SavePosTicketSettingsDto, @Req() req) {
    return this.service.save(
      req.user.tenant_id ?? req.user.tenantId,
      req.user.id ?? req.user.user_id,
      { fiscal_configuration_id: dto.fiscal_configuration_id, billing_branch_id: dto.billing_branch_id },
      dto.options,
    );
  }

  @Delete()
  @RequirePermissions({ entityType: 'settings', action: 'ViewMenu' })
  @ApiOperation({ summary: 'Quitar la configuración de un nivel (vuelve a heredar)' })
  reset(@Query() query: TicketScopeQueryDto, @Req() req) {
    return this.service.reset(req.user.tenant_id ?? req.user.tenantId, query);
  }
}
