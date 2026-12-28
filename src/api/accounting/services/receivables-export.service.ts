import { BadRequestException, Injectable } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import * as path from 'path';
import PdfPrinter from 'pdfmake';
import { DataSource } from 'typeorm';
import { FiscalConfiguration } from '../../../entities/billing/fiscal-configuration.entity';
import { ExportReceivablesDto, QueryStatementDto } from '../dto/receivables.dto';
import { debtPaymentMethodLabel } from '../utils/customer-debt-ledger.util';
import { AgingAmounts, daysBetween, StatementRow } from '../utils/receivables.util';
import { AgingReport, ReceivablesService, StatementReport } from './receivables.service';

const MONEY = '#,##0.00_);(#,##0.00)';
const DAY = 'mmm d yy';
const FONT = 'Arial';
/** Letra y colores de los reportes que cobranza ya usaba. */
const REPORT_FONT = 'Aptos Narrow';
const HEADER_BLUE = 'FF333399';
const BAND_RED = 'FFFF0000';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fonts = {
  Roboto: {
    normal: path.join(process.cwd(), 'src/_public/fonts/Roboto-Regular.ttf'),
    bold: path.join(process.cwd(), 'src/_public/fonts/Roboto-Bold.ttf'),
    italics: path.join(process.cwd(), 'src/_public/fonts/Roboto-Italic.ttf'),
    bolditalics: path.join(process.cwd(), 'src/_public/fonts/Roboto-BoldItalic.ttf'),
  },
};

const excelDay = (day: string | null) => (day ? new Date(`${day}T00:00:00Z`) : null);
const showDay = (day: string | null) => {
  if (!day) return '';
  const [year, month, date] = day.split('-').map(Number);
  return `${MONTHS[month - 1]} ${date} ${String(year).slice(2)}`;
};
const money = (value: number) => value.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function statementConcept(row: Pick<StatementRow, 'kind' | 'is_credit' | 'invoice' | 'method'>): string {
  if (row.kind === 'payment') return ['Pago', debtPaymentMethodLabel(row.method)?.toLowerCase()].filter(Boolean).join(' · ');
  if (row.kind === 'credit_note') return 'Nota de crédito';
  return `${row.invoice ? 'Factura' : 'Venta'} ${row.is_credit ? 'crédito' : 'contado'}`;
}

/** Los mismos dos reportes que cobranza sacaba de CONTPAQ, en Excel, y el estado de cuenta en PDF. */
@Injectable()
export class ReceivablesExportService {
  constructor(
    private readonly receivables: ReceivablesService,
    private readonly dataSource: DataSource,
  ) {}

  async agingExcel(tenantId: string, query: ExportReceivablesDto): Promise<{ buffer: Buffer; filename: string }> {
    const report = await this.receivables.aging(tenantId, query);
    const company = await this.companyName(tenantId, report.documents.map((document) => document.fiscal_configuration_id));
    return {
      buffer: await buildAgingWorkbook(report, company, query.detail ?? 'company'),
      filename: `antiguedad-de-saldos-y-pronostico-de-cobranza-${report.cut_date}.xlsx`,
    };
  }

  async statementExcel(tenantId: string, query: QueryStatementDto): Promise<{ buffer: Buffer; filename: string }> {
    const report = await this.receivables.statement(tenantId, query);
    const company = await this.companyName(tenantId, statementCompanies(report, query.fiscal_configuration_id));
    return { buffer: await buildStatementWorkbook(report, company), filename: `${this.statementName(report)}.xlsx` };
  }

  async statementPdf(tenantId: string, query: QueryStatementDto): Promise<{ buffer: Buffer; filename: string }> {
    if (!query.customer_id) throw new BadRequestException('Elige un cliente para el PDF.');
    const report = await this.receivables.statement(tenantId, query);
    const company = await this.companyName(tenantId, statementCompanies(report, query.fiscal_configuration_id));
    return { buffer: await renderPdf(statementPdfDefinition(report, company)), filename: `${this.statementName(report)}.pdf` };
  }

