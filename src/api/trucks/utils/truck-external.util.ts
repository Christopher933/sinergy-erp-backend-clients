import type { Truck } from '../../../entities/logistics/truck.entity';

/** Unidad de un transportista contratado: sin carta porte propia ni validación de ocupación. */
export function isExternalTruck(truck: Pick<Truck, 'is_external'> | null | undefined): boolean {
  return !!truck && (truck.is_external === true || (truck.is_external as unknown) === 1);
}
