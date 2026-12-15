export declare class CreateAttendanceDeviceDto {
    serial_number: string;
    name: string;
    location?: string | null;
    timezone_offset?: number;
}
declare const UpdateAttendanceDeviceDto_base: import("@nestjs/common").Type<Partial<CreateAttendanceDeviceDto>>;
export declare class UpdateAttendanceDeviceDto extends UpdateAttendanceDeviceDto_base {
    is_active?: boolean;
}
export {};