  /** Lista de clientes para llenar el agente de cobranza y volver a subirla. */
  async agentsExcel(tenantId: string): Promise<Buffer> {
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
    for (const agent of agents) list.addRow([names.get(agent.id)]);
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

  /** Lee la lista llena. Lo que venga vacío se queda como estaba. */
  async importAgents(tenantId: string, file: Buffer): Promise<{ updated: number; unchanged: number; errors: string[] }> {
    const workbook = new ExcelJS.Workbook();
    try {
      await workbook.xlsx.load(file as any);
    } catch {
      throw new BadRequestException('No se pudo leer el archivo. Sube el Excel (.xlsx) que descargaste de aquí.');
    }
    const sheet = workbook.getWorksheet('Clientes') ?? workbook.worksheets[0];
    if (!sheet || !/^ID/i.test(sheet.getCell(1, 1).text) || !/agente/i.test(sheet.getCell(1, 6).text)) {
      throw new BadRequestException('Ese no es el Excel de agentes. Descárgalo de nuevo y llena la última columna.');
    }
    const [customers, agents] = await Promise.all([this.receivables.agentPortfolio(tenantId), this.receivables.agents(tenantId)]);
    const labels = agentLabels(agents);
    const byText = new Map<string, string>();
    for (const agent of agents) {
      byText.set(normalize(labels.get(agent.id)!), agent.id);
      if (agent.email) byText.set(normalize(agent.email), agent.id);
    }
    const current = new Map(customers.map((row) => [row.customer_id, row.agent_id]));
    const changes = new Map<string, number[]>();
    const errors: string[] = [];
    let unchanged = 0;
    sheet.eachRow((row, index) => {
      const text = row.getCell(6).text.trim();
      if (index === 1 || !text) return;
      const id = Number(row.getCell(1).text);
      const agentId = byText.get(normalize(text));
      if (!current.has(id)) errors.push(`Fila ${index}: el cliente «${row.getCell(2).text}» no existe.`);
      else if (!agentId) errors.push(`Fila ${index}: «${text}» no es un usuario de la hoja Agentes.`);
      else if (current.get(id) === agentId) unchanged += 1;
      else changes.set(agentId, [...(changes.get(agentId) ?? []), id]);
    });
    let updated = 0;
    for (const [userId, ids] of changes) {
      updated += (await this.receivables.assignAgent(tenantId, { customer_ids: ids, user_id: userId })).updated;
    }
    return { updated, unchanged, errors: errors.slice(0, 50) };
  }

  private statementName(report: StatementReport): string {
    const name = report.customer ? report.customer.company : 'todos';
    const safe = name.normalize('NFD').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50).toLowerCase();
    return `estado-de-cuenta-${safe || 'cliente'}-${report.date_to}`;
  }

  /** Razón social de la empresa que cobra; todas las que aparezcan en el reporte. */
  private async companyName(tenantId: string, fiscalIds: string[]): Promise<string> {
    const rows = await this.dataSource.getRepository(FiscalConfiguration).find({
      where: { tenant_id: tenantId },
      select: ['id', 'razon_social'],
    });
    const used = rows.filter((row) => fiscalIds.includes(row.id));
    return (used.length ? used : rows).map((row) => row.razon_social).join(' · ');
  }
}

const statementCompanies = (report: StatementReport, fiscalId?: string) =>
  fiscalId ? [fiscalId] : report.sections.flatMap((section) => section.rows.map((row) => row.fiscal_configuration_id));

const normalize = (value: string) =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

/** Nombre visible; con correo cuando dos usuarios se llaman igual. */
function agentLabels(agents: Array<{ id: string; name: string; email: string | null }>): Map<string, string> {
  const count = new Map<string, number>();
  for (const agent of agents) count.set(normalize(agent.name), (count.get(normalize(agent.name)) ?? 0) + 1);
  return new Map(
    agents.map((agent) => [agent.id, count.get(normalize(agent.name))! > 1 && agent.email ? `${agent.name} (${agent.email})` : agent.name]),
  );
}

function columnLetter(index: number): string {
  let name = '';
  for (let value = index; value > 0; value = Math.floor((value - 1) / 26)) name = String.fromCharCode(65 + ((value - 1) % 26)) + name;
  return name;
}

