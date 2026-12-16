import { AiSettingsService } from './services/ai-settings.service';
import { AiClientService } from './services/ai-client.service';
import { DriverLicenseReaderService } from './services/driver-license-reader.service';
import { UpdateAiSettingsDto } from './dto/update-ai-settings.dto';
export declare class AiController {
    private readonly settings;
    private readonly client;
    private readonly driverLicense;
    constructor(settings: AiSettingsService, client: AiClientService, driverLicense: DriverLicenseReaderService);
    getSettings(req: any): Promise<{
        provider: string | null;
        model: string | null;
        is_enabled: boolean;
        has_key: boolean;
        key_hint: any;
        last_tested_at: Date | null;
        updated_at: Date | null;
        provider_label: string | null;
        providers: import("./ai.constants").AiProviderDefinition[];
        features: readonly [{
            readonly code: "driver_license_read";
            readonly label: "Leer licencia del chofer";
            readonly description: "En Logística › Agregar chofer, llena nombre y número de licencia desde la foto.";
        }];
    }>;
    updateSettings(dto: UpdateAiSettingsDto, req: any): Promise<{
        provider: string | null;
        model: string | null;
        is_enabled: boolean;
        has_key: boolean;
        key_hint: any;
        last_tested_at: Date | null;
        updated_at: Date | null;
        provider_label: string | null;
        providers: import("./ai.constants").AiProviderDefinition[];
        features: readonly [{
            readonly code: "driver_license_read";
            readonly label: "Leer licencia del chofer";
            readonly description: "En Logística › Agregar chofer, llena nombre y número de licencia desde la foto.";
        }];
    }>;
    removeSettings(req: any): Promise<{
        provider: string | null;
        model: string | null;
        is_enabled: boolean;
        has_key: boolean;
        key_hint: any;
        last_tested_at: Date | null;
        updated_at: Date | null;
        provider_label: string | null;
        providers: import("./ai.constants").AiProviderDefinition[];
        features: readonly [{
            readonly code: "driver_license_read";
            readonly label: "Leer licencia del chofer";
            readonly description: "En Logística › Agregar chofer, llena nombre y número de licencia desde la foto.";
        }];
    }>;
    test(req: any): Promise<{
        ok: true;
        model: string;
    }>;
    readDriverLicense(file: Express.Multer.File, req: any): Promise<import("./utils/driver-license.util").DriverLicenseReading>;
    private tenantId;
}
