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
exports.SalesOrderAssistantService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const crypto_1 = require("crypto");
const typeorm_2 = require("typeorm");
const ai_client_service_1 = require("./ai-client.service");
const order_match_util_1 = require("../utils/order-match.util");
const sales_order_assistant_prompts_1 = require("../utils/sales-order-assistant.prompts");
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGES = 6;
const MAX_OPTIONS = 5;
const MAX_LINES = 120;
let SalesOrderAssistantService = class SalesOrderAssistantService {
    ai;
    dataSource;
    constructor(ai, dataSource) {
        this.ai = ai;
        this.dataSource = dataSource;
    }
    async turn(tenantId, input, files = []) {
        const images = this.validateImages(files);
        if (!input.message.trim() && !images.length) {
            throw new common_1.BadRequestException('Escribe qué necesitas o sube una captura del pedido.');
        }
        const customer = input.customer_id ? await this.loadCustomer(tenantId, input.customer_id) : null;
        const extracted = await this.ai.structured(tenantId, {
            system: sales_order_assistant_prompts_1.ASSISTANT_SYSTEM,
            content: [
                ...images.map((image) => ({ type: 'image', mediaType: image.mediaType, data: image.data })),
                { type: 'text', text: this.turnText(input, customer) },
            ],
            schema: sales_order_assistant_prompts_1.ASSISTANT_EXTRACT_SCHEMA,
            maxTokens: 16000,
            refusalMessage: 'La IA no pudo leer este pedido. Intenta con otra captura o escríbelo.',
        });
        const rawLines = (Array.isArray(extracted?.lines) ? extracted.lines : [])
            .filter((line) => String(line?.ref ?? '').trim())
            .slice(0, MAX_LINES);
        const customerResult = customer
            ? { status: 'found', hint: null, selected: customer, options: [] }
            : await this.resolveCustomer(tenantId, extracted?.customer_hint ?? null);
        const customerId = customerResult.status === 'found' ? customerResult.selected?.id ?? null : null;
        const lines = await this.resolveLines(tenantId, customerId, rawLines, input.lines);
        return {
            reply: String(extracted?.reply ?? '').trim() || 'Listo, revisa la tabla.',
            customer: customerResult,
            lines,
        };
    }
    async learn(tenantId, customerId, items) {
        const clean = items
            .map((item) => ({ key: (0, order_match_util_1.refKey)(item.ref), ref: String(item.ref ?? '').trim().slice(0, 255), product_id: String(item.product_id ?? '') }))
            .filter((item) => item.key && item.product_id);
        if (!clean.length)
            return { saved: 0 };
        const ids = Array.from(new Set(clean.map((item) => item.product_id)));
        const valid = await this.dataSource.query(`SELECT id FROM products WHERE tenant_id = ? AND id IN (?)`, [tenantId, ids]);
        const validIds = new Set(valid.map((row) => row.id));
        let saved = 0;
        for (const item of clean) {
            if (!validIds.has(item.product_id))
                continue;
            await this.dataSource.query(`INSERT INTO ai_order_aliases (id, tenant_id, customer_id, ref_key, ref_text, product_id, uses)
         VALUES (?, ?, ?, ?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE product_id = VALUES(product_id), ref_text = VALUES(ref_text), uses = uses + 1`, [(0, crypto_1.randomUUID)(), tenantId, customerId ?? '', item.key, item.ref, item.product_id]);
            saved += 1;
        }
        return { saved };
    }
    async searchProducts(tenantId, search) {
        const term = String(search ?? '').trim();
        if (term.length < 2)
            return [];
        const rows = await this.findProductRows(tenantId, term, 60);
        return rows
            .map((row) => ({ row, score: (0, order_match_util_1.matchScore)(term, row) }))
            .sort((a, b) => b.score - a.score || a.row.name.localeCompare(b.row.name, 'es'))
            .slice(0, 20)
            .map(({ row, score }) => ({ id: row.id, name: row.name, sku: row.sku, score }));
    }
    async loadCustomer(tenantId, customerId) {
        const rows = await this.dataSource.query(`SELECT id, name, lastname, company_name FROM customers WHERE tenant_id = ? AND id = ? LIMIT 1`, [tenantId, customerId]);
        if (!rows.length)
            throw new common_1.NotFoundException('Cliente no encontrado');
        return { id: String(rows[0].id), name: customerName(rows[0]) };
    }
    async resolveCustomer(tenantId, hint) {
        const text = String(hint ?? '').trim();
        if (!text)
            return { status: 'missing', hint: null, selected: null, options: [] };
        const tokens = (0, order_match_util_1.searchTokens)(text).slice(0, 4);
        if (!tokens.length)
            return { status: 'not_found', hint: text, selected: null, options: [] };
        const likes = tokens.map(() => `(name LIKE ? OR lastname LIKE ? OR company_name LIKE ? OR fiscal_razon_social LIKE ?)`);
        const params = tokens.flatMap((token) => Array(4).fill(`%${token}%`));
        const rows = await this.dataSource.query(`SELECT id, name, lastname, company_name, fiscal_razon_social FROM customers
       WHERE tenant_id = ? AND (${likes.join(' OR ')}) LIMIT 60`, [tenantId, ...params]);
        const scored = rows
            .map((row) => {
            const name = customerName(row);
            const score = Math.max((0, order_match_util_1.matchScore)(text, { name }), (0, order_match_util_1.matchScore)(text, { name: String(row.fiscal_razon_social ?? '') }));
            return { customer: { id: String(row.id), name }, score };
        })
            .filter((item) => item.score >= 0.34)
            .sort((a, b) => b.score - a.score)
            .slice(0, MAX_OPTIONS);
        const decision = (0, order_match_util_1.obviousMatch)(scored.map((item) => item.score));
        if (decision === 'found')
            return { status: 'found', hint: text, selected: scored[0].customer, options: [] };
        if (!scored.length)
            return { status: 'not_found', hint: text, selected: null, options: [] };
        return { status: 'ambiguous', hint: text, selected: null, options: scored.map((item) => item.customer) };
    }
    async resolveLines(tenantId, customerId, rawLines, previous) {
        const chosen = new Map();
        for (const line of previous ?? []) {
            if (line?.product_id && line.ref)
                chosen.set((0, order_match_util_1.refKey)(line.ref), String(line.product_id));
        }
        const keys = rawLines.map((line) => (0, order_match_util_1.refKey)(line.ref));
        const aliases = await this.loadAliases(tenantId, customerId, keys);
        const fixedIds = Array.from(new Set([...keys.map((key) => chosen.get(key) ?? aliases.get(key)).filter(Boolean)]));
        const fixedProducts = await this.loadProducts(tenantId, fixedIds);
        const lines = [];
        const pending = [];
        for (const [index, raw] of rawLines.entries()) {
            const base = {
                ref: String(raw.ref).trim().slice(0, 255),
                quantity: typeof raw.quantity === 'number' && Number.isFinite(raw.quantity) ? raw.quantity : null,
                unit: raw.unit ? String(raw.unit).trim().slice(0, 40) : null,
                note: raw.note ? String(raw.note).trim().slice(0, 300) : null,
            };
            const key = keys[index];
            const userPick = chosen.get(key);
            const learned = aliases.get(key);
            const fixedId = userPick ?? learned;
            const fixed = fixedId ? fixedProducts.get(fixedId) : undefined;
            if (fixed) {
                lines.push({ ...base, status: 'found', source: userPick ? 'user' : 'learned', product: fixed, options: [] });
                continue;
            }
            const rows = await this.findProductRows(tenantId, base.ref, 80);
            const candidates = rows
                .map((row) => ({ id: row.id, name: row.name, sku: row.sku, score: (0, order_match_util_1.matchScore)(base.ref, row) }))
                .filter((item) => item.score >= 0.34)
                .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'es'))
                .slice(0, MAX_OPTIONS);
            const decision = (0, order_match_util_1.obviousMatch)(candidates.map((item) => item.score));
            if (decision === 'found') {
                lines.push({ ...base, status: 'found', source: 'catalog', product: candidates[0], options: candidates.slice(1) });
            }
            else if (decision === 'not_found') {
                lines.push({ ...base, status: 'not_found', source: null, product: null, options: [] });
            }
            else {
                lines.push({ ...base, status: 'ambiguous', source: null, product: null, options: candidates });
                pending.push({ index: lines.length - 1, candidates });
            }
        }
        if (pending.length)
            await this.breakTies(tenantId, lines, pending);
        return lines;
    }
    async breakTies(tenantId, lines, pending) {
        const listing = pending
            .map((item, position) => {
            const options = item.candidates.map((candidate, i) => `   ${i + 1}. ${candidate.name}${candidate.sku ? ` [${candidate.sku}]` : ''}`).join('\n');
            const line = lines[item.index];
            return `#${position} Pedido: "${line.ref}"${line.unit ? ` (${line.unit})` : ''}\n${options}`;
        })
            .join('\n\n');
        let result = null;
        try {
            result = await this.ai.structured(tenantId, {
                system: sales_order_assistant_prompts_1.ASSISTANT_RESOLVE_SYSTEM,
                content: [{ type: 'text', text: listing }],
                schema: sales_order_assistant_prompts_1.ASSISTANT_RESOLVE_SCHEMA,
                maxTokens: 4000,
            });
        }
        catch {
            return;
        }
        for (const decision of result?.decisions ?? []) {
            const item = pending[decision.index];
            if (!item)
                continue;
            const line = lines[item.index];
            const choice = decision.choice != null ? item.candidates[decision.choice - 1] : undefined;
            if (choice && !decision.ambiguous) {
                line.status = 'found';
                line.source = 'ai';
                line.product = choice;
                line.options = item.candidates.filter((candidate) => candidate.id !== choice.id);
            }
            else if (choice) {
                line.options = [choice, ...item.candidates.filter((candidate) => candidate.id !== choice.id)];
            }
            else if (!decision.ambiguous) {
                line.status = 'not_found';
            }
        }
    }
    async findProductRows(tenantId, ref, limit) {
        const raw = String(ref ?? '').trim();
        const tokens = (0, order_match_util_1.searchTokens)(raw)
            .map((token) => (token.length > 4 && token.endsWith('s') ? token.slice(0, -1) : token))
            .slice(0, 5);
        const conditions = ['sku = ?', 'external_sku = ?', ...tokens.map(() => 'name LIKE ?')];
        const params = [raw, raw, ...tokens.map((token) => `%${token}%`)];
        return this.dataSource.query(`SELECT id, name, sku, external_sku FROM products
       WHERE tenant_id = ? AND is_active = 1 AND (${conditions.join(' OR ')})
       ORDER BY name LIMIT ${Number(limit) || 40}`, [tenantId, ...params]);
    }
    async loadProducts(tenantId, ids) {
        if (!ids.length)
            return new Map();
        const rows = await this.dataSource.query(`SELECT id, name, sku, external_sku FROM products WHERE tenant_id = ? AND is_active = 1 AND id IN (?)`, [tenantId, ids]);
        return new Map(rows.map((row) => [row.id, { id: row.id, name: row.name, sku: row.sku }]));
    }
    async loadAliases(tenantId, customerId, keys) {
        const unique = Array.from(new Set(keys.filter(Boolean)));
        if (!unique.length)
            return new Map();
        const rows = await this.dataSource.query(`SELECT ref_key, product_id, customer_id FROM ai_order_aliases
       WHERE tenant_id = ? AND customer_id IN (?) AND ref_key IN (?)`, [tenantId, customerId ? [customerId, ''] : [''], unique]);
        const map = new Map();
        for (const row of rows.sort((a, b) => (a.customer_id === '' ? 1 : 0) - (b.customer_id === '' ? 1 : 0))) {
            if (!map.has(row.ref_key))
                map.set(row.ref_key, row.product_id);
        }
        return map;
    }
    validateImages(files) {
        if (files.length > MAX_IMAGES)
            throw new common_1.BadRequestException(`Sube máximo ${MAX_IMAGES} imágenes por mensaje.`);
        return files.map((file) => {
            if (!ALLOWED_TYPES.includes(file.mimetype)) {
                throw new common_1.BadRequestException('Solo se aceptan imágenes JPG, PNG, WEBP o GIF.');
            }
            if (file.size > MAX_IMAGE_BYTES)
                throw new common_1.BadRequestException('Cada imagen debe pesar menos de 5 MB.');
            return { mediaType: file.mimetype, data: file.buffer.toString('base64') };
        });
    }
    turnText(input, customer) {
        const history = (input.history ?? [])
            .slice(-12)
            .map((item) => `${item.role === 'user' ? 'Usuario' : 'Asistente'}: ${String(item.text ?? '').slice(0, 1500)}`)
            .join('\n');
        const draft = (input.lines ?? []).slice(0, MAX_LINES).map((line) => ({
            ref: line.ref,
            quantity: line.quantity,
            unit: line.unit,
        }));
        return [
            customer ? `Cliente ya elegido: ${customer.name}` : 'Cliente: aún no elegido.',
            history ? `Conversación hasta ahora:\n${history}` : '',
            `Pedido actual (renglones): ${JSON.stringify(draft)}`,
            `Mensaje nuevo del usuario: ${input.message.trim() || '(solo envió imágenes)'}`,
        ]
            .filter(Boolean)
            .join('\n\n');
    }
};
exports.SalesOrderAssistantService = SalesOrderAssistantService;
exports.SalesOrderAssistantService = SalesOrderAssistantService = __decorate([
    (0, common_1.Injectable)(),
    __param(1, (0, typeorm_1.InjectDataSource)()),
    __metadata("design:paramtypes", [ai_client_service_1.AiClientService,
        typeorm_2.DataSource])
], SalesOrderAssistantService);
function customerName(row) {
    const company = String(row.company_name ?? '').trim();
    if (company)
        return company;
    return [row.name, row.lastname].map((part) => String(part ?? '').trim()).filter(Boolean).join(' ') || 'Cliente';
}
//# sourceMappingURL=sales-order-assistant.service.js.map