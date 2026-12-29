import type { LedgerNature } from '../../../entities/general-ledger/ledger-account.entity';
import type { TrialBalanceRow } from './ledger-balances.util';
import { SAT_ACCOUNT_CODES } from './sat-account-codes';

export interface SatAccount {
  id: string;
  parent_id: string | null;
  code: string;
  name: string;
  nature: LedgerNature;
  sat_code: string | null;
}

export interface SatFileScope {
  rfc: string;
  /** AAAA-MM. */
  period: string;
}

/** Al SAT solo se reportan cuentas de mayor y su primer nivel de subcuenta (regla 2.8.1.5). */
export const SAT_LEVELS = 2;
const NAMESPACE = 'http://www.sat.gob.mx/esquemas/ContabilidadE/1_3';

export const escapeXml = (value: string): string =>
  value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const attributes = (values: Record<string, string | number | undefined>): string =>
  Object.entries(values)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => ` ${key}="${escapeXml(String(value))}"`)
    .join('');

/** Nivel de cada cuenta en el catálogo; 1 = cuenta de mayor. */
export function accountLevels(accounts: Array<Pick<SatAccount, 'id' | 'parent_id'>>): Map<string, number> {
  const byId = new Map(accounts.map((account) => [account.id, account]));
  return new Map(
    accounts.map((account) => {
      let level = 1;
      for (let parent = account.parent_id && byId.get(account.parent_id); parent && level < 10; level++) {
        parent = parent.parent_id ? byId.get(parent.parent_id) : undefined;
      }
      return [account.id, level];
    }),
  );
}

/** Cuentas que se reportan, en orden: cada una después de la que la agrupa. */
export function reportedAccounts<T extends SatAccount>(accounts: T[]): Array<T & { level: number }> {
  const levels = accountLevels(accounts);
  return accounts
    .map((account) => ({ ...account, level: levels.get(account.id)! }))
    .filter((account) => account.level <= SAT_LEVELS)
    .sort((a, b) => a.code.localeCompare(b.code, 'es', { numeric: true }));
}

/** Cuentas que el SAT rechazaría porque su código agrupador falta o no existe. */
export const invalidSatAccounts = (accounts: SatAccount[]): SatAccount[] =>
  reportedAccounts(accounts).filter((account) => !SAT_ACCOUNT_CODES.has(account.sat_code ?? ''));

function document(prefix: string, node: string, root: string, scope: SatFileScope, extra: Record<string, string>, body: string[]) {
  const [year, month] = scope.period.split('-');
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<${prefix}:${root} xmlns:${prefix}="${NAMESPACE}/${node}" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"` +
      ` xsi:schemaLocation="${NAMESPACE}/${node} ${NAMESPACE}/${node}/${node}_1_3.xsd"` +
      `${attributes({ Version: '1.3', RFC: scope.rfc, Mes: month, Anio: year, ...extra })}>`,
    ...body.map((line) => `  ${line}`),
    `</${prefix}:${root}>`,
    '',
  ].join('\n');
}

/** Catálogo de cuentas, Anexo 24 versión 1.3. */
export function catalogXml(scope: SatFileScope, accounts: SatAccount[]): string {
  const codes = new Map(accounts.map((account) => [account.id, account.code]));
  return document(
    'catalogocuentas',
    'CatalogoCuentas',
    'Catalogo',
    scope,
    {},
    reportedAccounts(accounts).map(
      (account) =>
        `<catalogocuentas:Ctas${attributes({
          CodAgrup: account.sat_code ?? '',
          NumCta: account.code,
          Desc: account.name,
          SubCtaDe: account.parent_id ? codes.get(account.parent_id) : undefined,
          Nivel: account.level,
          Natur: account.nature === 'debit' ? 'D' : 'A',
        })}/>`,
    ),
  );
}

/** Balanza de comprobación normal (TipoEnvio N), Anexo 24 versión 1.3. */
export function trialBalanceXml(scope: SatFileScope, rows: TrialBalanceRow[]): string {
  return document(
    'BCE',
    'BalanzaComprobacion',
    'Balanza',
    scope,
    { TipoEnvio: 'N' },
    rows
      .filter((row) => row.account_id && row.level < SAT_LEVELS)
      .map(
        (row) =>
          `<BCE:Ctas${attributes({
            NumCta: row.code,
            SaldoIni: row.opening.toFixed(2),
            Debe: row.debit.toFixed(2),
            Haber: row.credit.toFixed(2),
            SaldoFin: row.closing.toFixed(2),
          })}/>`,
      ),
  );
}

export interface SatEntry {
  /** Tipo y número: E-12. */
  number: string;
  date: string;
  concept: string;
  lines: Array<{ code: string; account: string; description: string | null; debit: number; credit: number }>;
  invoices: Array<{ uuid: string; rfc: string; total: number }>;
}

/** Pólizas del periodo, Anexo 24 versión 1.3. Solo se entregan cuando el SAT las pide. */
export function entriesXml(
  scope: SatFileScope,
  request: { type: 'AF' | 'FC' | 'DE' | 'CO'; number: string },
  entries: SatEntry[],
): string {
  const order = request.type === 'AF' || request.type === 'FC';
  return document(
    'PLZ',
    'PolizasPeriodo',
    'Polizas',
    scope,
    { TipoSolicitud: request.type, [order ? 'NumOrden' : 'NumTramite']: request.number },
    entries.flatMap((entry) => [
      `<PLZ:Poliza${attributes({ NumUnIdenPol: entry.number, Fecha: entry.date, Concepto: entry.concept.slice(0, 300) })}>`,
      ...entry.lines.flatMap((line, index) => {
        const open = `  <PLZ:Transaccion${attributes({
          NumCta: line.code,
          DesCta: line.account.slice(0, 100),
          Concepto: (line.description?.trim() || entry.concept).slice(0, 200),
          Debe: line.debit.toFixed(2),
          Haber: line.credit.toFixed(2),
        })}`;
        // Las facturas respaldan toda la póliza: van en su primer movimiento para no repetirlas.
        if (index || !entry.invoices.length) return [`${open}/>`];
        return [
          `${open}>`,
          ...entry.invoices.map(
            (invoice) =>
              `    <PLZ:CompNal${attributes({ UUID_CFDI: invoice.uuid, RFC: invoice.rfc, MontoTotal: invoice.total.toFixed(2) })}/>`,
          ),
          '  </PLZ:Transaccion>',
        ];
      }),
      '</PLZ:Poliza>',
    ]),
  );
}

/** Formato del número con que el SAT pide las pólizas. */
export const REQUEST_NUMBER = {
  order: /^[A-Z]{3}\d{7}\/\d{2}$/,
  process: /^[A-Z]{2}\d{12}$/,
};

/** CT = catálogo, BN = balanza normal, PL = pólizas. El XML y el ZIP llevan el mismo nombre. */
export const satFileName = (scope: SatFileScope, kind: 'CT' | 'BN' | 'PL'): string =>
  `${scope.rfc}${scope.period.replace('-', '')}${kind}`;
