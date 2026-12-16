import { AiSettingsService } from './ai-settings.service';
export type AiImageMediaType = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif';
export interface AiImageExtractionRequest {
    imageBase64: string;
    mediaType: AiImageMediaType;
    instructions: string;
    schema: Record<string, unknown>;
}
export declare class AiClientService {
    private readonly settings;
    private readonly logger;
    constructor(settings: AiSettingsService);
    testConnection(tenantId: string): Promise<{
        ok: true;
        model: string;
    }>;
    extractFromImage<T>(tenantId: string, request: AiImageExtractionRequest): Promise<T>;
    private anthropicClient;
    private loadSdk;
    private toUserError;
}
