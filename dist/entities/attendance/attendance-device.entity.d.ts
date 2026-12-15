export declare class AttendanceDevice {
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
}
