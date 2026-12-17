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
