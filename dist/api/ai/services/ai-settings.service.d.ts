import { Repository } from 'typeorm';
import { ThirdPartyConfig } from '../../../entities/integrations/third-party-config.entity';
import { UpdateAiSettingsDto } from '../dto/update-ai-settings.dto';
import { AiSecretCipherService } from './ai-secret-cipher.service';
export interface ActiveAiConfig {
    provider: string;
    model: string;
    apiKey: string;
}
export declare class AiSettingsService {
    private readonly configs;
    private readonly cipher;
    constructor(configs: Repository<ThirdPartyConfig>, cipher: AiSecretCipherService);
    get(tenantId: string): Promise<{
        provider: string | null;
        model: string | null;
        is_enabled: boolean;
        has_key: boolean;
        key_hint: any;
        last_tested_at: Date | null;
        updated_at: Date | null;
        provider_label: string | null;
        providers: import("../ai.constants").AiProviderDefinition[];
        features: readonly [{
            readonly code: "driver_license_read";
            readonly label: "Leer licencia del chofer";
            readonly description: "En Logística › Agregar chofer, llena nombre y número de licencia desde la foto.";
        }, {
            readonly code: "sales_order_assistant";
            readonly label: "Crear orden con IA";
            readonly description: "En Órdenes de venta › Crear orden con IA: chat con voz y capturas; arma los renglones, los busca en el catálogo y pregunta cuando hay dudas.";
        }];
    }>;
    update(tenantId: string, userId: string | null, dto: UpdateAiSettingsDto): Promise<{
        provider: string | null;
        model: string | null;
        is_enabled: boolean;
        has_key: boolean;
        key_hint: any;
        last_tested_at: Date | null;
        updated_at: Date | null;
        provider_label: string | null;
        providers: import("../ai.constants").AiProviderDefinition[];
        features: readonly [{
            readonly code: "driver_license_read";
            readonly label: "Leer licencia del chofer";
            readonly description: "En Logística › Agregar chofer, llena nombre y número de licencia desde la foto.";
        }, {
            readonly code: "sales_order_assistant";
            readonly label: "Crear orden con IA";
            readonly description: "En Órdenes de venta › Crear orden con IA: chat con voz y capturas; arma los renglones, los busca en el catálogo y pregunta cuando hay dudas.";
        }];
    }>;
    remove(tenantId: string): Promise<{
        provider: string | null;
        model: string | null;
        is_enabled: boolean;
        has_key: boolean;
        key_hint: any;
        last_tested_at: Date | null;
        updated_at: Date | null;
        provider_label: string | null;
        providers: import("../ai.constants").AiProviderDefinition[];
        features: readonly [{
            readonly code: "driver_license_read";
            readonly label: "Leer licencia del chofer";
            readonly description: "En Logística › Agregar chofer, llena nombre y número de licencia desde la foto.";
        }, {
            readonly code: "sales_order_assistant";
            readonly label: "Crear orden con IA";
            readonly description: "En Órdenes de venta › Crear orden con IA: chat con voz y capturas; arma los renglones, los busca en el catálogo y pregunta cuando hay dudas.";
        }];
    }>;
    markTested(tenantId: string): Promise<void>;
    requireActive(tenantId: string): Promise<ActiveAiConfig>;
    private modelOf;
    private findRow;
}
