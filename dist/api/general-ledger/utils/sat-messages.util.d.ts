import type { SatCredential } from './sat-credential.util';
export interface DownloadQuery {
    kind: 'invoices' | 'cancelled';
    from: string;
    to: string;
}
export declare function authMessage(credential: SatCredential, now?: Date, tokenId?: string): string;
export declare const requestMessage: (credential: SatCredential, query: DownloadQuery) => string;
export declare const verifyMessage: (credential: SatCredential, requestId: string) => string;
export declare const packageMessage: (credential: SatCredential, packageId: string) => string;
export declare function signedMessage(credential: SatCredential, operation: string, node: string, values: Record<string, string>): string;
export declare const readFault: (xml: string) => string | null;
export declare const readToken: (xml: string) => string;
export declare function readRequest(xml: string): {
    id: string;
    code: string;
    message: string;
};
export interface VerifyResult {
    code: string;
    state: number;
    state_code: string;
    count: number;
    packages: string[];
    message: string;
}
export declare function readVerify(xml: string): VerifyResult;
export declare function readPackage(xml: string): {
    code: string;
    message: string;
    zip: Buffer | null;
};
