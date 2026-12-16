export declare const DRIVER_LICENSE_SCHEMA: Record<string, unknown>;
export declare const DRIVER_LICENSE_INSTRUCTIONS: string;
export interface DriverLicenseRaw {
    is_license?: boolean;
    first_name?: string | null;
    last_name?: string | null;
    license_number?: string | null;
    license_type?: string | null;
    is_federal?: boolean;
    issuer?: string | null;
    expiry_date?: string | null;
    curp?: string | null;
    rfc?: string | null;
}
export interface DriverLicenseReading {
    is_license: boolean;
    first_name: string | null;
    last_name: string | null;
    license_number: string | null;
    license_type: string | null;
    is_federal: boolean;
    issuer: string | null;
    expiry_date: string | null;
    is_expired: boolean;
    curp: string | null;
    rfc: string | null;
    rfc_prefix: string | null;
}
export declare function toNameCase(value: string | null): string | null;
export declare function normalizeDriverLicense(raw: DriverLicenseRaw, today?: Date): DriverLicenseReading;
