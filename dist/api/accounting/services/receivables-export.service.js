"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReceivablesExportService = void 0;
exports.statementConcept = statementConcept;
exports.buildAgingWorkbook = buildAgingWorkbook;
exports.buildStatementWorkbook = buildStatementWorkbook;
exports.statementPdfDefinition = statementPdfDefinition;
exports.renderPdf = renderPdf;
const common_1 = require("@nestjs/common");
const ExcelJS = __importStar(require("exceljs"));
const path = __importStar(require("path"));
const pdfmake_1 = __importDefault(require("pdfmake"));
const typeorm_1 = require("typeorm");
const fiscal_configuration_entity_1 = require("../../../entities/billing/fiscal-configuration.entity");
const customer_debt_ledger_util_1 = require("../utils/customer-debt-ledger.util");
const receivables_util_1 = require("../utils/receivables.util");
const receivables_service_1 = require("./receivables.service");
const MONEY = '#,##0.00;[Red]-#,##0.00;-';
const DAY = 'mmm d yy';
const FONT = 'Arial';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fonts = {
    Roboto: {
        normal: path.join(process.cwd(), 'src/_public/fonts/Roboto-Regular.ttf'),
        bold: path.join(process.cwd(), 'src/_public/fonts/Roboto-Bold.ttf'),
        italics: path.join(process.cwd(), 'src/_public/fonts/Roboto-Italic.ttf'),
        bolditalics: path.join(process.cwd(), 'src/_public/fonts/Roboto-BoldItalic.ttf'),
    },
};
const excelDay = (day) => (day ? new Date(`${day}T00:00:00Z`) : null);
const showDay = (day) => {
    if (!day)
        return '';
    const [year, month, date] = day.split('-').map(Number);
    return `${MONTHS[month - 1]} ${date} ${String(year).slice(2)}`;
};
const money = (value) => value.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function statementConcept(row) {
    if (row.kind === 'payment')
        return ['Pago', (0, customer_debt_ledger_util_1.debtPaymentMethodLabel)(row.method)?.toLowerCase()].filter(Boolean).join(' · ');
    if (row.kind === 'credit_note')
        return 'Nota de crédito';
    return `${row.invoice ? 'Factura' : 'Venta'} ${row.is_credit ? 'crédito' : 'contado'}`;
}
let ReceivablesExportService = class ReceivablesExportService {
    receivables;
    dataSource;
    constructor(receivables, dataSource) {
        this.receivables = receivables;
        this.dataSource = dataSource;
    }
    async agingExcel(tenantId, query) {
        const report = await this.receivables.aging(tenantId, query);
        const company = await this.companyName(tenantId, report.documents.map((document) => document.fiscal_configuration_id));
        return {
            buffer: await buildAgingWorkbook(report, company, query.detail ?? 'company'),
            filename: `antiguedad-saldos-${report.cut_date}.xlsx`,
        };
    }
    async statementExcel(tenantId, query) {
        const report = await this.receivables.statement(tenantId, query);
        const company = await this.companyName(tenantId, statementCompanies(report, query.fiscal_configuration_id));
        return { buffer: await buildStatementWorkbook(report, company), filename: `${this.statementName(report)}.xlsx` };
    }
    async statementPdf(tenantId, query) {
        if (!query.customer_id)
            throw new common_1.BadRequestException('Elige un cliente para el PDF.');
        const report = await this.receivables.statement(tenantId, query);
        const company = await this.companyName(tenantId, statementCompanies(report, query.fiscal_configuration_id));
        return { buffer: await renderPdf(statementPdfDefinition(report, company)), filename: `${this.statementName(report)}.pdf` };
    }
    async agentsExcel(tenantId) {
        const [customers, agents] = await Promise.all([this.receivables.agentPortfolio(tenantId), this.receivables.agents(tenantId)]);
        const names = agentLabels(agents);
        const workbook = new ExcelJS.Workbook();
        const sheet = workbook.addWorksheet('Clientes', { views: [{ state: 'frozen', ySplit: 1 }] });
        sheet.columns = [
            { header: 'ID (no cambiar)', width: 15 },
            { header: 'Código', width: 26 },
            { header: 'Razón social', width: 48 },
            { header: 'RFC', width: 16 },
            { header: 'Días de crédito', width: 14 },
            { header: 'Agente de cobranza', width: 34 },
        ];
        for (const row of customers) {
            sheet.addRow([row.customer_id, row.code, row.company, row.rfc, row.credit_days, row.agent_id ? names.get(row.agent_id) : null]);
        }
        const list = workbook.addWorksheet('Agentes');
        list.columns = [{ header: 'Usuarios que se pueden poner como agente', width: 48 }];
        for (const agent of agents)
            list.addRow([names.get(agent.id)]);
        for (const current of [sheet, list]) {
            current.eachRow((row, index) => {
                row.font = { name: FONT, size: 10, bold: index === 1 };
            });
        }
        for (let index = 2; index <= customers.length + 1; index += 1) {
            const cell = sheet.getCell(index, 6);
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF9C3' } };
            cell.dataValidation = { type: 'list', allowBlank: true, formulae: [`Agentes!$A$2:$A$${agents.length + 1}`] };
        }
        return Buffer.from(await workbook.xlsx.writeBuffer());
    }
    async importAgents(tenantId, file) {
        const workbook = new ExcelJS.Workbook();
        try {
            await workbook.xlsx.load(file);
        }
        catch {
            throw new common_1.BadRequestException('No se pudo leer el archivo. Sube el Excel (.xlsx) que descargaste de aquí.');
        }
        const sheet = workbook.getWorksheet('Clientes') ?? workbook.worksheets[0];
        if (!sheet || !/^ID/i.test(sheet.getCell(1, 1).text) || !/agente/i.test(sheet.getCell(1, 6).text)) {
            throw new common_1.BadRequestException('Ese no es el Excel de agentes. Descárgalo de nuevo y llena la última columna.');
        }
        const [customers, agents] = await Promise.all([this.receivables.agentPortfolio(tenantId), this.receivables.agents(tenantId)]);
        const labels = agentLabels(agents);
        const byText = new Map();
        for (const agent of agents) {
            byText.set(normalize(labels.get(agent.id)), agent.id);
            if (agent.email)
                byText.set(normalize(agent.email), agent.id);
        }
        const current = new Map(customers.map((row) => [row.customer_id, row.agent_id]));
        const changes = new Map();
        const errors = [];
        let unchanged = 0;
        sheet.eachRow((row, index) => {
            const text = row.getCell(6).text.trim();
            if (index === 1 || !text)
                return;
            const id = Number(row.getCell(1).text);
            const agentId = byText.get(normalize(text));
            if (!current.has(id))
                errors.push(`Fila ${index}: el cliente «${row.getCell(2).text}» no existe.`);
            else if (!agentId)
                errors.push(`Fila ${index}: «${text}» no es un usuario de la hoja Agentes.`);
            else if (current.get(id) === agentId)
                unchanged += 1;
            else
                changes.set(agentId, [...(changes.get(agentId) ?? []), id]);
        });
        let updated = 0;
        for (const [userId, ids] of changes) {
            updated += (await this.receivables.assignAgent(tenantId, { customer_ids: ids, user_id: userId })).updated;
        }
        return { updated, unchanged, errors: errors.slice(0, 50) };
    }
    statementName(report) {
        const name = report.customer ? report.customer.company : 'todos';
        const safe = name.normalize('NFD').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50).toLowerCase();
        return `estado-de-cuenta-${safe || 'cliente'}-${report.date_to}`;
    }
    async companyName(tenantId, fiscalIds) {
        const rows = await this.dataSource.getRepository(fiscal_configuration_entity_1.FiscalConfiguration).find({
            where: { tenant_id: tenantId },
            select: ['id', 'razon_social'],
        });
        const used = rows.filter((row) => fiscalIds.includes(row.id));
        return (used.length ? used : rows).map((row) => row.razon_social).join(' · ');
    }
};
exports.ReceivablesExportService = ReceivablesExportService;
exports.ReceivablesExportService = ReceivablesExportService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [receivables_service_1.ReceivablesService,
        typeorm_1.DataSource])
], ReceivablesExportService);
const statementCompanies = (report, fiscalId) => fiscalId ? [fiscalId] : report.sections.flatMap((section) => section.rows.map((row) => row.fiscal_configuration_id));
const normalize = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
function agentLabels(agents) {
    const count = new Map();
    for (const agent of agents)
        count.set(normalize(agent.name), (count.get(normalize(agent.name)) ?? 0) + 1);
    return new Map(agents.map((agent) => [agent.id, count.get(normalize(agent.name)) > 1 && agent.email ? `${agent.name} (${agent.email})` : agent.name]));
}
function columnLetter(index) {
    let name = '';
    for (let value = index; value > 0; value = Math.floor((value - 1) / 26))
        name = String.fromCharCode(65 + ((value - 1) % 26)) + name;
    return name;
}
function titles(sheet, lines) {
    lines.forEach((line, index) => {
        const cell = sheet.getCell(index + 1, 1);
        cell.value = line;
        cell.font = { name: FONT, size: index === 0 ? 13 : 10, bold: index < 2, color: { argb: index < 2 ? 'FF0F172A' : 'FF475569' } };
    });
}
function headerRow(row) {
    row.eachCell((cell) => {
        cell.font = { name: FONT, size: 9, bold: true };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
        cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
        cell.border = { bottom: { style: 'thin', color: { argb: 'FF94A3B8' } } };
    });
}
async function buildAgingWorkbook(report, company, detail) {
    const workbook = new ExcelJS.Workbook();
    const agents = new Map(report.agents.map((agent) => [agent.id, agent.name]));
    const agentOf = (ids) => [...new Set(ids.map((id) => (id ? agents.get(id) ?? '' : '')).filter(Boolean))].join(', ');
    const currencies = report.totals.length ? report.totals.map((total) => total.currency) : ['MXN'];
    for (const currency of currencies) {
        const byDocument = detail === 'document';
        const lead = [
            { header: 'Código', width: 24 },
            { header: 'Razón social', width: 44 },
            { header: 'Agente de cobranza', width: 22 },
            { header: 'Días de crédito', width: 10 },
            ...(byDocument
                ? [
                    { header: 'Documento', width: 15 },
                    { header: 'Factura', width: 14 },
                    { header: 'Fecha', width: 12 },
                    { header: 'Vence', width: 12 },
                    { header: 'Días vencidos', width: 10 },
                ]
                : [{ header: 'Documentos', width: 12 }]),
        ];
        const sheet = workbook.addWorksheet(currency === 'MXN' ? 'Antigüedad' : 'Antigüedad USD', {
            views: [{ state: 'frozen', ySplit: 5, xSplit: 2 }],
            pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: '4:5' },
        });
        titles(sheet, [company, 'Antigüedad de saldos y pronóstico de cobranza', `Al ${showDay(report.cut_date)} · ${currency === 'MXN' ? 'Pesos' : 'Dólares'}`]);
        const first = lead.length + 1;
        const headers = [
            ...lead.map((column) => column.header),
            ...report.bucket_labels,
            'Total vencido',
            ...report.bucket_labels,
            'Total por vencer',
            'Total',
        ];
        sheet.getRow(5).values = headers;
        sheet.getRow(4).getCell(first).value = 'VENCIDO (días)';
        sheet.getRow(4).getCell(first + 5).value = 'POR VENCER (días)';
        for (let column = 1; column <= headers.length; column += 1)
            sheet.getRow(4).getCell(column).value ??= '';
        sheet.mergeCells(4, first, 4, first + 4);
        sheet.mergeCells(4, first + 5, 4, first + 9);
        headerRow(sheet.getRow(4));
        headerRow(sheet.getRow(5));
        sheet.getRow(5).height = 28;
        lead.forEach((column, index) => (sheet.getColumn(index + 1).width = column.width));
        for (let index = 0; index < 11; index += 1)
            sheet.getColumn(first + index).width = 14;
        const addRow = (values, amounts) => {
            const number = sheet.rowCount + 1;
            const letter = (offset) => columnLetter(first + offset);
            const overdue = amounts.overdue_buckets.reduce((total, value) => total + value, 0);
            const upcoming = amounts.upcoming_buckets.reduce((total, value) => total + value, 0);
            const row = sheet.addRow([
                ...values,
                ...amounts.overdue_buckets,
                { formula: `SUM(${letter(0)}${number}:${letter(3)}${number})`, result: overdue },
                ...amounts.upcoming_buckets,
                { formula: `SUM(${letter(5)}${number}:${letter(8)}${number})`, result: upcoming },
                { formula: `${letter(4)}${number}+${letter(9)}${number}`, result: overdue + upcoming },
            ]);
            row.font = { name: FONT, size: 9 };
            for (let index = 0; index < 11; index += 1)
                row.getCell(first + index).numFmt = MONEY;
            for (const index of [4, 9, 10])
                row.getCell(first + index).font = { name: FONT, size: 9, bold: true };
        };
        const rows = report.rows.filter((row) => row.currency === currency);
        if (detail === 'company') {
            for (const row of rows) {
                const code = row.code ?? `${row.branches.length} sucursales`;
                addRow([code, row.name, agentOf(row.agent_ids), row.credit_days, row.documents], row);
            }
        }
        else if (detail === 'branch') {
            for (const row of rows.flatMap((group) => group.branches)) {
                addRow([row.code, row.name, agentOf(row.agent_ids), row.credit_days, row.documents], row);
            }
        }
        else {
            const order = new Map(rows.flatMap((group) => group.branches).map((row, index) => [row.customer_id, index]));
            const documents = report.documents
                .filter((document) => document.currency === currency && document.balance > 0.009)
                .sort((a, b) => order.get(a.customer_id) - order.get(b.customer_id) || a.due_date.localeCompare(b.due_date));
            for (const document of documents) {
                const party = report.parties.get(document.customer_id);
                const days = (0, receivables_util_1.daysBetween)(document.due_date, report.cut_date);
                const bucket = Math.min(3, Math.max(0, Math.ceil(Math.abs(days) / report.bucket_days) - 1));
                const amounts = { overdue_buckets: [0, 0, 0, 0], upcoming_buckets: [0, 0, 0, 0] };
                amounts[days > 0 ? 'overdue_buckets' : 'upcoming_buckets'][bucket] = document.balance;
                addRow([
                    party.code,
                    party.company,
                    agentOf([party.agent_id]),
                    party.credit_days,
                    document.folio,
                    document.invoice,
                    excelDay(document.date),
                    excelDay(document.due_date),
                    Math.max(0, days),
                ], amounts);
                sheet.lastRow.getCell(7).numFmt = DAY;
                sheet.lastRow.getCell(8).numFmt = DAY;
            }
        }
        const last = sheet.rowCount;
        if (last > 5) {
            const sums = report.totals.find((total) => total.currency === currency);
            const results = [...sums.overdue_buckets, sums.overdue, ...sums.upcoming_buckets, sums.upcoming, sums.total];
            const total = sheet.addRow([
                'TOTAL',
                ...Array(lead.length - 1).fill(null),
                ...results.map((result, index) => {
                    const letter = columnLetter(first + index);
                    return { formula: `SUM(${letter}6:${letter}${last})`, result };
                }),
            ]);
            total.eachCell({ includeEmpty: true }, (cell, index) => {
                cell.font = { name: FONT, size: 10, bold: true };
                cell.border = { top: { style: 'thin' }, bottom: { style: 'double' } };
                if (index >= first)
                    cell.numFmt = MONEY;
            });
            sheet.autoFilter = { from: { row: 5, column: 1 }, to: { row: last, column: headers.length } };
        }
    }
    return Buffer.from(await workbook.xlsx.writeBuffer());
}
const STATEMENT_COLUMNS = ['Fecha', 'Documento', 'Factura', 'Concepto', 'Cargos', 'Abonos', 'Saldo documento', 'Vence', 'Días vencidos', 'Referencia'];
function statementRange(report) {
    const range = report.date_from ? `Del ${showDay(report.date_from)} al ${showDay(report.date_to)}` : `Al ${showDay(report.date_to)}`;
    return `${range} · ${report.only_pending ? 'Solo con saldo pendiente' : 'Todos los movimientos'}`;
}
async function buildStatementWorkbook(report, company) {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Estado de cuenta', {
        views: [{ state: 'frozen', ySplit: 5 }],
        pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: '5:5' },
    });
    titles(sheet, [company, 'Estado de cuenta de clientes', statementRange(report)]);
    sheet.getRow(5).values = STATEMENT_COLUMNS;
    headerRow(sheet.getRow(5));
    [12, 16, 14, 26, 15, 15, 16, 12, 10, 24].forEach((width, index) => (sheet.getColumn(index + 1).width = width));
    const label = (text, cell) => {
        cell.value = text;
        cell.font = { name: FONT, size: 10, bold: true };
    };
    const amount = (cell, value) => {
        cell.value = value;
        cell.numFmt = MONEY;
        cell.font = { name: FONT, size: 10, bold: true };
    };
    const summaries = new Map();
    for (const section of report.sections) {
        sheet.addRow([]);
        const title = sheet.addRow([]);
        label(`${section.code}${section.currency === 'USD' ? ' · USD' : ''}`, title.getCell(1));
        label(section.company === section.code ? '' : section.company, title.getCell(4));
        title.eachCell((cell) => (cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } }));
        const start = sheet.rowCount + 1;
        for (const row of section.rows) {
            const added = sheet.addRow([
                excelDay(row.date),
                row.folio,
                row.invoice,
                statementConcept(row),
                row.charge || null,
                row.payment || null,
                row.balance,
                excelDay(row.due_date),
                row.days_overdue && row.days_overdue > 0 ? row.days_overdue : null,
                row.reference,
            ]);
            added.font = { name: FONT, size: 9 };
            for (const column of [5, 6, 7])
                added.getCell(column).numFmt = MONEY;
            for (const column of [1, 8])
                added.getCell(column).numFmt = DAY;
        }
        const end = sheet.rowCount;
        const sumOf = (letter) => (end >= start ? `SUM(${letter}${start}:${letter}${end})` : '0');
        const line = (text, value) => {
            const row = sheet.addRow([]);
            label(text, row.getCell(4));
            amount(row.getCell(5), value);
            return `E${row.number}`;
        };
        const opening = line('Saldo inicial', section.opening);
        const charges = line('(+) Cargos', { formula: sumOf('E'), result: section.charges });
        const payments = line('(−) Abonos', { formula: sumOf('F'), result: section.payments });
        const closing = line('(=) Saldo final', { formula: `${opening}+${charges}-${payments}`, result: section.closing });
        const all = summaries.get(section.currency) ?? { opening: [], charges: [], payments: [], closing: [] };
        summaries.set(section.currency, all);
        all.opening.push(opening);
        all.charges.push(charges);
        all.payments.push(payments);
        all.closing.push(closing);
    }
    if (report.sections.length > 1) {
        for (const total of report.totals) {
            const cells = summaries.get(total.currency);
            sheet.addRow([]);
            label(`TOTAL GENERAL${total.currency === 'USD' ? ' USD' : ''}`, sheet.addRow([]).getCell(4));
            for (const [text, key] of [['Saldo inicial', 'opening'], ['(+) Cargos', 'charges'], ['(−) Abonos', 'payments'], ['(=) Saldo final', 'closing']]) {
                const row = sheet.addRow([]);
                label(text, row.getCell(4));
                amount(row.getCell(5), { formula: cells[key].join('+'), result: total[key] });
            }
        }
    }
    if (!report.sections.length)
        label('Sin movimientos en este periodo.', sheet.addRow([]).getCell(1));
    return Buffer.from(await workbook.xlsx.writeBuffer());
}
function statementPdfDefinition(report, company) {
    const head = (text, alignment = 'left') => ({ text, bold: true, fontSize: 7.5, color: '#475569', fillColor: '#F1F5F9', alignment });
    const party = report.customer;
    const content = [
        {
            columns: [
                [{ text: company, bold: true, fontSize: 12 }, { text: 'Estado de cuenta', fontSize: 10, color: '#475569' }],
                [
                    { text: party.company, bold: true, fontSize: 10, alignment: 'right' },
                    { text: [party.rfc, party.credit_days ? `Crédito a ${party.credit_days} días` : null].filter(Boolean).join(' · '), alignment: 'right', color: '#475569' },
                    { text: statementRange(report), alignment: 'right', color: '#475569' },
                ],
            ],
        },
        ...report.totals.map((total) => ({
            margin: [0, 12, 0, 0],
            table: {
                widths: ['*', '*', '*', '*', '*'],
                body: [
                    ['Saldo inicial', '(+) Cargos', '(−) Abonos', '(=) Saldo', 'Vencido'].map((text) => head(text, 'right')),
                    [total.opening, total.charges, total.payments, total.closing, total.overdue].map((value, index) => ({
                        text: `$${money(value)}${total.currency === 'USD' ? ' USD' : ''}`,
                        bold: index >= 3,
                        color: index === 4 && value > 0 ? '#B91C1C' : '#0F172A',
                        fontSize: 10,
                        alignment: 'right',
                    })),
                ],
            },
            layout: 'lightHorizontalLines',
        })),
    ];
    for (const section of report.sections) {
        content.push({
            columns: [
                { text: `${section.code}${section.currency === 'USD' ? ' · USD' : ''}`, bold: true },
                { text: `Saldo $${money(section.closing)}`, bold: true, alignment: 'right' },
            ],
            margin: [0, 14, 0, 4],
        });
        if (section.opening)
            content.push({ text: `Saldo inicial $${money(section.opening)}`, color: '#475569', margin: [0, 0, 0, 3] });
        if (!section.rows.length)
            continue;
        content.push({
            table: {
                headerRows: 1,
                widths: [46, 62, 54, '*', 56, 56, 56, 46],
                body: [
                    [head('Fecha'), head('Documento'), head('Factura'), head('Concepto'), head('Cargos', 'right'), head('Abonos', 'right'), head('Saldo', 'right'), head('Vence')],
                    ...section.rows.map((row) => [
                        showDay(row.date),
                        row.folio,
                        row.invoice ?? '',
                        [statementConcept(row), row.reference].filter(Boolean).join(' · '),
                        { text: row.charge ? money(row.charge) : '', alignment: 'right' },
                        { text: row.payment ? money(row.payment) : '', alignment: 'right' },
                        { text: row.balance == null ? '' : money(row.balance), alignment: 'right' },
                        { text: showDay(row.due_date), color: (row.days_overdue ?? 0) > 0 ? '#B91C1C' : '#0F172A' },
                    ]),
                ],
            },
            layout: { hLineWidth: () => 0.5, vLineWidth: () => 0, hLineColor: () => '#E2E8F0', paddingTop: () => 2.5, paddingBottom: () => 2.5 },
        });
    }
    if (!report.sections.length)
        content.push({ text: 'Sin movimientos en este periodo.', margin: [0, 20, 0, 0] });
    return {
        pageSize: 'LETTER',
        pageMargins: [32, 32, 32, 36],
        defaultStyle: { font: 'Roboto', fontSize: 8, color: '#0F172A' },
        content,
        footer: (page, pages) => ({ text: `${page} / ${pages}`, alignment: 'center', fontSize: 7, color: '#94A3B8' }),
    };
}
function renderPdf(definition) {
    const document = new pdfmake_1.default(fonts).createPdfKitDocument(definition);
    return new Promise((resolve, reject) => {
        const chunks = [];
        document.on('data', (chunk) => chunks.push(chunk));
        document.on('end', () => resolve(Buffer.concat(chunks)));
        document.on('error', reject);
        document.end();
    });
}
//# sourceMappingURL=receivables-export.service.js.map