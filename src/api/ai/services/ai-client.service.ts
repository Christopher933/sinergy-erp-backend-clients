import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import type Anthropic from '@anthropic-ai/sdk';
import { ActiveAiConfig, AiSettingsService } from './ai-settings.service';

export type AiImageMediaType = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif';

export interface AiImageExtractionRequest {
  imageBase64: string;
  mediaType: AiImageMediaType;
  instructions: string;
  /** JSON Schema de la respuesta (structured outputs). */
  schema: Record<string, unknown>;
}

/** Modelos con respaldo automático del servidor si el modelo principal rechaza la solicitud. */
const SERVER_FALLBACK_MODELS = new Set(['claude-opus-5-5', 'claude-sonnet-5-5']);

/**
 * Llama al proveedor de IA de la organización. Cada proveedor nuevo agrega su rama aquí.
 * El SDK se carga al usarse: si faltara en el servidor, falla solo la función de IA.
 */
@Injectable()
export class AiClientService {
  private readonly logger = new Logger(AiClientService.name);

  constructor(private readonly settings: AiSettingsService) {}

  /** Valida la llave y el acceso al modelo sin gastar tokens. */
  async testConnection(tenantId: string): Promise<{ ok: true; model: string }> {
    const config = await this.settings.requireActive(tenantId);
    if (config.provider !== 'anthropic') throw new BadRequestException('Proveedor de IA no soportado');
    const client = await this.anthropicClient(config);
    try {
      await client.models.retrieve(config.model);
    } catch (error) {
      throw await this.toUserError(error);
    }
    await this.settings.markTested(tenantId);
    return { ok: true, model: config.model };
  }

  /** Lee una imagen y devuelve el JSON que pide `schema`. */
  async extractFromImage<T>(tenantId: string, request: AiImageExtractionRequest): Promise<T> {
    const config = await this.settings.requireActive(tenantId);
    if (config.provider !== 'anthropic') throw new BadRequestException('Proveedor de IA no soportado');
    const client = await this.anthropicClient(config);
    const useFallback = SERVER_FALLBACK_MODELS.has(config.model);

    let response: Anthropic.Beta.BetaMessage;
    try {
      response = await client.beta.messages.create({
        model: config.model,
        max_tokens: 8000,
        ...(useFallback ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
        output_config: {
          effort: 'low',
          format: { type: 'json_schema', schema: request.schema },
        },
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                source: { type: 'base64', media_type: request.mediaType, data: request.imageBase64 },
              },
              { type: 'text', text: request.instructions },
            ],
          },
        ],
      });
    } catch (error) {
      throw await this.toUserError(error);
    }

    if (response.stop_reason === 'refusal') {
      throw new BadRequestException('La IA no pudo leer esta imagen. Llena los datos a mano.');
    }
    if (response.stop_reason === 'max_tokens') {
      throw new BadGatewayException('La IA no terminó de leer la imagen. Intenta otra vez.');
    }
    const text = response.content
      .filter((block): block is Anthropic.Beta.BetaTextBlock => block.type === 'text')
      .map((block) => block.text)
      .join('');
    try {
      return JSON.parse(text) as T;
    } catch {
      this.logger.warn(`Respuesta de IA no es JSON (stop_reason=${response.stop_reason})`);
      throw new BadGatewayException('La IA respondió algo que no se pudo leer. Intenta otra vez.');
    }
  }

  private async anthropicClient(config: ActiveAiConfig): Promise<Anthropic> {
    const sdk = await this.loadSdk();
    return new sdk.default({ apiKey: config.apiKey, maxRetries: 2, timeout: 90_000 });
  }

  private async loadSdk(): Promise<{ default: typeof Anthropic }> {
    try {
      // require al usarse (no import estático): si el paquete faltara, el servidor arranca igual.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      return require('@anthropic-ai/sdk') as { default: typeof Anthropic };
    } catch {
      throw new ServiceUnavailableException('La IA no está disponible en el servidor. Avisa a soporte.');
    }
  }

  /** Errores del proveedor → mensajes para el usuario (sin exponer la llave). */
  private async toUserError(error: unknown): Promise<Error> {
    const sdk = await this.loadSdk();
    const Sdk = sdk.default;
    if (error instanceof Sdk.AuthenticationError) {
      return new BadRequestException('La API key de IA no es válida. Revísala en Configuración › Inteligencia artificial.');
    }
    if (error instanceof Sdk.PermissionDeniedError) {
      return new BadRequestException('La API key no tiene permiso para usar este modelo.');
    }
    if (error instanceof Sdk.NotFoundError) {
      return new BadRequestException('El modelo de IA elegido no está disponible para esta llave.');
    }
    if (error instanceof Sdk.RateLimitError) {
      return new ServiceUnavailableException('La IA está ocupada o se acabó el saldo de la cuenta. Intenta en un momento.');
    }
    if (error instanceof Sdk.BadRequestError) {
      const message = String((error as { message?: string }).message ?? '');
      if (/credit|balance|billing/i.test(message)) {
        return new BadRequestException('La cuenta de IA no tiene saldo. Recárgala en console.anthropic.com.');
      }
      this.logger.warn(`Solicitud a IA rechazada: ${message}`);
      return new BadRequestException('La IA no aceptó la imagen. Toma otra foto (JPG o PNG, menos de 5 MB).');
    }
    if (error instanceof Sdk.APIConnectionError) {
      return new ServiceUnavailableException('No se pudo conectar con la IA. Intenta otra vez.');
    }
    if (error instanceof Sdk.APIError) {
      this.logger.warn(`Error de IA ${error.status}: ${error.message}`);
      return new BadGatewayException('La IA tuvo un error. Intenta otra vez.');
    }
    return error instanceof Error ? error : new BadGatewayException('La IA tuvo un error. Intenta otra vez.');
  }
}