type Side = 'top' | 'bottom' | 'left' | 'right';

const edges = (...sides: Side[]): Partial<ExcelJS.Borders> =>
  Object.fromEntries(sides.map((side) => [side, { style: 'thin', color: { argb: 'FF000000' } }]));
const BOX = edges('top', 'bottom', 'left', 'right');

/** Moneda a la izquierda y, al centro de la hoja, empresa, reporte y fechas. */
function titles(sheet: ExcelJS.Worksheet, currency: string | null, lines: string[], from: number, to: number): void {
  if (currency) {
    sheet.getCell(2, 1).value = `Moneda: ${currency}`;
    sheet.getCell(2, 1).font = { name: REPORT_FONT, size: 11 };
  }
  lines.forEach((line, index) => {
    // Centrado sin combinar celdas, para que se puedan ordenar y copiar columnas.
    for (let column = from; column <= to; column += 1) sheet.getCell(index + 1, column).alignment = { horizontal: 'centerContinuous' };
    const cell = sheet.getCell(index + 1, from);
    cell.value = line;
    cell.font = { name: REPORT_FONT, size: index === 0 ? 12 : 11, bold: index > 0 };
  });
}

function headerCell(cell: ExcelJS.Cell, color = HEADER_BLUE): void {
  cell.font = { name: REPORT_FONT, size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } };
  cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  cell.border = edges('top', 'bottom');
}

