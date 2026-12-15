import { PosTicketSettingsService } from './services/pos-ticket-settings.service';
export declare class TicketScopeQueryDto {
    fiscal_configuration_id?: string;
    billing_branch_id?: string;
}
export declare class SavePosTicketSettingsDto extends TicketScopeQueryDto {
    options: Record<string, unknown>;
}
export declare class PosTicketSettingsController {
    private readonly service;
    constructor(service: PosTicketSettingsService);
    overview(req: any): Promise<{
        defaults: import("../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
        presets: {
            full: import("../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
            short: import("../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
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
            options: Partial<import("../sales-orders/utils/pos-ticket-options.util").PosTicketOptions>;
            updated_at: Date;
        }[];
        effective: {
            org: import("../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
            fiscal: {
                [k: string]: import("../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
            };
            branch: {
                [k: string]: import("../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
            };
        };
    }>;
    save(dto: SavePosTicketSettingsDto, req: any): Promise<{
        defaults: import("../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
        presets: {
            full: import("../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
            short: import("../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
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
            options: Partial<import("../sales-orders/utils/pos-ticket-options.util").PosTicketOptions>;
            updated_at: Date;
        }[];
        effective: {
            org: import("../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
            fiscal: {
                [k: string]: import("../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
            };
            branch: {
                [k: string]: import("../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
            };
        };
    }>;
    reset(query: TicketScopeQueryDto, req: any): Promise<{
        defaults: import("../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
        presets: {
            full: import("../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
            short: import("../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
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
            options: Partial<import("../sales-orders/utils/pos-ticket-options.util").PosTicketOptions>;
            updated_at: Date;
        }[];
        effective: {
            org: import("../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
            fiscal: {
                [k: string]: import("../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
            };
            branch: {
                [k: string]: import("../sales-orders/utils/pos-ticket-options.util").PosTicketOptions;
            };
        };
    }>;
}
