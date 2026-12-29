import { BadRequestException, Injectable } from '@nestjs/common';
import JSZip from 'jszip';
import { DataSource, Not } from 'typeorm';
import type { FiscalConfiguration } from '../../../entities/billing/fiscal-configuration.entity';
import { LedgerAccount } from '../../../entities/general-ledger/ledger-account.entity';
import { LedgerEntry } from '../../../entities/general-ledger/ledger-entry.entity';
import type { LedgerTaxDetail } from '../../../entities/general-ledger/ledger-entry-document.entity';
import { LedgerFiling, LedgerFilingKind } from '../../../entities/general-ledger/ledger-filing.entity';
import { LedgerSettings, LedgerTaxProfile } from '../../../entities/general-ledger/ledger-settings.entity';
import type { FilingDto, SatFileDto, TaxProfileDto } from '../dto/general-ledger.dto';
import { VAT_SETTLEMENT } from '../general-ledger.constants';
import { buildDiot, Diot, diotText, isRfc } from '../utils/diot.util';
import { TrialBalance } from '../utils/ledger-balances.util';
import { round2 } from '../utils/ledger-postings.util';
import {
  catalogXml,
  entriesXml,
  invalidSatAccounts,
  reportedAccounts,
  REQUEST_NUMBER,
  SatEntry,
  satFileName,
  trialBalanceXml,
} from '../utils/sat-files.util';
import { dueDate, estimateIncomeTax, estimateVat, VatEstimate } from '../utils/tax-estimate.util';
import { LedgerEntriesService } from './ledger-entries.service';
import { LedgerReportsService } from './ledger-reports.service';
import { LedgerSetupService } from './ledger-setup.service';
import { ReceivedInvoicesService, ReceivedRow } from './received-invoices.service';

/** Régimen general de personas morales: el único cuyo pago provisional sale del coeficiente de utilidad. */
const GENERAL_REGIME = '601';
const EMPTY_PROFILE: LedgerTaxProfile = { profit_coefficient: null, tax_losses: 0, vat_credit: 0 };

export interface ClosingCheck {
  key: 'received' | 'pending' | 'issues' | 'drafts' | 'balanced' | 'sat_codes' | 'diot' | 'vat_vendor' | 'closed';
  ok: boolean;
  count?: number;
  amount?: number;
  /** Ejemplos de lo que falta corregir. */
  details?: string[];
}

