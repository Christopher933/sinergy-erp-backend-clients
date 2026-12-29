export declare const OVERLAP_DAYS = 3;
export declare const CANCELLED_DAYS = 90;
export declare const addDays: (date: string, days: number) => string;
export declare const satToday: (now?: Date) => string;
export declare function nextRange(since: string, requestedTo: string | null, today: string): {
    from: string;
    to: string;
} | null;
export declare function splitRange(from: string, to: string): Array<{
    from: string;
    to: string;
}>;
export declare function queryWindow(from: string, to: string, attempts: number): {
    from: string;
    to: string;
};
