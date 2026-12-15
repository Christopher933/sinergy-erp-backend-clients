export declare class AttendancePunch {
    id: string;
    tenant_id: string;
    device_id: string;
    employee_id: string | null;
    device_pin: string;
    punched_at: string;
    punch_date: string;
    punch_state: number;
    verify_type: number;
    raw_line: string | null;
    created_at: Date;
}
