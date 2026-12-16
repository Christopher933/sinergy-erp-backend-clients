import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ThirdPartyConfig } from '../../../entities/integrations/third-party-config.entity';
import { AI_CONFIG_CATEGORY, AI_FEATURES, AI_PROVIDERS, findAiProvider } from '../ai.constants';
import { UpdateAiSettingsDto } from '../dto/update-ai-settings.dto';
import { AiSecretCipherService } from './ai-secret-cipher.service';

/** Configuración lista para llamar al proveedor (con la llave ya descifrada). */
export interface ActiveAiConfig {
  provider: string;
  model: string;
  apiKey: string;
}

/**
 * Configuración › IA: un proveedor por organización, guardado en third_party_configs
 * (metadata.category = 'ai'). La llave nunca sale del servidor; la pantalla solo ve los últimos 4.
 */
@Injectable()
export class AiSettingsService {
  constructor(
    @InjectRepository(ThirdPartyConfig)
    private readonly configs: Repository<ThirdPartyConfig>,
    private readonly cipher: AiSecretCipherService,
  ) {}

  async get(tenantId: string) {
    const row = await this.findRow(tenantId);
    const provider = findAiProvider(row?.provider);
    return {
      provider: row?.provider ?? null,
      model: row ? this.modelOf(row) : null,
      is_enabled: row?.is_enabled ?? false,
      has_key: !!row?.encrypted_api_key,
      key_hint: row ? (row.metadata?.key_hint ?? null) : null,
      last_tested_at: row?.last_tested_at ?? null,
      updated_at: row?.updated_at ?? null,
      provider_label: provider?.label ?? null,
      providers: AI_PROVIDERS,
      features: AI_FEATURES,
    };
  }

  async update(tenantId: string, userId: string | null, dto: UpdateAiSettingsDto) {
    const provider = findAiProvider(dto.provider);
    if (!provider) throw new BadRequestException('Proveedor de IA no válido');
    const model = dto.model?.trim() || provider.default_model;
    if (!provider.models.some((m) => m.id === model)) {
      throw new BadRequestException('Modelo no válido para este proveedor');
    }
    const apiKey = dto.api_key?.trim() ?? '';

    let row = await this.findRow(tenantId);
    if (row && row.provider !== provider.code) {
      // Cambió de proveedor: la llave anterior ya no sirve.
      await this.configs.delete({ id: row.id, tenant_id: tenantId });
      row = null;
    }
    if (!row && !apiKey) {
      throw new BadRequestException('Escribe la API key del proveedor');
    }

    if (!row) {
      row = this.configs.create({
        tenant_id: tenantId,
        provider: provider.code,
        name: `IA · ${provider.label}`,
        encrypted_api_key: '',
        metadata: {},
        is_enabled: true,
        is_test_mode: false,
        created_by: userId ?? undefined,
      });
    }
    if (apiKey) {
      row.encrypted_api_key = this.cipher.encrypt(apiKey);
      row.last_tested_at = null as unknown as Date;
    }
    row.metadata = {
      ...(row.metadata ?? {}),
      category: AI_CONFIG_CATEGORY,
      model,
      key_hint: apiKey ? `…${apiKey.slice(-4)}` : (row.metadata?.key_hint ?? null),
    };
    if (dto.is_enabled !== undefined) row.is_enabled = dto.is_enabled;
    row.updated_by = userId ?? (undefined as unknown as string);
    await this.configs.save(row);
    return this.get(tenantId);
  }

  async remove(tenantId: string) {
    const row = await this.findRow(tenantId);
    if (row) await this.configs.delete({ id: row.id, tenant_id: tenantId });
    return this.get(tenantId);
  }

  async markTested(tenantId: string) {
    const row = await this.findRow(tenantId);
    if (!row) return;
    row.last_tested_at = new Date();
    await this.configs.save(row);
  }

  /** Para las funciones con IA: la configuración activa o un error claro para el usuario. */
  async requireActive(tenantId: string): Promise<ActiveAiConfig> {
    const row = await this.findRow(tenantId);
    if (!row || !row.encrypted_api_key) {
      throw new BadRequestException(
        'Tu empresa no tiene IA configurada. Agrega la llave en Configuración › Inteligencia artificial.',
      );
    }
    if (!row.is_enabled) {
      throw new BadRequestException('La IA está apagada en Configuración › Inteligencia artificial.');
    }
    return { provider: row.provider, model: this.modelOf(row), apiKey: this.cipher.decrypt(row.encrypted_api_key) };
  }

  private modelOf(row: ThirdPartyConfig): string {
    const provider = findAiProvider(row.provider);
    const model = row.metadata?.model;
    return provider?.models.some((m) => m.id === model) ? model : (provider?.default_model ?? model);
  }

  private async findRow(tenantId: string): Promise<ThirdPartyConfig | null> {
    const rows = await this.configs.find({ where: { tenant_id: tenantId }, order: { updated_at: 'DESC' } });
    return (
      rows.find((row) => row.metadata?.category === AI_CONFIG_CATEGORY && findAiProvider(row.provider)) ?? null
    );
  }
}
