import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString, IsUUID, Matches, MaxLength, MinLength } from 'class-validator';

/**
 * Alta de chofer desde Logística. Crea un usuario que solo es chofer: rol "Chofer" (portal del chofer),
 * sin administrador, punto de venta, gerente ni empleado.
 */
export class CreateDriverDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  first_name: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  last_name?: string;

  @ApiProperty({ description: 'Correo con el que entra al portal del chofer' })
  @IsEmail({}, { message: 'Correo inválido' })
  email: string;

  @ApiProperty({ description: 'Contraseña para el portal del chofer' })
  @IsString()
  @MinLength(6, { message: 'La contraseña debe tener al menos 6 caracteres' })
  password: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @ApiProperty({ required: false, description: 'Sucursal donde sale a ruta' })
  @IsOptional()
  @IsUUID()
  billing_branch_id?: string;

  @ApiProperty({ description: 'Número de licencia federal (carta porte)' })
  @IsString()
  @IsNotEmpty({ message: 'La licencia es obligatoria' })
  @MaxLength(30)
  driver_license_number: string;

  @ApiProperty({ description: 'RFC del chofer (carta porte)' })
  @IsString()
  @Matches(/^[A-ZÑ&]{4}\d{6}[A-Z0-9]{3}$/i, { message: 'RFC de persona física inválido (13 caracteres)' })
  driver_rfc: string;
}
