import { PartialType } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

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

  @IsOptional()
  @IsInt()
  @Min(-12)
  @Max(14)
  timezone_offset?: number;
}

export class UpdateAttendanceDeviceDto extends PartialType(CreateAttendanceDeviceDto) {
  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}
