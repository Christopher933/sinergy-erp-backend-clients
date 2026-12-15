export declare const ATTENDANCE_TIMEZONES: {
    value: string;
    label: string;
}[];
export declare const DEFAULT_ATTENDANCE_TIMEZONE = "America/Tijuana";
export declare const ATTENDANCE_TIMEZONE_VALUES: string[];
export declare function utcOffsetHours(timeZone: string, at?: Date): number | null;
export declare function deviceOffset(device: {
    timezone?: string | null;
    timezone_offset?: number | null;
} | null, at?: Date): number;
