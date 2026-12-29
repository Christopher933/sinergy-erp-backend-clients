import type { EntityManager } from 'typeorm';
export declare function openTripBlock(manager: Pick<EntityManager, 'query'>, tenantId: string, orderId: string, orderFolio: string): Promise<string | null>;
export declare function removeFromOpenTrips(manager: Pick<EntityManager, 'query'>, tenantId: string, orderId: string, orderFolio: string): Promise<void>;
