export interface ParsedAttendanceLine {
    pin: string;
    punchedAt: string;
    punchDate: string;
    state: number;
    verify: number;
    raw: string;
}
export declare function bodyToText(body: unknown): string;
export declare function parseAttLog(text: string): ParsedAttendanceLine[];
export declare function countLines(text: string): number;
export declare function parseInfo(info: string | undefined): Record<string, string> | null;
export declare function normalizePin(value: string | null | undefined): string;
export declare function buildOptionsResponse(sn: string, timezoneOffset: number): string;
