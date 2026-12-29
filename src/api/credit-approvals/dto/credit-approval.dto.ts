import { Type } from 'class-transformer';
import { IsDateString, IsNotEmpty, IsNumber, IsOptional, IsString, Max, MaxLength, Min, ValidateIf } from 'class-validator';

export class ApproveCreditDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;

  /** Con fecha es un acuerdo de pago: cubre las demás órdenes de la razón social hasta ese día. */
  @IsOptional()
  @IsDateString({ strict: true })
  promised_date?: string;

  /** Adeudo máximo que cubre el acuerdo, en pesos. */
  @ValidateIf((dto: ApproveCreditDto) => !!dto.promised_date)
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(999_999_999)
  max_debt?: number;
}

export class RejectCreditDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  note: string;
}
