import { IsBoolean, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { AI_PROVIDERS } from '../ai.constants';

export class UpdateAiSettingsDto {
  @IsIn(AI_PROVIDERS.map((provider) => provider.code), { message: 'Proveedor de IA no válido' })
  provider: string;

  /** Vacío = conservar la llave guardada. */
  @IsOptional()
  @IsString()
  @MaxLength(500)
  api_key?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  model?: string;

  @IsOptional()
  @IsBoolean()
  is_enabled?: boolean;
}
