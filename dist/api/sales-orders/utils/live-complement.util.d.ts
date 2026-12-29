import type { EntityManager } from 'typeorm';
export declare function liveComplementFolio(manager: Pick<EntityManager, 'query'>, tenantId: string, target: {
    payment_id: string;
    sales_order_id: string;
} | {
    invoice_id: string;
}): Promise<string | null>;
