export type AiProviderCode = 'anthropic';
export interface AiProviderField {
    key: 'api_key';
    label: string;
    placeholder: string;
    secret: boolean;
    help: string;
}
export interface AiProviderModel {
    id: string;
    label: string;
}
export interface AiProviderDefinition {
    code: AiProviderCode;
    label: string;
    description: string;
    fields: AiProviderField[];
    models: AiProviderModel[];
    default_model: string;
    key_url: string;
}
export declare const AI_PROVIDERS: AiProviderDefinition[];
export declare const AI_FEATURES: readonly [{
    readonly code: "driver_license_read";
    readonly label: "Leer licencia del chofer";
    readonly description: "En Logística › Agregar chofer, llena nombre y número de licencia desde la foto.";
}];
export declare const AI_CONFIG_CATEGORY = "ai";
export declare function findAiProvider(code: string | null | undefined): AiProviderDefinition | undefined;
