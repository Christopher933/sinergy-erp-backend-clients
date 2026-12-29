export type FormatOptionType = 'color' | 'text' | 'textarea' | 'number' | 'toggle' | 'select';
export interface FormatOption {
    key: string;
    label: string;
    type: FormatOptionType;
    default: string | number | boolean;
    hint?: string;
    max?: number;
    choices?: Array<{
        value: number;
        label: string;
    }>;
    when?: string;
}
export interface FormatDefinition {
    key: string;
    label: string;
    hint: string;
    options: FormatOption[];
}
export interface DocumentDefinition {
    key: string;
    label: string;
    formats: FormatDefinition[];
}
export type FormatOptions = Record<string, string | number | boolean>;
export declare const STANDARD_FORMAT = "standard";
export declare const DOCUMENT_CATALOG: DocumentDefinition[];
export declare function findDocument(document: string): DocumentDefinition | undefined;
export declare function findFormat(document: string, format: string): FormatDefinition | undefined;
export declare function normalizeOptions(definition: FormatDefinition, raw: unknown): FormatOptions;
