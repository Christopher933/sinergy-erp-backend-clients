import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsUUID,
  Matches,
} from 'class-validator';

export class InvoiceRemissionsDto {
  /** Sucursal con la que se factura; las órdenes pueden ser de otras con el mismo RFC. */
  @Type(() => Number)
  @IsInt()
  customer_id: number;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  order_ids: string[];

  @Matches(/^[A-Z]{1,2}\d{2}$/)
  uso_cfdi: string;

  /** PUE: se paga hoy. PPD: se paga después y lleva complemento. */
  @IsIn(['PUE', 'PPD'])
  metodo_pago: 'PUE' | 'PPD';

  /** Clave SAT; con PPD siempre es 99. */
  @IsOptional()
  @Matches(/^\d{2}$/)
  forma_pago?: string;

  /** Régimen del cliente; si se omite se usa el guardado. */
  @IsOptional()
  @Matches(/^\d{3}$/)
  regimen_fiscal?: string;
}