export async function buildAgingWorkbook(
  report: AgingReport,
  company: string,
  detail: 'company' | 'branch' | 'document',
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const agents = new Map(report.agents.map((agent) => [agent.id, agent.name]));
  const agentOf = (ids: Array<string | null>) =>
    [...new Set(ids.map((id) => (id ? agents.get(id) ?? '' : '')).filter(Boolean))].join(', ');
  const currencies = report.totals.length ? report.totals.map((total) => total.currency) : (['MXN'] as const);
  for (const currency of currencies) {
    const byDocument = detail === 'document';
    const lead: Array<{ header: string; width: number; hidden?: boolean }> = [
      { header: 'Código', width: 24 },
      { header: 'Nombre (Cliente)', width: 44 },
      // El original las trae ocultas: se abren con el «+» de arriba.
      { header: 'Nombre (Agente)', width: 24, hidden: detail === 'branch' },
      { header: 'Días de Crédito', width: 10, hidden: detail === 'branch' },
      ...(byDocument
        ? [
            { header: 'Documento', width: 15 },
            { header: 'Factura', width: 14 },
            { header: 'Fecha Documento', width: 12 },
            { header: 'Fecha Vencimiento', width: 12 },
            { header: 'Días Vencidos', width: 10 },
            { header: 'Días por Vencer', width: 10 },
          ]
        : [{ header: 'Documentos', width: 12, hidden: detail === 'branch' }]),
    ];
    const first = lead.length + 1;
    /** Vencido (total y 4 tramos), columna de separación, por vencer (total y 4 tramos) y total. */
    const gap = first + 5;
    const lastColumn = first + 11;
    const letter = (offset: number) => columnLetter(first + offset);
    const sheet = workbook.addWorksheet(currency === 'MXN' ? 'Antigüedad' : 'Antigüedad USD', {
      views: [{ state: 'frozen', ySplit: 5, xSplit: 2, showGridLines: false }],
      pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: '1:5' },
    });
    titles(
      sheet,
      currency === 'MXN' ? 'Peso Mexicano' : 'Dólar Americano',
      [company, 'Antigüedad de Saldos y Pronóstico de Cobranza de Clientes', `Fecha de Corte: ${showDay(report.cut_date)}`],
      first,
      lastColumn,
    );
    const buckets = report.bucket_labels.map((label) => (label.endsWith('o más') ? label.replace(' o más', ' Días o más') : `${label} Días`));
    sheet.getRow(5).values = [
      ...lead.map((column) => column.header),
      'Total Vencido',
      ...buckets,
      null,
      'Total por Vencer',
      ...buckets,
      'Total',
    ];
    for (let column = 1; column <= lastColumn; column += 1) if (column !== gap) headerCell(sheet.getCell(5, column));
    for (const [start, text] of [[first + 1, 'SALDOS VENCIDOS'], [gap + 2, 'SALDOS POR VENCER']] as const) {
      sheet.getCell(4, start).value = text;
      for (let column = start; column < start + 4; column += 1) {
        headerCell(sheet.getCell(4, column), BAND_RED);
        sheet.getCell(4, column).alignment = { horizontal: 'centerContinuous' };
      }
    }
    sheet.getRow(5).height = byDocument || detail === 'company' ? 30 : 18;
    lead.forEach((column, index) => {
      const target = sheet.getColumn(index + 1);
      target.width = column.width;
      if (column.hidden) {
        target.outlineLevel = 1;
        target.hidden = true;
      }
    });
    for (let column = first; column <= lastColumn; column += 1) sheet.getColumn(column).width = column === gap ? 2.5 : 16;

    const addRow = (values: unknown[], amounts: Pick<AgingAmounts, 'overdue_buckets' | 'upcoming_buckets'>) => {
      const number = sheet.rowCount + 1;
      const overdue = amounts.overdue_buckets.reduce((total, value) => total + value, 0);
      const upcoming = amounts.upcoming_buckets.reduce((total, value) => total + value, 0);
      const row = sheet.addRow([
        ...values,
        { formula: `SUM(${letter(1)}${number}:${letter(4)}${number})`, result: overdue },
        ...amounts.overdue_buckets,
        null,
        { formula: `SUM(${letter(7)}${number}:${letter(10)}${number})`, result: upcoming },
        ...amounts.upcoming_buckets,
        { formula: `${letter(0)}${number}+${letter(6)}${number}`, result: overdue + upcoming },
      ]);
      for (let column = 1; column <= lastColumn; column += 1) {
        if (column === gap) continue;
        const cell = row.getCell(column);
        cell.font = { name: REPORT_FONT, size: 11 };
        cell.border = BOX;
        if (column >= first) cell.numFmt = MONEY;
      }
    };
    const rows = report.rows.filter((row) => row.currency === currency);
    if (detail === 'company') {
      for (const row of rows) {
        const code = row.code ?? `${row.branches.length} sucursales`;
        addRow([code, row.name, agentOf(row.agent_ids), row.credit_days, row.documents], row);
      }
    } else if (detail === 'branch') {
      const branches = rows.flatMap((group) => group.branches);
      for (const row of branches.sort((a, b) => (a.code ?? '').localeCompare(b.code ?? '', 'es'))) {
        addRow([row.code, row.name, agentOf(row.agent_ids), row.credit_days, row.documents], row);
      }
    } else {
      const order = new Map(rows.flatMap((group) => group.branches).map((row, index) => [row.customer_id, index]));
      const documents = report.documents
        .filter((document) => document.currency === currency && document.balance > 0.009)
        .sort((a, b) => order.get(a.customer_id)! - order.get(b.customer_id)! || a.due_date.localeCompare(b.due_date));
      for (const document of documents) {
        const party = report.parties.get(document.customer_id)!;
        const days = daysBetween(document.due_date, report.cut_date);
        const bucket = Math.min(3, Math.max(0, Math.ceil(Math.abs(days) / report.bucket_days) - 1));
        const amounts = { overdue_buckets: [0, 0, 0, 0], upcoming_buckets: [0, 0, 0, 0] };
        amounts[days > 0 ? 'overdue_buckets' : 'upcoming_buckets'][bucket] = document.balance;
        addRow(
          [
            party.code,
            party.company,
            agentOf([party.agent_id]),
            party.credit_days,
            document.folio,
            document.invoice,
            excelDay(document.date),
            excelDay(document.due_date),
            Math.max(0, days),
            Math.max(0, -days),
          ],
          amounts,
        );
        sheet.lastRow!.getCell(7).numFmt = DAY;
        sheet.lastRow!.getCell(8).numFmt = DAY;
      }
    }
    const last = sheet.rowCount;
    if (last > 5) {
      const sums = report.totals.find((total) => total.currency === currency)!;
      const results = [sums.overdue, ...sums.overdue_buckets, null, sums.upcoming, ...sums.upcoming_buckets, sums.total];
      const total = sheet.addRow([
        null,
        'TOTAL REPORTE:',
        ...Array(lead.length - 2).fill(null),
        ...results.map((result, index) => (result == null ? null : { formula: `SUM(${letter(index)}6:${letter(index)}${last})`, result })),
      ]);
      for (let column = 1; column <= lastColumn; column += 1) {
        if (column === gap) continue;
        const cell = total.getCell(column);
        cell.font = { name: REPORT_FONT, size: 11, bold: true };
        cell.border = column >= first ? BOX : edges('top', 'bottom');
        if (column >= first) cell.numFmt = MONEY;
      }
      // Solo en los datos del cliente: con la columna de separación, Excel no filtra de corrido.
      sheet.autoFilter = { from: { row: 5, column: 1 }, to: { row: last, column: lead.length } };
    }
  }
  return Buffer.from(await workbook.xlsx.writeBuffer());
}