/** Cierre del mes: qué falta, impuestos estimados, archivos para el SAT y acuses. */
@Injectable()
export class LedgerClosingService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly setup: LedgerSetupService,
    private readonly entries: LedgerEntriesService,
    private readonly reports: LedgerReportsService,
    private readonly received: ReceivedInvoicesService,
  ) {}

  async summary(tenantId: string, fiscalId: string, period: string) {
    const settings = await this.setup.requireSettings(tenantId, fiscalId);
    const fiscal = await this.setup.assertFiscal(tenantId, fiscalId);
    const year = Number(period.slice(0, 4));
    // Lo que falta se calcula leyendo la operación del mes; lo demás sale de las pólizas.
    const [pending, trial, accounts, diot, taxes, months, filings, vatEntry, received, unlinkedVat] = await Promise.all([
      this.entries.pending(tenantId, fiscalId, period),
      this.trialBalance(tenantId, fiscalId, period, '1'),
      this.accounts(fiscalId),
      this.diot(fiscalId, period, ['posted', 'draft']),
      this.taxes(tenantId, settings, fiscal, period),
      this.reports.monthStatus({ fiscal_configuration_id: fiscalId, year }),
      this.dataSource.getRepository(LedgerFiling).find({
        where: { tenant_id: tenantId, fiscal_configuration_id: fiscalId },
        order: { period: 'DESC' },
      }),
      this.vatEntry(fiscalId, period),
      this.received.list(tenantId, fiscalId, period),
      this.unlinkedVat(settings, period),
    ]);
    const month = months[Number(period.slice(5)) - 1];
    const invalid = invalidSatAccounts(accounts);
    const pendingDocuments = pending.rules.reduce((sum, rule) => sum + rule.documents, 0);
    const vatGap = round2(taxes.vat.paid - diot.vat);
    const prior = trial.rows.find((row) => !row.account_id);
    const checks: ClosingCheck[] = [
      // Solo si ya se bajó algo del SAT: sin conexión no hay con qué comparar.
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
        amount: prior ? prior.closing : round2(trial.debit - trial.credit),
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
      // Hasta un peso por proveedor es redondeo.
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

  async saveProfile(tenantId: string, dto: TaxProfileDto): Promise<LedgerTaxProfile> {
    const settings = await this.setup.requireSettings(tenantId, dto.fiscal_configuration_id);
    const profile: LedgerTaxProfile = {
      profit_coefficient: dto.profit_coefficient,
      tax_losses: dto.tax_losses,
      vat_credit: dto.vat_credit,
    };
    await this.dataSource
      .getRepository(LedgerSettings)
      .update(settings.id, { tax_profile: { ...(settings.tax_profile ?? {}), [dto.year]: profile } });
    return profile;
  }

  async saveFiling(tenantId: string, userId: string, dto: FilingDto): Promise<void> {
    await this.setup.requireSettings(tenantId, dto.fiscal_configuration_id);
    await this.dataSource.getRepository(LedgerFiling).upsert(
      {
        tenant_id: tenantId,
        fiscal_configuration_id: dto.fiscal_configuration_id,
        period: dto.period,
        kind: dto.kind,
        filed_on: dto.filed_on,
        reference: dto.reference?.trim() || null,
        amount: dto.amount ?? null,
        filed_by: userId,
      },
      ['fiscal_configuration_id', 'period', 'kind'],
    );
  }

  async removeFiling(tenantId: string, fiscalId: string, period: string, kind: LedgerFilingKind): Promise<void> {
    await this.dataSource
      .getRepository(LedgerFiling)
      .delete({ tenant_id: tenantId, fiscal_configuration_id: fiscalId, period, kind });
  }

  /** Archivo listo para subir al SAT. Solo con pólizas contabilizadas: un borrador cambiaría lo declarado. */
  async file(tenantId: string, dto: SatFileDto): Promise<{ buffer: Buffer; filename: string; type: string }> {
    await this.setup.requireSettings(tenantId, dto.fiscal_configuration_id);
    const fiscal = await this.setup.assertFiscal(tenantId, dto.fiscal_configuration_id);
    const scope = { rfc: fiscal.rfc.trim().toUpperCase(), period: dto.period };
    if (dto.kind !== 'catalog') await this.assertNoDrafts(dto.fiscal_configuration_id, dto.period);

    if (dto.kind === 'diot') {
      const diot = await this.diot(dto.fiscal_configuration_id, dto.period, ['posted']);
      if (!diot.vendors.length) throw new BadRequestException('Este mes no tiene pagos a proveedores con factura');
      return {
        buffer: Buffer.from(diotText(diot), 'utf8'),
        filename: `Operaciones_con_terceros_${scope.rfc}_${dto.period}.txt`,
        type: 'text/plain; charset=utf-8',
      };
    }

    const accounts = await this.accounts(dto.fiscal_configuration_id);
    const invalid = invalidSatAccounts(accounts);
    if (invalid.length) {
      throw new BadRequestException(
        `Falta un código agrupador válido en ${invalid.length} cuentas: ${examples(invalid.map((account) => account.code)).join(', ')}`,
      );
    }
    let xml: string;
    if (dto.kind === 'catalog') {
      xml = catalogXml(scope, accounts);
    } else if (dto.kind === 'entries') {
      const number = (dto.request_number ?? '').trim().toUpperCase();
      const order = dto.request_type === 'AF' || dto.request_type === 'FC';
      if (!(order ? REQUEST_NUMBER.order : REQUEST_NUMBER.process).test(number)) {
        throw new BadRequestException(
          order
            ? 'El número de orden lleva 3 letras, 7 números, diagonal y 2 números: ABC1234567/26'
            : 'El número de trámite lleva 2 letras y 12 números: AB123456789012',
        );
      }
      const entries = await this.satEntries(dto.fiscal_configuration_id, dto.period);
      if (!entries.length) throw new BadRequestException('Este mes no tiene pólizas contabilizadas');
      xml = entriesXml(scope, { type: dto.request_type!, number }, entries);
    } else {
      const trial = await this.trialBalance(tenantId, dto.fiscal_configuration_id, dto.period, '0');
      if (!trial.rows.length) throw new BadRequestException('Este mes no tiene saldos ni movimientos');
      xml = trialBalanceXml(scope, trial.rows);
    }
    const name = satFileName(scope, ({ catalog: 'CT', trial_balance: 'BN', entries: 'PL' } as const)[dto.kind]);
    const zip = new JSZip();
    zip.file(`${name}.xml`, xml);
    return {
      buffer: await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }),
      filename: `${name}.zip`,
      type: 'application/zip',
    };
  }

  /** Borrador que salda el IVA cobrado contra el pagado y deja lo que se debe o queda a favor. */
  async createVatEntry(tenantId: string, userId: string, fiscalId: string, period: string) {
    const settings = await this.setup.requireSettings(tenantId, fiscalId);
    if (await this.vatEntry(fiscalId, period)) throw new BadRequestException('El mes ya tiene su póliza de IVA');
    await this.assertNoDrafts(fiscalId, period);
    const vat = await this.vatEstimate(tenantId, settings, period, '0');
    if (!vat.collected && !vat.paid) throw new BadRequestException('El mes no tiene IVA cobrado ni pagado');
    const [payable, credit] = await Promise.all([
      this.setup.ensureAccount(settings, '213-001'),
      this.setup.ensureAccount(settings, '113-001'),
    ]);
    const difference = round2(vat.collected - vat.paid);
    const line = (account: string, debit: number, creditAmount: number) => ({
      account_id: account,
      debit: round2(debit),
      credit: round2(creditAmount),
      reference: `IVA ${period}`,
      description: null,
    });
    const lines = [
      line(settings.accounts.output_vat_collected!, vat.collected, 0),
      line(settings.accounts.input_vat_paid!, 0, vat.paid),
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
    await this.dataSource.getRepository(LedgerEntry).update(saved.id, { rule_key: VAT_SETTLEMENT });
    return { id: saved.id };
  }

  private vatEntry(fiscalId: string, period: string): Promise<LedgerEntry | null> {
    return this.dataSource.getRepository(LedgerEntry).findOneBy({
      fiscal_configuration_id: fiscalId,
      period,
      rule_key: VAT_SETTLEMENT,
      status: Not('cancelled'),
    });
  }

  private async taxes(tenantId: string, settings: LedgerSettings, fiscal: FiscalConfiguration, period: string) {
    const fiscalId = settings.fiscal_configuration_id;
    const year = period.slice(0, 4);
    const profile = settings.tax_profile?.[year] ?? EMPTY_PROFILE;
    const general = String(fiscal.fiscal_regime ?? '').trim() === GENERAL_REGIME;
    const [vat, [income], [payments], withheld] = await Promise.all([
      this.vatEstimate(tenantId, settings, period, '1'),
      // Ingresos nominales: las devoluciones y descuentos son deducción, no menos ingreso.
      this.dataSource.query(
        `SELECT SUM(l.credit - l.debit) AS total
         FROM gl_entries e JOIN gl_entry_lines l ON l.entry_id = e.id JOIN gl_accounts a ON a.id = l.account_id
         WHERE e.fiscal_configuration_id = ? AND e.period BETWEEN ? AND ? AND e.status IN ('posted', 'draft')
           AND a.type = 'income' AND COALESCE(a.statement_section, '') <> 'returns'`,
        [fiscalId, `${year}-01`, period],
      ),
      // El pago de enero se hace en febrero: lo que se pagó en enero es del año anterior.
      this.dataSource.query(
        `SELECT SUM(l.debit - l.credit) AS total
         FROM gl_entries e JOIN gl_entry_lines l ON l.entry_id = e.id JOIN gl_accounts a ON a.id = l.account_id
         WHERE e.fiscal_configuration_id = ? AND e.period BETWEEN ? AND ? AND e.status IN ('posted', 'draft')
           AND a.sat_code = '114.01'`,
        [fiscalId, `${year}-02`, period],
      ),
      this.dataSource.query(
        `SELECT a.name, SUM(l.credit) AS amount
         FROM gl_entries e JOIN gl_entry_lines l ON l.entry_id = e.id JOIN gl_accounts a ON a.id = l.account_id
         WHERE e.fiscal_configuration_id = ? AND e.period = ? AND e.status IN ('posted', 'draft')
           AND (a.sat_code = '216' OR a.sat_code LIKE '216.%')
         GROUP BY a.id, a.name HAVING amount > 0 ORDER BY amount DESC`,
        [fiscalId, period],
      ) as Promise<Array<{ name: string; amount: string }>>,
    ]);
    const nominal = round2(Number(income.total ?? 0));
    const withholdings = withheld.map((row) => ({ name: row.name, amount: Number(row.amount) }));
    const incomeTax = general
      ? estimateIncomeTax({
          income: nominal,
          coefficient: profile.profit_coefficient,
          losses: profile.tax_losses,
          previous_payments: round2(Math.max(0, Number(payments.total ?? 0))),
        })
      : null;
    return {
      profile,
      vat,
      income: nominal,
      /** false = el régimen usa otro cálculo y no se estima. */
      income_tax_supported: general,
      income_tax: incomeTax,
      withholdings,
      total: round2(
        vat.payable + (incomeTax?.payable ?? 0) + withholdings.reduce((sum, row) => sum + row.amount, 0),
      ),
    };
  }

  private async vatEstimate(
    tenantId: string,
    settings: LedgerSettings,
    period: string,
    drafts: string,
  ): Promise<VatEstimate> {
    const year = Number(period.slice(0, 4));
    const { months } = await this.reports.vat(tenantId, {
      fiscal_configuration_id: settings.fiscal_configuration_id,
      year,
      drafts,
    });
    return estimateVat(months, Number(period.slice(5)), settings.tax_profile?.[year]?.vat_credit ?? 0);
  }

  /** Obligaciones del mes con su fecha límite. El catálogo solo se pide la primera vez y cuando cambia. */
  private obligations(
    fiscal: FiscalConfiguration,
    period: string,
    accounts: LedgerAccount[],
    filings: LedgerFiling[],
  ) {
    const isCompany = !/f[ií]sica/i.test(fiscal.persona_type ?? '');
    const lastCatalog = filings.find((filing) => filing.kind === 'catalog' && filing.period <= period);
    const reported = reportedAccounts(accounts);
    const catalogNeeded =
      !lastCatalog ||
      lastCatalog.period === period ||
      reported.some((account) => account.updated_at > lastCatalog.updated_at);
    const kinds: LedgerFilingKind[] = [
      'monthly_taxes',
      'diot',
      ...(catalogNeeded ? (['catalog'] as const) : []),
      'trial_balance',
      ...(period.endsWith('-12') ? (['annual'] as const) : []),
    ];
    return kinds.map((kind) => {
      const filing = filings.find((item) => item.kind === kind && item.period === period);
      return {
        kind,
        due_on: dueDate(kind, period, isCompany),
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

  private async diot(fiscalId: string, period: string, statuses: string[]): Promise<Diot> {
    const rows: Array<{ rfc: string | null; name: string | null; folio: string | null; tax_detail: unknown }> =
      await this.dataSource.query(
        `SELECT d.rfc, d.name, COALESCE(d.invoice_folio, d.folio) AS folio, d.tax_detail
         FROM gl_entries e JOIN gl_entry_documents d ON d.entry_id = e.id
         WHERE e.fiscal_configuration_id = ? AND e.period = ? AND e.status IN (?) AND d.active_key = 1
           AND d.tax_detail IS NOT NULL
         ORDER BY d.date, d.folio`,
        [fiscalId, period, statuses],
      );
    return buildDiot(
      rows.map((row) => ({
        ...row,
        tax_detail: (typeof row.tax_detail === 'string' ? JSON.parse(row.tax_detail) : row.tax_detail) as LedgerTaxDetail,
      })),
    );
  }

  /** Pólizas que cargan IVA pagado y no traen la factura del proveedor: son las que explican la diferencia. */
  private async unlinkedVat(settings: LedgerSettings, period: string): Promise<string[]> {
    const rows: Array<{ date: string; concept: string; vat: string }> = await this.dataSource.query(
      `SELECT e.date, e.concept, SUM(l.debit - l.credit) AS vat
       FROM gl_entries e JOIN gl_entry_lines l ON l.entry_id = e.id
       WHERE e.fiscal_configuration_id = ? AND e.period = ? AND e.status IN ('posted', 'draft') AND l.account_id = ?
         AND COALESCE(e.rule_key, '') <> ?
         AND NOT EXISTS (SELECT 1 FROM gl_entry_documents d WHERE d.entry_id = e.id AND d.tax_detail IS NOT NULL)
       GROUP BY e.id, e.date, e.concept HAVING vat > 0 ORDER BY vat DESC LIMIT 5`,
      [settings.fiscal_configuration_id, period, settings.accounts.input_vat_paid ?? '', VAT_SETTLEMENT],
    );
    return rows.map((row) => `${row.concept}: $${Number(row.vat).toLocaleString('en-US', { minimumFractionDigits: 2 })}`);
  }

  private async satEntries(fiscalId: string, period: string): Promise<SatEntry[]> {
    const entries = await this.dataSource.getRepository(LedgerEntry).find({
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
        code: accounts.get(line.account_id)!.code,
        account: accounts.get(line.account_id)!.name,
        description: line.description,
        debit: Number(line.debit),
        credit: Number(line.credit),
      })),
      invoices: entry.documents
        .filter((document) => document.uuid && isRfc(document.rfc))
        .map((document) => ({ uuid: document.uuid!, rfc: document.rfc!, total: Number(document.total) })),
    }));
  }

  private trialBalance(tenantId: string, fiscalId: string, period: string, drafts: string): Promise<TrialBalance> {
    const month = Number(period.slice(5));
    return this.reports.trialBalance(tenantId, {
      fiscal_configuration_id: fiscalId,
      year: Number(period.slice(0, 4)),
      from_month: month,
      to_month: month,
      drafts,
    });
  }

  private accounts(fiscalId: string): Promise<LedgerAccount[]> {
    return this.dataSource.getRepository(LedgerAccount).findBy({ fiscal_configuration_id: fiscalId });
  }

  private async assertNoDrafts(fiscalId: string, period: string): Promise<void> {
    const drafts = await this.dataSource.getRepository(LedgerEntry).countBy({
      fiscal_configuration_id: fiscalId,
      period,
      status: 'draft',
    });
    if (drafts) {
      throw new BadRequestException(`Primero contabiliza o elimina los ${drafts} borradores del mes`);
    }
  }
}

function receivedCheck(received: ReceivedRow[]): ClosingCheck {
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

const examples = (items: string[]): string[] => items.slice(0, 5);
