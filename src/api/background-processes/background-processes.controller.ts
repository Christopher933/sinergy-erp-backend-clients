import { Controller, ForbiddenException, Get, HttpCode, HttpStatus, NotFoundException, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { userHasJwtPermission } from '../rbac/utils/jwt-permission.util';
import { BackgroundProcessLogService } from './background-process-log.service';
import {
  SalesOrderStockWaitService,
  STOCK_WAITING_ORDERS_PROCESS,
} from '../sales-orders/services/sales-order-stock-wait.service';

/** Procesos que el sistema corre solo, con su bitácora. Por ahora: «Surtir órdenes en espera». */
@ApiTags('Procesos en segundo plano')
@ApiBearerAuth()
@Controller('tenant/background-processes')
@UseGuards(JwtAuthGuard)
export class BackgroundProcessesController {
  constructor(
    private readonly logs: BackgroundProcessLogService,
    private readonly moduleRef: ModuleRef,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Procesos en segundo plano de la organización, con su estado' })
  async list(@Req() req: any) {
    this.assertRead(req.user);
    const tenantId = req.user.tenant_id;
    const stockWait = this.stockWait();
    const policy = await stockWait.policy(tenantId);
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    return [
      {
        code: STOCK_WAITING_ORDERS_PROCESS,
        name: 'Surtir órdenes en espera',
        description:
          'Cuando entra inventario (recepción de compra, ajuste, traspaso o una orden cancelada), aparta mercancía para las órdenes que se crearon sin stock, en orden de fecha de entrega. Si ya alcanza todo, la orden pasa a Reservada.',
        module: 'Ventas',
        enabled: policy.allowOutOfStock || policy.backorders,
        enabled_by: policy.allowOutOfStock
          ? 'Órdenes sin stock (Configuración › Órdenes de venta)'
          : policy.backorders
            ? 'Faltantes en otra orden (Proceso de Mesa de Control)'
            : null,
        schedule: 'Al recibir inventario, al cancelar y cada 10 minutos',
        waiting_orders: await stockWait.waitingCount(tenantId),
        last_run_at: stockWait.lastRunAt(tenantId),
        last_activity_at: await this.logs.lastActivity(tenantId, STOCK_WAITING_ORDERS_PROCESS),
        last_24h: await this.logs.countSince(tenantId, STOCK_WAITING_ORDERS_PROCESS, since),
      },
    ];
  }

  @Get('logs')
  @ApiOperation({ summary: 'Bitácora: qué hizo cada proceso (más reciente primero)' })
  logsList(
    @Req() req: any,
    @Query('process') process?: string,
    @Query('event') event?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    this.assertRead(req.user);
    return this.logs.list(req.user.tenant_id, {
      process: process?.trim() || undefined,
      event: event?.trim() || undefined,
      search,
      page: Number(page) || 1,
      limit: Number(limit) || 50,
    });
  }

  @Post(':code/run')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Correr el proceso ahora' })
  async run(@Param('code') code: string, @Req() req: any) {
    if (!userHasJwtPermission(req.user, 'sales_orders', 'Update')) {
      throw new ForbiddenException('No puedes correr este proceso');
    }
    if (code !== STOCK_WAITING_ORDERS_PROCESS) throw new NotFoundException('Proceso no encontrado');
    return this.stockWait().run(req.user.tenant_id, { trigger: 'manual', userId: req.user.id, sourceLabel: 'Correr ahora' });
  }

  private stockWait(): SalesOrderStockWaitService {
    return this.moduleRef.get(SalesOrderStockWaitService, { strict: false });
  }

  private assertRead(user: any): void {
    if (!userHasJwtPermission(user, 'sales_orders', 'Read') && !userHasJwtPermission(user, 'sales_orders', 'Update')) {
      throw new ForbiddenException('No puedes ver los procesos en segundo plano');
    }
  }
}
