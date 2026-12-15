import { PartialType } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { ATTENDANCE_TIMEZONE_VALUES } from '../attendance-timezone.util';

export class CreateAttendanceDeviceDto {
  // Número de serie del reloj (Menú › Info. del sistema › Info. del dispositivo).
  @IsString()
  @Matches(/^[A-Za-z0-9-]{4,50}$/, { message: 'Número de serie inválido' })
  serial_number: string;

  @IsString()
  @MaxLength(120)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  location?: string | null;

  // Zona horaria del reloj (lista cerrada de zonas de México).
  @IsOptional()
  @IsIn(ATTENDANCE_TIMEZONE_VALUES, { message: 'Zona horaria inválida' })
  timezone?: string;
}

export class UpdateAttendanceDeviceDto extends PartialType(CreateAttendanceDeviceDto) {
  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}
