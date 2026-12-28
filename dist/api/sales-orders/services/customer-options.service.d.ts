import { DataSource } from 'typeorm';
export interface CustomerOptions {
    groups: Array<{
        razon: string;
        rfc: string | null;
        customers: number;
    }>;
    customers: Array<{
        id: number;
        name: string;
        razon: string | null;
        rfc: string | null;
        phone: string | null;
    }>;
}
export declare class CustomerOptionsService {
    private readonly dataSource;
    constructor(dataSource: DataSource);
    search(tenantId: string, search: string): Promise<CustomerOptions>;
}
