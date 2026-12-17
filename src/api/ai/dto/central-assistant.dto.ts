import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

/** Asistente IA: mensaje del chat (multipart: también `files`). */
export class CentralAssistantTurnDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  message?: string;

  @ApiProperty({ required: false, description: 'JSON: [{ role: "user" | "assistant", text }]' })
  @IsOptional()
  @IsString()
  @MaxLength(60000)
  history?: string;
}

/** Asistente IA: envío por WhatsApp desde la tarjeta (multipart: `file` opcional, imagen o PDF). */
export class AssistantWhatsappSendDto {
  @ApiProperty({ description: 'Número a 10 dígitos o con lada de país' })
  @IsString()
  @MaxLength(32)
  phone: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(36)
  customer_id?: string;

  @ApiProperty({ required: false, description: '"true" para guardar el número en el cliente' })
  @IsOptional()
  @IsString()
  @MaxLength(5)
  save_phone?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  message?: string;
}
