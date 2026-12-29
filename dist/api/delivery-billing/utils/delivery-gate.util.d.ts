import type { EntityManager } from 'typeorm';
import type { ControlDeskSettings } from '../../realtime/control-desk-settings.service';
type Rules = Pick<ControlDeskSettings, 'billing_before_departure' | 'cash_return' | 'credit_hold'>;
export interface DepartureDocuments {
    total: number;
    ready: number;
    missing: string[];
}
export declare function departureDocuments(manager: Pick<EntityManager, 'query'>, rules: Rules, tenantId: string, shippingId: string): Promise<DepartureDocuments | null>;
export declare function assertReadyToDepart(manager: Pick<EntityManager, 'query'>, rules: Rules, tenantId: string, shippingId: string): Promise<void>;
export declare function assertCashReturned(rules: Rules, shipping: {
    cash_closed_at?: Date | null;
}): void;
export declare function syncShippingDocuments(manager: Pick<EntityManager, 'query'>, tenantId: string, shippingId: string): Promise<void>;
export {};
