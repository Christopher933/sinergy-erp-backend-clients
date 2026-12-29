import type { EntityManager } from 'typeorm';
import type { CreditHoldReason, CreditHoldStatus } from '../../../entities/customers/credit-hold.entity';
import type { ControlDeskSettings } from '../../realtime/control-desk-settings.service';
type Rules = Pick<ControlDeskSettings, 'credit_hold'>;
export interface CreditCheck {
    credit_enabled: boolean;
    overdue: number;
    used: number;
    limit: number;
}
export declare function creditHoldReasons(check: CreditCheck): CreditHoldReason[];
export declare function agreementCovers(agreement: {
    promised_date: string;
    max_debt: number | string;
} | null | undefined, debt: number, today: string): boolean;
export declare function decisionStands(status: CreditHoldStatus, decidedTotal: number, total: number): boolean;
export declare function assertCreditReleased(manager: Pick<EntityManager, 'query'>, rules: Rules, tenantId: string, target: {
    orderId: string;
} | {
    shippingId: string;
}): Promise<void>;
export interface OrderCreditHold {
    status: CreditHoldStatus;
    reasons: CreditHoldReason[];
    note: string | null;
}
export declare function loadCreditHolds(manager: Pick<EntityManager, 'query'>, rules: Rules, tenantId: string, orderIds: string[]): Promise<Map<string, OrderCreditHold>>;
export declare function splitReasons(reasons: string): CreditHoldReason[];
export {};
