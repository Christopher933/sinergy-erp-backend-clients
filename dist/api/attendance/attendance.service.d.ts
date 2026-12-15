import { DataSource, Repository } from 'typeorm';
import { AttendanceDevice } from '../../entities/attendance/attendance-device.entity';
import { AttendancePunch } from '../../entities/attendance/attendance-punch.entity';
import { Employee } from '../../entities/employees/employee.entity';
import { CreateAttendanceDeviceDto, UpdateAttendanceDeviceDto } from './dto/attendance-device.dto';
import { QueryAttendanceDto } from './dto/query-attendance.dto';
export declare const ADMS_UNREGISTERED = "ERROR: device not registered";
export declare class AttendanceService {
    private readonly devices;
    private readonly punches;
    private readonly employees;
    private readonly dataSource;
    private readonly logger;
    private readonly reloadRequestedAt;
    private reloadSeq;
    constructor(devices: Repository<AttendanceDevice>, punches: Repository<AttendancePunch>, employees: Repository<Employee>, dataSource: DataSource);
    admsOptions(sn: string, ip: string): Promise<string>;
    admsUpload(sn: string, table: string, body: unknown, ip: string): Promise<string>;
    admsGetRequest(sn: string, info: string | undefined, ip: string): Promise<string>;
    admsPing(sn: string, ip: string): Promise<string>;
    private touchDevice;
    private employeePinMap;
    listDevices(tenantId: string): Promise<{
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
    createDevice(tenantId: string, dto: CreateAttendanceDeviceDto): Promise<AttendanceDevice>;
    updateDevice(tenantId: string, id: string, dto: UpdateAttendanceDeviceDto): Promise<AttendanceDevice>;
    deleteDevice(tenantId: string, id: string): Promise<{
        success: boolean;
    }>;
    private getDevice;
    relinkPunches(tenantId: string): Promise<void>;
    daily(tenantId: string, query: QueryAttendanceDto, ownEmployeeId?: string): Promise<{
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
}
