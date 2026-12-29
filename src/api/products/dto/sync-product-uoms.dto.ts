import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsNumber,
  IsOptional,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';

/** Una fila de la tabla "Unidades" del producto. Sin `id` = unidad nueva. */
export class SyncProductUoMItemDto {
  @ApiPropertyOptional({ description: 'product_uoms.id; vacío para una unidad nueva' })
  @IsOptional()
  @IsUUID()
  id?: string | null;

  @ApiProperty({ description: 'uom_catalog.id' })
  @IsUUID()
  uom_catalog_id: string;

  @ApiProperty({ example: 9.4, description: 'Cuántas unidades base contiene (hasta 4 decimales). La base siempre es 1.' })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0.0001)
  factor: number;

  @ApiProperty()
  @IsBoolean()
  is_base: boolean;

  @ApiPropertyOptional({
    description: 'Unidad padre: uom_catalog.id (o product_uoms.id de otra fila guardada del producto).',
  })
  @IsOptional()
  @IsUUID()
  parent_uom_id?: string | null;
}

/** Guarda todas las unidades del producto en una sola transacción (PRD-05). No borra filas omitidas. */
export class SyncProductUoMsDto {
  @ApiProperty({ type: [SyncProductUoMItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => SyncProductUoMItemDto)
  uoms: SyncProductUoMItemDto[];
}
