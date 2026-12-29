import { KeyObject, X509Certificate } from 'crypto';
export interface SatCertificate {
    rfc: string;
    base64: string;
    serial: string;
    issuer: string;
    expires_on: string;
    x509: X509Certificate;
}
export interface SatCredential extends SatCertificate {
    key: KeyObject;
}
export declare function readCertificate(file: Buffer): SatCertificate;
export declare function openCredential(certificate: Buffer, privateKey: Buffer, password: string): SatCredential;