const STATEMENT_COLUMNS = ['Fecha', 'Documento', 'Factura', 'Concepto', 'Cargos', 'Abonos', 'Saldo Documento', 'Vence', 'Días Vencidos', 'Referencia'];

function statementRange(report: StatementReport): string {
  const range = report.date_from ? `Del ${showDay(report.date_from)} al ${showDay(report.date_to)}` : `Al ${showDay(report.date_to)}`;
  return `${range} · ${report.only_pending ? 'Solo con saldo pendiente' : 'Todos los movimientos'}`;
}

export async function buildStatementWorkbook(report: StatementReport, company: string): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Estado de cuenta', {
    views: [{ state: 'frozen', ySplit: 4, showGridLines: false }],
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: '1:4' },
  });
  const currencies = [...new Set(report.sections.map((section) => section.currency))];
  const currencyName = currencies.length > 1 ? 'Peso Mexicano y Dólar Americano' : currencies[0] === 'USD' ? 'Dólar Americano' : 'Peso Mexicano';
  titles(sheet, currencyName, [company, 'Estado de Cuenta de Clientes', statementRange(report)], 4, 8);
  sheet.getRow(4).values = STATEMENT_COLUMNS;
  STATEMENT_COLUMNS.forEach((_, index) => headerCell(sheet.getCell(4, index + 1)));
  sheet.getRow(4).height = 30;
  [14, 16, 14, 28, 17, 17, 17, 13, 10, 26].forEach((width, index) => (sheet.getColumn(index + 1).width = width));

  const text = (cell: ExcelJS.Cell, value: string, bold = false) => {
    cell.value = value;
    cell.font = { name: REPORT_FONT, size: 11, bold };
  };
  const amount = (cell: ExcelJS.Cell, value: ExcelJS.CellValue, bold = false) => {
    cell.value = value;
    cell.numFmt = MONEY;
    cell.font = { name: REPORT_FONT, size: 11, bold };
    cell.border = BOX;
  };
  const summaries = new Map<string, Record<'opening' | 'charges' | 'payments' | 'closing', string[]>>();
  report.sections.forEach((section, position) => {
    if (position) sheet.addRow([]);
    const client = sheet.addRow([]);
    text(client.getCell(1), 'Cliente:', true);
    text(client.getCell(2), `${section.code}${section.currency === 'USD' ? ' · USD' : ''}`, true);
    const name = sheet.addRow([]);
    text(name.getCell(1), 'Nombre:', true);
    text(name.getCell(2), section.company, true);
    const initial = sheet.addRow([]);
    text(initial.getCell(5), 'Saldo Inicial');
    amount(initial.getCell(7), section.opening);
    initial.getCell(5).border = edges('top', 'bottom', 'left');
    initial.getCell(6).border = edges('top', 'bottom');
    initial.getCell(7).border = edges('top', 'bottom', 'right');
    const start = sheet.rowCount + 1;
    section.rows.forEach((row, index) => {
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
      const sides: Side[] = ['left', 'right'];
      if (index === 0) sides.push('top');
      if (index === section.rows.length - 1) sides.push('bottom');
      for (let column = 1; column <= STATEMENT_COLUMNS.length; column += 1) {
        added.getCell(column).font = { name: REPORT_FONT, size: 11 };
        added.getCell(column).border = edges(...sides);
      }
      for (const column of [5, 6, 7]) added.getCell(column).numFmt = MONEY;
      for (const column of [1, 8]) {
        added.getCell(column).numFmt = DAY;
        added.getCell(column).alignment = { horizontal: column === 1 ? 'left' : 'right' };
      }
    });
    const end = sheet.rowCount;
    const sumOf = (letter: string) => (end >= start ? `SUM(${letter}${start}:${letter}${end})` : '0');
    const totals = sheet.addRow([]);
    const at = totals.number;
    amount(totals.getCell(5), { formula: sumOf('E'), result: section.charges });
    amount(totals.getCell(6), { formula: sumOf('F'), result: section.payments });
    amount(totals.getCell(7), { formula: `G${initial.number}+E${at}-F${at}`, result: section.closing });
    text(sheet.addRow([]).getCell(3), 'Resumen');
    const line = (label: string, value: ExcelJS.CellValue) => {
      const row = sheet.addRow([]);
      text(row.getCell(4), label);
      amount(row.getCell(5), value);
      return `E${row.number}`;
    };
    const opening = line('Saldo Inicial', { formula: `G${initial.number}`, result: section.opening });
    const charges = line('(+) Cargos', { formula: `E${at}`, result: section.charges });
    const payments = line('(-) Abonos', { formula: `F${at}`, result: section.payments });
    const closing = line('(=) Saldo Final', { formula: `${opening}+${charges}-${payments}`, result: section.closing });
    const all = summaries.get(section.currency) ?? { opening: [], charges: [], payments: [], closing: [] };
    summaries.set(section.currency, all);
    all.opening.push(opening);
    all.charges.push(charges);
    all.payments.push(payments);
    all.closing.push(closing);
  });
  if (report.sections.length > 1) {
    for (const total of report.totals) {
      const cells = summaries.get(total.currency)!;
      sheet.addRow([]);
      text(sheet.addRow([]).getCell(3), `TOTAL REPORTE${total.currency === 'USD' ? ' USD' : ''}:`, true);
      for (const [label, key] of [['Saldo Inicial', 'opening'], ['(+) Cargos', 'charges'], ['(-) Abonos', 'payments'], ['(=) Saldo Final', 'closing']] as const) {
        const row = sheet.addRow([]);
        text(row.getCell(4), label, true);
        // Suma en cadena: SUM() de Excel solo acepta 255 celdas sueltas.
        amount(row.getCell(5), { formula: cells[key].join('+'), result: total[key] }, true);
      }
    }
  }
  if (!report.sections.length) text(sheet.addRow([]).getCell(1), 'Sin movimientos en este periodo.');
  return Buffer.from(await workbook.xlsx.writeBuffer());
}

