import type { Truck } from '../../../entities/logistics/truck.entity';
export declare function isExternalTruck(truck: Pick<Truck, 'is_external'> | null | undefined): boolean;
