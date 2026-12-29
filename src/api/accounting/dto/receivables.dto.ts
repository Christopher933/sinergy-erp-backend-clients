import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PosSalePaymentMethod } from '../../../entities/pos/pos-sale-payment-method.enum';

const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const DAY_MESSAGE = 'La fecha debe venir como AAAA-MM-DD.';
const upper = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim().toUpperCase() : value);
const trimmed = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const flag = ({ value }: { value: unknown }) => value === true || value === 'true' || value === '1';

export class QueryReceivablesDto {
  @IsOptional()
  @IsUUID()
  fiscal_configuration_id?: string;

  /** Fecha de corte; hoy si se omite. */
  @IsOptional()
  @Matches(DAY, { message: DAY_MESSAGE })
  cut_date?: string;

  /** Cada cuántos días se agrupan los saldos. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(90)
  bucket_days?: number;

  @IsOptional()
  @IsIn(['all', 'overdue', 'upcoming'])
  status?: 'all' | 'overdue' | 'upcoming';

  @IsOptional()
  @IsIn(['all', 'credit', 'cash'])
  sale_type?: 'all' | 'credit' | 'cash';

  /** Id del usuario o `none` (sin agente). */
  @IsOptional()
  @IsString()
  @MaxLength(36)
  agent?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  search?: string;
}

export class QueryPaymentApplicationDto {
  /** Cobranza solo ve facturas; las remisiones se facturan en su propia sección. */
  @IsOptional()
  @IsIn(['invoice', 'remission'])
  kind?: 'invoice' | 'remission';

  @IsOptional()
  @IsUUID()
  fiscal_configuration_id?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  search?: string;
}

export class ExportReceivablesDto extends QueryReceivablesDto {
  @IsOptional()
  @IsIn(['company', 'branch', 'document'])
  detail?: 'company' | 'branch' | 'document';
}

export class QueryStatementDto {
  /** Omitido: todos los clientes (solo en Excel). */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  customer_id?: number;

  /** `company`: todas las sucursales de la razón social. */
  @IsOptional()
  @IsIn(['company', 'branch'])
  scope?: 'company' | 'branch';

  @IsOptional()
  @IsUUID()
  fiscal_configuration_id?: string;

  @IsOptional()
  @Matches(DAY, { message: DAY_MESSAGE })
  date_from?: string;

  @IsOptional()
  @Matches(DAY, { message: DAY_MESSAGE })
  date_to?: string;

  @IsOptional()
  @Transform(flag)
  @IsBoolean()
  only_pending?: boolean;
}

export class QueryReceivablePaymentsDto {
  @Matches(DAY, { message: DAY_MESSAGE })
  date_from: string;

  @Matches(DAY, { message: DAY_MESSAGE })
  date_to: string;

  @IsOptional()
  @IsUUID()
  fiscal_configuration_id?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  search?: string;
}

/** Complementos de pago (CEP) por fecha de emisión. */
export class QueryComplementsDto extends QueryReceivablePaymentsDto {
  @IsOptional()
  @IsIn(['live', 'cancelled'])
  state?: 'live' | 'cancelled';
}

export class DownloadComplementsDto extends QueryComplementsDto {
  /** `all`: PDF, XML y la relación en Excel. */
  @IsIn(['all', 'pdf', 'xml', 'excel'])
  content: 'all' | 'pdf' | 'xml' | 'excel';

  /** Solo estos; vacío = todos los del periodo. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(1000)
  @IsUUID('all', { each: true })
  ids?: string[];
}

export class CreateReceivablePaymentDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(200)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  order_ids: string[];

  /** Lo que se aplica a cada venta, en el orden de `order_ids`; debe sumar `amount`. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(200)
  @IsNumber({ maxDecimalPlaces: 2 }, { each: true })
  @Min(0.01, { each: true })
  amounts?: number[];

  /** Sin `amounts`, si es menos que el saldo cubre primero las que vencen antes. */
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount: number;

  @IsIn([PosSalePaymentMethod.TRANSFER, PosSalePaymentMethod.CASH, PosSalePaymentMethod.CHECK, PosSalePaymentMethod.CARD])
  payment_method: PosSalePaymentMethod.TRANSFER | PosSalePaymentMethod.CASH | PosSalePaymentMethod.CHECK | PosSalePaymentMethod.CARD;

  @Matches(DAY, { message: DAY_MESSAGE })
  payment_date: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  reference_number?: string;

  @IsOptional()
  @IsUUID()
  bank_account_id?: string;

  /** Saldo que veía quien cobra: si cambió, se rechaza (evita cobrar dos veces). */
  @IsNumber()
  expected_pending: number;
}

export class AssignCollectionAgentDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(1000)
  @ArrayUnique()
  @IsInt({ each: true })
  customer_ids: number[];

  /** `null` quita el agente. */
  @IsOptional()
  @IsUUID()
  user_id?: string | null;
}

export class SaveBankAccountDto {
  @IsUUID()
  fiscal_configuration_id: string;

  @Transform(trimmed)
  @Matches(/\S/, { message: 'Escribe un nombre para la cuenta.' })
  @MaxLength(80)
  name: string;

  @Transform(trimmed)
  @Matches(/\S/, { message: 'Escribe el banco.' })
  @MaxLength(80)
  bank_name: string;

  @Transform(upper)
  @Matches(/^[A-ZÑ&]{3}\d{6}[A-Z\d]{3}$/, { message: 'El RFC del banco no es válido.' })
  bank_rfc: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.replace(/\s/g, '') : value))
  @Matches(/^(\d{10}|\d{18})$/, { message: 'Escribe la CLABE (18 dígitos) o el número de cuenta (10 dígitos).' })
  account_number: string;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}
