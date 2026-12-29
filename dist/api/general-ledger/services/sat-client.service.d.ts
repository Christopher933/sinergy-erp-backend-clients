import type { SatCredential } from '../utils/sat-credential.util';
import { DownloadQuery, VerifyResult } from '../utils/sat-messages.util';
export declare class SatCredentialError extends Error {
}
export declare class SatClientService {
    authenticate(credential: SatCredential): Promise<string>;
    request(credential: SatCredential, token: string, query: DownloadQuery): Promise<{
        id: string;
        code: string;
        message: string;
    }>;
    verify(credential: SatCredential, token: string, requestId: string): Promise<VerifyResult>;
    package(credential: SatCredential, token: string, packageId: string): Promise<Buffer>;
    private post;
}