export function statementPdfDefinition(report: StatementReport, company: string): any {
  const head = (text: string, alignment = 'left') => ({ text, bold: true, fontSize: 7.5, color: '#475569', fillColor: '#F1F5F9', alignment });
  const party = report.customer!;
  const content: any[] = [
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
    if (section.opening) content.push({ text: `Saldo inicial $${money(section.opening)}`, color: '#475569', margin: [0, 0, 0, 3] });
    if (!section.rows.length) continue;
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
  if (!report.sections.length) content.push({ text: 'Sin movimientos en este periodo.', margin: [0, 20, 0, 0] });
  return {
    pageSize: 'LETTER',
    pageMargins: [32, 32, 32, 36],
    defaultStyle: { font: 'Roboto', fontSize: 8, color: '#0F172A' },
    content,
    footer: (page: number, pages: number) => ({ text: `${page} / ${pages}`, alignment: 'center', fontSize: 7, color: '#94A3B8' }),
  };
}

export function renderPdf(definition: any): Promise<Buffer> {
  const document = new PdfPrinter(fonts).createPdfKitDocument(definition);
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    document.on('data', (chunk: Buffer) => chunks.push(chunk));
    document.on('end', () => resolve(Buffer.concat(chunks)));
    document.on('error', reject);
    document.end();
  });
}
