import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class UpdateSalesOrderStockPolicyDto {
  @ApiProperty({
    description:
      'Encendido: se pueden crear órdenes sin stock. Quedan «Creada» y el proceso «Surtir órdenes en espera» les aparta inventario al llegar.',
  })
  @IsBoolean()
  allow_out_of_stock: boolean;
}
