export declare function normalizeText(value: string | null | undefined): string;
export declare function refKey(value: string): string;
export declare function searchTokens(value: string): string[];
export declare function matchScore(ref: string, product: {
    name: string;
    sku?: string | null;
    external_sku?: string | null;
}): number;
export type LineStatus = 'found' | 'ambiguous' | 'not_found';
export declare function obviousMatch(scores: number[]): 'found' | 'not_found' | null;
