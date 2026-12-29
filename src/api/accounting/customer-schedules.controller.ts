import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import { SaveScheduleDto, ScheduleKindDto, SendStatementDto } from './dto/customer-schedule.dto';
import { CustomerScheduleService } from './services/customer-schedule.service';

/** Quién puede cambiar cada programación se revisa en el servicio: depende del cliente. */
@ApiTags('Customer schedules')
@ApiBearerAuth()
@Controller('tenant/customer-schedules')
@UseGuards(JwtAuthGuard, PermissionGuard)
@RequirePermissions({ entityType: 'Accounting', action: 'Read' })
export class CustomerSchedulesController {
  constructor(private readonly schedules: CustomerScheduleService) {}

  @Get()
  @ApiOperation({ summary: 'Clientes programados para estado de cuenta o facturación' })
  list(@Query() query: ScheduleKindDto, @Req() req: any) {
    return this.schedules.list(actor(req), query.kind);
  }

  @Get(':customerId')
  get(@Param('customerId', ParseIntPipe) id: number, @Query() query: ScheduleKindDto, @Req() req: any) {
    return this.schedules.get(actor(req), id, query.kind);
  }

  @Put(':customerId')
  save(@Param('customerId', ParseIntPipe) id: number, @Body() dto: SaveScheduleDto, @Req() req: any) {
    return this.schedules.save(actor(req), id, dto);
  }

  @Delete(':customerId')
  @HttpCode(204)
  remove(@Param('customerId', ParseIntPipe) id: number, @Query() query: ScheduleKindDto, @Req() req: any) {
    return this.schedules.remove(actor(req), id, query.kind);
  }

  @Post(':customerId/done')
  @HttpCode(204)
  @ApiOperation({ summary: 'Marcar como hecho y pasar a la siguiente fecha' })
  done(@Param('customerId', ParseIntPipe) id: number, @Body() dto: ScheduleKindDto, @Req() req: any) {
    return this.schedules.done(actor(req), id, dto.kind);
  }

  @Post(':customerId/send-statement')
  @HttpCode(204)
  @ApiOperation({ summary: 'Enviar por correo el estado de cuenta' })
  send(@Param('customerId', ParseIntPipe) id: number, @Body() dto: SendStatementDto, @Req() req: any) {
    return this.schedules.sendStatement(actor(req), id, dto.to_email);
  }
}

const actor = (req: any) => ({ tenantId: req.user.tenant_id as string, userId: req.user.id as string });
