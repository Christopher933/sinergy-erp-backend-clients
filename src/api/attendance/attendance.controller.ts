import { Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import {
  RequireAnyPermissions,
  RequirePermission,
} from '../rbac/decorators/require-permissions.decorator';
import { TenantContextService } from '../rbac/services/tenant-context.service';
import { PermissionService } from '../rbac/services/permission.service';
import { Employee } from '../../entities/employees/employee.entity';
import { EMPLOYEES_ENTITY_CODE } from '../employees/employees.constants';
import { AttendanceService } from './attendance.service';
import { CreateAttendanceDeviceDto, UpdateAttendanceDeviceDto } from './dto/attendance-device.dto';
import { QueryAttendanceDto } from './dto/query-attendance.dto';

/** Checadas y relojes checadores. Usa los permisos del módulo Empleados. */
@ApiTags('Attendance')
@ApiBearerAuth()
@Controller('tenant/attendance')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class AttendanceController {
  constructor(
    private readonly attendance: AttendanceService,
    private readonly tenantContext: TenantContextService,
    private readonly permissionService: PermissionService,
    @InjectRepository(Employee) private readonly employees: Repository<Employee>,
  ) {}

  @Get('punches/daily')
  @RequireAnyPermissions(
    { entityType: EMPLOYEES_ENTITY_CODE, action: 'Read' },
    { entityType: EMPLOYEES_ENTITY_CODE, action: 'ViewOwn' },
  )
  @ApiOperation({ summary: 'Checadas agrupadas por empleado y día' })
  async daily(@Query() query: QueryAttendanceDto) {
    const tenantId = this.tenantId();
    const userId = this.tenantContext.getCurrentUserId();
    const seeAll = userId
      ? await this.permissionService.hasPermission(userId, tenantId, EMPLOYEES_ENTITY_CODE, 'Read')
      : false;
    if (seeAll) return this.attendance.daily(tenantId, query);
    // Solo sus propias checadas.
    const own = userId
      ? await this.employees.findOne({ where: { tenant_id: tenantId, user_id: userId } })
      : null;
    return this.attendance.daily(
      tenantId,
      { ...query, unlinked: false },
      own?.id ?? '00000000-0000-0000-0000-000000000000',
    );
  }

  @Get('devices')
  @RequirePermission(EMPLOYEES_ENTITY_CODE, 'Read')
  @ApiOperation({ summary: 'Relojes checadores de la organización' })
  listDevices() {
    return this.attendance.listDevices(this.tenantId());
  }

  @Post('devices')
  @RequirePermission(EMPLOYEES_ENTITY_CODE, 'Update')
  @ApiOperation({ summary: 'Registrar reloj por número de serie' })
  createDevice(@Body() dto: CreateAttendanceDeviceDto) {
    return this.attendance.createDevice(this.tenantId(), dto);
  }

  @Put('devices/:id')
  @RequirePermission(EMPLOYEES_ENTITY_CODE, 'Update')
  @ApiOperation({ summary: 'Editar o desactivar reloj' })
  updateDevice(@Param('id') id: string, @Body() dto: UpdateAttendanceDeviceDto) {
    return this.attendance.updateDevice(this.tenantId(), id, dto);
  }

  @Delete('devices/:id')
  @RequirePermission(EMPLOYEES_ENTITY_CODE, 'Delete')
  @ApiOperation({ summary: 'Eliminar reloj sin checadas' })
  deleteDevice(@Param('id') id: string) {
    return this.attendance.deleteDevice(this.tenantId(), id);
  }

  private tenantId(): string {
    const tenantId = this.tenantContext.getCurrentTenantId();
    if (!tenantId) throw new Error('Tenant context is required');
    return tenantId;
  }
}
