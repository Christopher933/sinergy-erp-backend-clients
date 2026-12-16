import { AiClientService } from './ai-client.service';
import { DriverLicenseReading } from '../utils/driver-license.util';
export declare class DriverLicenseReaderService {
    private readonly ai;
    constructor(ai: AiClientService);
    read(tenantId: string, file: Express.Multer.File | undefined): Promise<DriverLicenseReading>;
}
