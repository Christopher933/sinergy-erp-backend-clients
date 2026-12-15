import { DataSource, Repository } from 'typeorm';
import { PosTicketSettings } from '../../../entities/pos/pos-ticket-settings.entity';
export interface TicketScopeInput {
    fiscal_configuration_id?: string | null;
    billing_branch_id?: string | null;
}
export declare class PosTicketSettingsService {
    private readonly repo;
    private readonly dataSource;
    constructor(repo: Repository<PosTicketSettings>, dataSource: DataSource);
    overview(tenantId: string): Promise<{
        defaults: import("../../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
        presets: {
            full: import("../../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
            short: import("../../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
        };
        fiscal_configurations: {
            id: string;
            razon_social: string;
        }[];
        branches: {
            id: string;
            name: string;
            city: string | null;
            fiscal_configuration_id: string;
        }[];
        saved: {
            scope_key: string;
            fiscal_configuration_id: string | null;
            billing_branch_id: string | null;
            options: Partial<import("../../sales-orders/utils/pos-ticket-options.util").PosTicketOptions>;
            updated_at: Date;
        }[];
        effective: {
            org: import("../../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
            fiscal: {
                [k: string]: import("../../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
            };
            branch: {
                [k: string]: import("../../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
            };
        };
    }>;
    save(tenantId: string, userId: string, scope: TicketScopeInput, options: unknown): Promise<{
        defaults: import("../../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
        presets: {
            full: import("../../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
            short: import("../../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
        };
        fiscal_configurations: {
            id: string;
            razon_social: string;
        }[];
        branches: {
            id: string;
            name: string;
            city: string | null;
            fiscal_configuration_id: string;
        }[];
        saved: {
            scope_key: string;
            fiscal_configuration_id: string | null;
            billing_branch_id: string | null;
            options: Partial<import("../../sales-orders/utils/pos-ticket-options.util").PosTicketOptions>;
            updated_at: Date;
        }[];
        effective: {
            org: import("../../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
            fiscal: {
                [k: string]: import("../../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
            };
            branch: {
                [k: string]: import("../../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
            };
        };
    }>;
    reset(tenantId: string, scope: TicketScopeInput): Promise<{
        defaults: import("../../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
        presets: {
            full: import("../../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
            short: import("../../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
        };
        fiscal_configurations: {
            id: string;
            razon_social: string;
        }[];
        branches: {
            id: string;
            name: string;
            city: string | null;
            fiscal_configuration_id: string;
        }[];
        saved: {
            scope_key: string;
            fiscal_configuration_id: string | null;
            billing_branch_id: string | null;
            options: Partial<import("../../sales-orders/utils/pos-ticket-options.util").PosTicketOptions>;
            updated_at: Date;
        }[];
        effective: {
            org: import("../../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
            fiscal: {
                [k: string]: import("../../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
            };
            branch: {
                [k: string]: import("../../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
            };
        };
    }>;
    private resolveScope;
}
