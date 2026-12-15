import { Repository } from 'typeorm';
import { TenantContextService } from '../rbac/services/tenant-context.service';
import { PermissionService } from '../rbac/services/permission.service';
import { Employee } from '../../entities/employees/employee.entity';
import { AttendanceService } from './attendance.service';
import { CreateAttendanceDeviceDto, UpdateAttendanceDeviceDto } from './dto/attendance-device.dto';
import { QueryAttendanceDto } from './dto/query-attendance.dto';
export declare class AttendanceController {
    private readonly attendance;
    private readonly tenantContext;
    private readonly permissionService;
    private readonly employees;
    constructor(attendance: AttendanceService, tenantContext: TenantContextService, permissionService: PermissionService, employees: Repository<Employee>);
    daily(query: QueryAttendanceDto): Promise<{
        data: any;
        total: number;
        page: number;
        limit: number;
        stats: {
            punches: number;
            employees: number;
            unlinked: number;
            days: number;
        };
        range: {
            from: string;
            to: string;
        };
    }>;
    listDevices(): Promise<{
        total_punches: number;
        last_punch_at: string | null;
        seconds_since_seen: number | null;
        id: string;
        tenant_id: string;
        serial_number: string;
        name: string;
        location: string | null;
        timezone: string;
        timezone_offset: number;
        is_active: boolean;
        last_seen_at: string | null;
        last_ip: string | null;
        device_info: Record<string, string> | null;
        created_at: Date;
        updated_at: Date;
    }[]>;
    createDevice(dto: CreateAttendanceDeviceDto): Promise<import("../../entities/attendance/attendance-device.entity").AttendanceDevice>;
    updateDevice(id: string, dto: UpdateAttendanceDeviceDto): Promise<import("../../entities/attendance/attendance-device.entity").AttendanceDevice>;
    deleteDevice(id: string): Promise<{
        success: boolean;
    }>;
    private tenantId;
}
