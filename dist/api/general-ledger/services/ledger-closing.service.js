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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LedgerClosingService = void 0;
const common_1 = require("@nestjs/common");
const jszip_1 = __importDefault(require("jszip"));
const typeorm_1 = require("typeorm");
const ledger_account_entity_1 = require("../../../entities/general-ledger/ledger-account.entity");
const ledger_entry_entity_1 = require("../../../entities/general-ledger/ledger-entry.entity");
const ledger_filing_entity_1 = require("../../../entities/general-ledger/ledger-filing.entity");
const ledger_settings_entity_1 = require("../../../entities/general-ledger/ledger-settings.entity");
const general_ledger_constants_1 = require("../general-ledger.constants");
const diot_util_1 = require("../utils/diot.util");
const ledger_postings_util_1 = require("../utils/ledger-postings.util");
const sat_files_util_1 = require("../utils/sat-files.util");
const tax_estimate_util_1 = require("../utils/tax-estimate.util");
const ledger_entries_service_1 = require("./ledger-entries.service");
const ledger_reports_service_1 = require("./ledger-reports.service");
const ledger_setup_service_1 = require("./ledger-setup.service");
const received_invoices_service_1 = require("./received-invoices.service");
const GENERAL_REGIME = '601';
const EMPTY_PROFILE = { profit_coefficient: null, tax_losses: 0, vat_credit: 0 };
let LedgerClosingService = class LedgerClosingService {
    dataSource;
    setup;
    entries;
    reports;
    received;
    constructor(dataSource, setup, entries, reports, received) {
        this.dataSource = dataSource;
        this.setup = setup;
        this.entries = entries;
        this.reports = reports;
        this.received = received;
    }
    async summary(tenantId, fiscalId, period) {
        const settings = await this.setup.requireSettings(tenantId, fiscalId);
        const fiscal = await this.setup.assertFiscal(tenantId, fiscalId);
        const year = Number(period.slice(0, 4));
        const [pending, trial, accounts, diot, taxes, months, filings, vatEntry, received, unlinkedVat] = await Promise.all([
            this.entries.pending(tenantId, fiscalId, period),
            this.trialBalance(tenantId, fiscalId, period, '1'),
            this.accounts(fiscalId),
            this.diot(fiscalId, period, ['posted', 'draft']),
            this.taxes(tenantId, settings, fiscal, period),
            this.reports.monthStatus({ fiscal_configuration_id: fiscalId, year }),
            this.dataSource.getRepository(ledger_filing_entity_1.LedgerFiling).find({
                where: { tenant_id: tenantId, fiscal_configuration_id: fiscalId },
                order: { period: 'DESC' },
            }),
            this.vatEntry(fiscalId, period),
            this.received.list(tenantId, fiscalId, period),
            this.unlinkedVat(settings, period),
        ]);
        const month = months[Number(period.slice(5)) - 1];
        const invalid = (0, sat_files_util_1.invalidSatAccounts)(accounts);
        const pendingDocuments = pending.rules.reduce((sum, rule) => sum + rule.documents, 0);
        const vatGap = (0, ledger_postings_util_1.round2)(taxes.vat.paid - diot.vat);
        const prior = trial.rows.find((row) => !row.account_id);
        const checks = [
            ...(received.length ? [receivedCheck(received)] : []),
            { key: 'pending', ok: !pendingDocuments, count: pendingDocuments },
            {
                key: 'issues',
                ok: !pending.issues.length,
                count: pending.issues.length,
                details: examples(pending.issues.map((issue) => `${issue.folio}: ${issue.reason}`)),
            },
            { key: 'drafts', ok: !month.drafts, count: month.drafts },
            {
                key: 'balanced',
                ok: trial.debit === trial.credit && trial.debit_balance === trial.credit_balance && !prior,
                amount: prior ? prior.closing : (0, ledger_postings_util_1.round2)(trial.debit - trial.credit),
                details: prior ? ['Falta traspasar a capital el resultado de años anteriores'] : undefined,
            },
            {
                key: 'sat_codes',
                ok: !invalid.length,
                count: invalid.length,
                details: examples(invalid.map((account) => `${account.code} ${account.name}`)),
            },
            {
                key: 'diot',
                ok: !diot.issues.length,
                count: diot.issues.length,
                details: examples(diot.issues.map((issue) => `${issue.name}: ${issue.reason}`)),
            },
            {
                key: 'vat_vendor',
                ok: Math.abs(vatGap) <= Math.max(1, diot.vendors.length),
                amount: vatGap,
                details: unlinkedVat,
            },
            { key: 'closed', ok: month.closed },
        ];
        return {
            period,
            closed: month.closed,
            drafts: month.drafts,
            vat_settled: !!vatEntry,
            checks,
            taxes,
            diot: { vendors: diot.vendors, issues: diot.issues.length },
            obligations: this.obligations(fiscal, period, accounts, filings),
        };
    }
    async saveProfile(tenantId, dto) {
        const settings = await this.setup.requireSettings(tenantId, dto.fiscal_configuration_id);
        const profile = {
            profit_coefficient: dto.profit_coefficient,
            tax_losses: dto.tax_losses,
            vat_credit: dto.vat_credit,
        };
        await this.dataSource
            .getRepository(ledger_settings_entity_1.LedgerSettings)
            .update(settings.id, { tax_profile: { ...(settings.tax_profile ?? {}), [dto.year]: profile } });
        return profile;
    }
    async saveFiling(tenantId, userId, dto) {
        await this.setup.requireSettings(tenantId, dto.fiscal_configuration_id);
        await this.dataSource.getRepository(ledger_filing_entity_1.LedgerFiling).upsert({
            tenant_id: tenantId,
            fiscal_configuration_id: dto.fiscal_configuration_id,
            period: dto.period,
            kind: dto.kind,
            filed_on: dto.filed_on,
            reference: dto.reference?.trim() || null,
            amount: dto.amount ?? null,
            filed_by: userId,
        }, ['fiscal_configuration_id', 'period', 'kind']);
    }
    async removeFiling(tenantId, fiscalId, period, kind) {
        await this.dataSource
            .getRepository(ledger_filing_entity_1.LedgerFiling)
            .delete({ tenant_id: tenantId, fiscal_configuration_id: fiscalId, period, kind });
    }
    async file(tenantId, dto) {
        await this.setup.requireSettings(tenantId, dto.fiscal_configuration_id);
        const fiscal = await this.setup.assertFiscal(tenantId, dto.fiscal_configuration_id);
        const scope = { rfc: fiscal.rfc.trim().toUpperCase(), period: dto.period };
        if (dto.kind !== 'catalog')
            await this.assertNoDrafts(dto.fiscal_configuration_id, dto.period);
        if (dto.kind === 'diot') {
            const diot = await this.diot(dto.fiscal_configuration_id, dto.period, ['posted']);
            if (!diot.vendors.length)
                throw new common_1.BadRequestException('Este mes no tiene pagos a proveedores con factura');
            return {
                buffer: Buffer.from((0, diot_util_1.diotText)(diot), 'utf8'),
                filename: `Operaciones_con_terceros_${scope.rfc}_${dto.period}.txt`,
                type: 'text/plain; charset=utf-8',
            };
        }
        const accounts = await this.accounts(dto.fiscal_configuration_id);
        const invalid = (0, sat_files_util_1.invalidSatAccounts)(accounts);
        if (invalid.length) {
            throw new common_1.BadRequestException(`Falta un código agrupador válido en ${invalid.length} cuentas: ${examples(invalid.map((account) => account.code)).join(', ')}`);
        }
        let xml;
        if (dto.kind === 'catalog') {
            xml = (0, sat_files_util_1.catalogXml)(scope, accounts);
        }
        else if (dto.kind === 'entries') {
            const number = (dto.request_number ?? '').trim().toUpperCase();
            const order = dto.request_type === 'AF' || dto.request_type === 'FC';
            if (!(order ? sat_files_util_1.REQUEST_NUMBER.order : sat_files_util_1.REQUEST_NUMBER.process).test(number)) {
                throw new common_1.BadRequestException(order
                    ? 'El número de orden lleva 3 letras, 7 números, diagonal y 2 números: ABC1234567/26'
                    : 'El número de trámite lleva 2 letras y 12 números: AB123456789012');
            }
            const entries = await this.satEntries(dto.fiscal_configuration_id, dto.period);
            if (!entries.length)
                throw new common_1.BadRequestException('Este mes no tiene pólizas contabilizadas');
            xml = (0, sat_files_util_1.entriesXml)(scope, { type: dto.request_type, number }, entries);
        }
        else {
            const trial = await this.trialBalance(tenantId, dto.fiscal_configuration_id, dto.period, '0');
            if (!trial.rows.length)
                throw new common_1.BadRequestException('Este mes no tiene saldos ni movimientos');
            xml = (0, sat_files_util_1.trialBalanceXml)(scope, trial.rows);
        }
        const name = (0, sat_files_util_1.satFileName)(scope, { catalog: 'CT', trial_balance: 'BN', entries: 'PL' }[dto.kind]);
        const zip = new jszip_1.default();
        zip.file(`${name}.xml`, xml);
        return {
            buffer: await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }),
            filename: `${name}.zip`,
            type: 'application/zip',
        };
    }
    async createVatEntry(tenantId, userId, fiscalId, period) {
        const settings = await this.setup.requireSettings(tenantId, fiscalId);
        if (await this.vatEntry(fiscalId, period))
            throw new common_1.BadRequestException('El mes ya tiene su póliza de IVA');
        await this.assertNoDrafts(fiscalId, period);
        const vat = await this.vatEstimate(tenantId, settings, period, '0');
        if (!vat.collected && !vat.paid)
            throw new common_1.BadRequestException('El mes no tiene IVA cobrado ni pagado');
        const [payable, credit] = await Promise.all([
            this.setup.ensureAccount(settings, '213-001'),
            this.setup.ensureAccount(settings, '113-001'),
        ]);
        const difference = (0, ledger_postings_util_1.round2)(vat.collected - vat.paid);
        const line = (account, debit, creditAmount) => ({
            account_id: account,
            debit: (0, ledger_postings_util_1.round2)(debit),
            credit: (0, ledger_postings_util_1.round2)(creditAmount),
            reference: `IVA ${period}`,
            description: null,
        });
        const lines = [
            line(settings.accounts.output_vat_collected, vat.collected, 0),
            line(settings.accounts.input_vat_paid, 0, vat.paid),
            line(credit, Math.max(0, -difference), vat.credit_used),
            line(payable, 0, vat.payable),
        ].filter((item) => item.debit || item.credit);
        const [year, month] = period.split('-').map(Number);
        const saved = await this.entries.save(tenantId, userId, {
            fiscal_configuration_id: fiscalId,
            type: 'journal',
            date: `${period}-${new Date(Date.UTC(year, month, 0)).getUTCDate()}`,
            concept: `IVA DEL MES ${period}`,
            lines,
        });
        await this.dataSource.getRepository(ledger_entry_entity_1.LedgerEntry).update(saved.id, { rule_key: general_ledger_constants_1.VAT_SETTLEMENT });
        return { id: saved.id };
    }
    vatEntry(fiscalId, period) {
        return this.dataSource.getRepository(ledger_entry_entity_1.LedgerEntry).findOneBy({
            fiscal_configuration_id: fiscalId,
            period,
            rule_key: general_ledger_constants_1.VAT_SETTLEMENT,
            status: (0, typeorm_1.Not)('cancelled'),
        });
    }
    async taxes(tenantId, settings, fiscal, period) {
        const fiscalId = settings.fiscal_configuration_id;
        const year = period.slice(0, 4);
        const profile = settings.tax_profile?.[year] ?? EMPTY_PROFILE;
        const general = String(fiscal.fiscal_regime ?? '').trim() === GENERAL_REGIME;
        const [vat, [income], [payments], withheld] = await Promise.all([
            this.vatEstimate(tenantId, settings, period, '1'),
            this.dataSource.query(`SELECT SUM(l.credit - l.debit) AS total
         FROM gl_entries e JOIN gl_entry_lines l ON l.entry_id = e.id JOIN gl_accounts a ON a.id = l.account_id
         WHERE e.fiscal_configuration_id = ? AND e.period BETWEEN ? AND ? AND e.status IN ('posted', 'draft')
           AND a.type = 'income' AND COALESCE(a.statement_section, '') <> 'returns'`, [fiscalId, `${year}-01`, period]),
            this.dataSource.query(`SELECT SUM(l.debit - l.credit) AS total
         FROM gl_entries e JOIN gl_entry_lines l ON l.entry_id = e.id JOIN gl_accounts a ON a.id = l.account_id
         WHERE e.fiscal_configuration_id = ? AND e.period BETWEEN ? AND ? AND e.status IN ('posted', 'draft')
           AND a.sat_code = '114.01'`, [fiscalId, `${year}-02`, period]),
            this.dataSource.query(`SELECT a.name, SUM(l.credit) AS amount
         FROM gl_entries e JOIN gl_entry_lines l ON l.entry_id = e.id JOIN gl_accounts a ON a.id = l.account_id
         WHERE e.fiscal_configuration_id = ? AND e.period = ? AND e.status IN ('posted', 'draft')
           AND (a.sat_code = '216' OR a.sat_code LIKE '216.%')
         GROUP BY a.id, a.name HAVING amount > 0 ORDER BY amount DESC`, [fiscalId, period]),
        ]);
        const nominal = (0, ledger_postings_util_1.round2)(Number(income.total ?? 0));
        const withholdings = withheld.map((row) => ({ name: row.name, amount: Number(row.amount) }));
        const incomeTax = general
            ? (0, tax_estimate_util_1.estimateIncomeTax)({
                income: nominal,
                coefficient: profile.profit_coefficient,
                losses: profile.tax_losses,
                previous_payments: (0, ledger_postings_util_1.round2)(Math.max(0, Number(payments.total ?? 0))),
            })
            : null;
        return {
            profile,
            vat,
            income: nominal,
            income_tax_supported: general,
            income_tax: incomeTax,
            withholdings,
            total: (0, ledger_postings_util_1.round2)(vat.payable + (incomeTax?.payable ?? 0) + withholdings.reduce((sum, row) => sum + row.amount, 0)),
        };
    }
    async vatEstimate(tenantId, settings, period, drafts) {
        const year = Number(period.slice(0, 4));
        const { months } = await this.reports.vat(tenantId, {
            fiscal_configuration_id: settings.fiscal_configuration_id,
            year,
            drafts,
        });
        return (0, tax_estimate_util_1.estimateVat)(months, Number(period.slice(5)), settings.tax_profile?.[year]?.vat_credit ?? 0);
    }
    obligations(fiscal, period, accounts, filings) {
        const isCompany = !/f[ií]sica/i.test(fiscal.persona_type ?? '');
        const lastCatalog = filings.find((filing) => filing.kind === 'catalog' && filing.period <= period);
        const reported = (0, sat_files_util_1.reportedAccounts)(accounts);
        const catalogNeeded = !lastCatalog ||
            lastCatalog.period === period ||
            reported.some((account) => account.updated_at > lastCatalog.updated_at);
        const kinds = [
            'monthly_taxes',
            'diot',
            ...(catalogNeeded ? ['catalog'] : []),
            'trial_balance',
            ...(period.endsWith('-12') ? ['annual'] : []),
        ];
        return kinds.map((kind) => {
            const filing = filings.find((item) => item.kind === kind && item.period === period);
            return {
                kind,
                due_on: (0, tax_estimate_util_1.dueDate)(kind, period, isCompany),
                filing: filing
                    ? {
                        filed_on: filing.filed_on,
                        reference: filing.reference,
                        amount: filing.amount === null ? null : Number(filing.amount),
                    }
                    : null,
            };
        });
    }
    async diot(fiscalId, period, statuses) {
        const rows = await this.dataSource.query(`SELECT d.rfc, d.name, COALESCE(d.invoice_folio, d.folio) AS folio, d.tax_detail
         FROM gl_entries e JOIN gl_entry_documents d ON d.entry_id = e.id
         WHERE e.fiscal_configuration_id = ? AND e.period = ? AND e.status IN (?) AND d.active_key = 1
           AND d.tax_detail IS NOT NULL
         ORDER BY d.date, d.folio`, [fiscalId, period, statuses]);
        return (0, diot_util_1.buildDiot)(rows.map((row) => ({
            ...row,
            tax_detail: (typeof row.tax_detail === 'string' ? JSON.parse(row.tax_detail) : row.tax_detail),
        })));
    }
    async unlinkedVat(settings, period) {
        const rows = await this.dataSource.query(`SELECT e.date, e.concept, SUM(l.debit - l.credit) AS vat
       FROM gl_entries e JOIN gl_entry_lines l ON l.entry_id = e.id
       WHERE e.fiscal_configuration_id = ? AND e.period = ? AND e.status IN ('posted', 'draft') AND l.account_id = ?
         AND COALESCE(e.rule_key, '') <> ?
         AND NOT EXISTS (SELECT 1 FROM gl_entry_documents d WHERE d.entry_id = e.id AND d.tax_detail IS NOT NULL)
       GROUP BY e.id, e.date, e.concept HAVING vat > 0 ORDER BY vat DESC LIMIT 5`, [settings.fiscal_configuration_id, period, settings.accounts.input_vat_paid ?? '', general_ledger_constants_1.VAT_SETTLEMENT]);
        return rows.map((row) => `${row.concept}: $${Number(row.vat).toLocaleString('en-US', { minimumFractionDigits: 2 })}`);
    }
    async satEntries(fiscalId, period) {
        const entries = await this.dataSource.getRepository(ledger_entry_entity_1.LedgerEntry).find({
            where: { fiscal_configuration_id: fiscalId, period, status: 'posted' },
            relations: { lines: true, documents: true },
            order: { type: 'ASC', number: 'ASC', lines: { line_number: 'ASC' } },
        });
        const accounts = new Map((await this.accounts(fiscalId)).map((account) => [account.id, account]));
        const letters = { income: 'I', expense: 'E', journal: 'D' };
        return entries.map((entry) => ({
            number: `${letters[entry.type]}-${entry.number}`,
            date: entry.date,
            concept: entry.concept,
            lines: entry.lines.map((line) => ({
                code: accounts.get(line.account_id).code,
                account: accounts.get(line.account_id).name,
                description: line.description,
                debit: Number(line.debit),
                credit: Number(line.credit),
            })),
            invoices: entry.documents
                .filter((document) => document.uuid && (0, diot_util_1.isRfc)(document.rfc))
                .map((document) => ({ uuid: document.uuid, rfc: document.rfc, total: Number(document.total) })),
        }));
    }
    trialBalance(tenantId, fiscalId, period, drafts) {
        const month = Number(period.slice(5));
        return this.reports.trialBalance(tenantId, {
            fiscal_configuration_id: fiscalId,
            year: Number(period.slice(0, 4)),
            from_month: month,
            to_month: month,
            drafts,
        });
    }
    accounts(fiscalId) {
        return this.dataSource.getRepository(ledger_account_entity_1.LedgerAccount).findBy({ fiscal_configuration_id: fiscalId });
    }
    async assertNoDrafts(fiscalId, period) {
        const drafts = await this.dataSource.getRepository(ledger_entry_entity_1.LedgerEntry).countBy({
            fiscal_configuration_id: fiscalId,
            period,
            status: 'draft',
        });
        if (drafts) {
            throw new common_1.BadRequestException(`Primero contabiliza o elimina los ${drafts} borradores del mes`);
        }
    }
};
exports.LedgerClosingService = LedgerClosingService;
exports.LedgerClosingService = LedgerClosingService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        ledger_setup_service_1.LedgerSetupService,
        ledger_entries_service_1.LedgerEntriesService,
        ledger_reports_service_1.LedgerReportsService,
        received_invoices_service_1.ReceivedInvoicesService])
], LedgerClosingService);
function receivedCheck(received) {
    const cancelled = received.filter((row) => row.state === 'cancelled' && row.entry_id);
    const pending = received.filter((row) => row.state === 'pending');
    return {
        key: 'received',
        ok: !cancelled.length && !pending.length,
        count: cancelled.length + pending.length,
        details: examples([
            ...cancelled.map((row) => `${row.name} ${row.folio}: el proveedor la canceló y sigue en una póliza`),
            ...pending.map((row) => `${row.name} ${row.folio}`),
        ]),
    };
}
const examples = (items) => items.slice(0, 5);
//# sourceMappingURL=ledger-closing.service.js.map