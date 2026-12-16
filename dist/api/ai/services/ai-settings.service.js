"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiSettingsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const third_party_config_entity_1 = require("../../../entities/integrations/third-party-config.entity");
const ai_constants_1 = require("../ai.constants");
const ai_secret_cipher_service_1 = require("./ai-secret-cipher.service");
let AiSettingsService = class AiSettingsService {
    configs;
    cipher;
    constructor(configs, cipher) {
        this.configs = configs;
        this.cipher = cipher;
    }
    async get(tenantId) {
        const row = await this.findRow(tenantId);
        const provider = (0, ai_constants_1.findAiProvider)(row?.provider);
        return {
            provider: row?.provider ?? null,
            model: row ? this.modelOf(row) : null,
            is_enabled: row?.is_enabled ?? false,
            has_key: !!row?.encrypted_api_key,
            key_hint: row ? (row.metadata?.key_hint ?? null) : null,
            last_tested_at: row?.last_tested_at ?? null,
            updated_at: row?.updated_at ?? null,
            provider_label: provider?.label ?? null,
            providers: ai_constants_1.AI_PROVIDERS,
            features: ai_constants_1.AI_FEATURES,
        };
    }
    async update(tenantId, userId, dto) {
        const provider = (0, ai_constants_1.findAiProvider)(dto.provider);
        if (!provider)
            throw new common_1.BadRequestException('Proveedor de IA no válido');
        const model = dto.model?.trim() || provider.default_model;
        if (!provider.models.some((m) => m.id === model)) {
            throw new common_1.BadRequestException('Modelo no válido para este proveedor');
        }
        const apiKey = dto.api_key?.trim() ?? '';
        let row = await this.findRow(tenantId);
        if (row && row.provider !== provider.code) {
            await this.configs.delete({ id: row.id, tenant_id: tenantId });
            row = null;
        }
        if (!row && !apiKey) {
            throw new common_1.BadRequestException('Escribe la API key del proveedor');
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
            row.last_tested_at = null;
        }
        row.metadata = {
            ...(row.metadata ?? {}),
            category: ai_constants_1.AI_CONFIG_CATEGORY,
            model,
            key_hint: apiKey ? `…${apiKey.slice(-4)}` : (row.metadata?.key_hint ?? null),
        };
        if (dto.is_enabled !== undefined)
            row.is_enabled = dto.is_enabled;
        row.updated_by = userId ?? undefined;
        await this.configs.save(row);
        return this.get(tenantId);
    }
    async remove(tenantId) {
        const row = await this.findRow(tenantId);
        if (row)
            await this.configs.delete({ id: row.id, tenant_id: tenantId });
        return this.get(tenantId);
    }
    async markTested(tenantId) {
        const row = await this.findRow(tenantId);
        if (!row)
            return;
        row.last_tested_at = new Date();
        await this.configs.save(row);
    }
    async requireActive(tenantId) {
        const row = await this.findRow(tenantId);
        if (!row || !row.encrypted_api_key) {
            throw new common_1.BadRequestException('Tu empresa no tiene IA configurada. Agrega la llave en Configuración › Inteligencia artificial.');
        }
        if (!row.is_enabled) {
            throw new common_1.BadRequestException('La IA está apagada en Configuración › Inteligencia artificial.');
        }
        return { provider: row.provider, model: this.modelOf(row), apiKey: this.cipher.decrypt(row.encrypted_api_key) };
    }
    modelOf(row) {
        const provider = (0, ai_constants_1.findAiProvider)(row.provider);
        const model = row.metadata?.model;
        return provider?.models.some((m) => m.id === model) ? model : (provider?.default_model ?? model);
    }
    async findRow(tenantId) {
        const rows = await this.configs.find({ where: { tenant_id: tenantId }, order: { updated_at: 'DESC' } });
        return (rows.find((row) => row.metadata?.category === ai_constants_1.AI_CONFIG_CATEGORY && (0, ai_constants_1.findAiProvider)(row.provider)) ?? null);
    }
};
exports.AiSettingsService = AiSettingsService;
exports.AiSettingsService = AiSettingsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(third_party_config_entity_1.ThirdPartyConfig)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        ai_secret_cipher_service_1.AiSecretCipherService])
], AiSettingsService);
//# sourceMappingURL=ai-settings.service.js.map