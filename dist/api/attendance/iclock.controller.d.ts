import { AttendanceService } from './attendance.service';
export declare class IclockController {
    private readonly attendance;
    constructor(attendance: AttendanceService);
    options(sn: string, req: any): Promise<string>;
    upload(sn: string, table: string, body: unknown, req: any): Promise<string>;
    getRequest(sn: string, info: string, req: any): Promise<string>;
    deviceCmd(sn: string, req: any): Promise<string>;
    ping(sn: string, req: any): Promise<string>;
}
