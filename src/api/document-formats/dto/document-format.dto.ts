import { IsObject, IsOptional, IsString, MaxLength } from 'class-validator';

export class SaveDocumentFormatDto {
  @IsString()
  @MaxLength(30)
  format: string;

  /** Se validan contra el catálogo; lo desconocido se descarta. */
  @IsOptional()
  @IsObject()
  options?: Record<string, unknown>;
}
