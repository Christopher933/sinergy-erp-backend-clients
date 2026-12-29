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
var LedgerAutomationService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.LedgerAutomationService = void 0;
exports.periodsToGenerate = periodsToGenerate;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
const typeorm_1 = require("typeorm");
const ledger_settings_entity_1 = require("../../../entities/general-ledger/ledger-settings.entity");
const ledger_entries_service_1 = require("./ledger-entries.service");
const GRACE_DAYS = 20;
function periodsToGenerate(today) {
    const [year, month, day] = today.split('-').map(Number);
    const previous = new Date(Date.UTC(year, month - 2, 1)).toISOString().slice(0, 7);
    return day <= GRACE_DAYS ? [previous, today.slice(0, 7)] : [today.slice(0, 7)];
}
let LedgerAutomationService = LedgerAutomationService_1 = class LedgerAutomationService {
    dataSource;
    entries;
    logger = new common_1.Logger(LedgerAutomationService_1.name);
    constructor(dataSource, entries) {
        this.dataSource = dataSource;
        this.entries = entries;
    }
    async nightly() {
        const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Tijuana' }).format(new Date());
        await this.run(today);
    }
    async run(today) {
        const list = await this.dataSource.getRepository(ledger_settings_entity_1.LedgerSettings).findBy({ auto_generate: true });
        for (const settings of list) {
            for (const period of periodsToGenerate(today)) {
                if (await this.skip(settings.fiscal_configuration_id, period))
                    continue;
                try {
                    await this.entries.generate(settings.tenant_id, null, {
                        fiscal_configuration_id: settings.fiscal_configuration_id,
                        period,
                    });
                }
                catch (error) {
                    this.logger.warn(`Borradores ${settings.fiscal_configuration_id} ${period}: ${error.message}`);
                }
            }
        }
    }
    async skip(fiscalId, period) {
        const [row] = await this.dataSource.query(`SELECT (SELECT COUNT(*) FROM gl_periods WHERE fiscal_configuration_id = ? AND period = ?) AS closed,
              (SELECT MIN(period) FROM gl_entries WHERE fiscal_configuration_id = ?) AS first_period,
              (SELECT DATE_FORMAT(created_at, '%Y-%m') FROM gl_settings WHERE fiscal_configuration_id = ?) AS started`, [fiscalId, period, fiscalId, fiscalId]);
        const first = [row.first_period, row.started].filter(Boolean).sort()[0] ?? period;
        return Number(row.closed) > 0 || period < first;
    }
};
exports.LedgerAutomationService = LedgerAutomationService;
__decorate([
    (0, schedule_1.Cron)('0 30 3 * * *', { timeZone: 'America/Tijuana' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], LedgerAutomationService.prototype, "nightly", null);
exports.LedgerAutomationService = LedgerAutomationService = LedgerAutomationService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        ledger_entries_service_1.LedgerEntriesService])
], LedgerAutomationService);
//# sourceMappingURL=ledger-automation.service.js.map