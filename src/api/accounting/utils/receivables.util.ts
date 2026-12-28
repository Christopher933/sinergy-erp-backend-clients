import { roundDebtMoney } from './customer-debt-ledger.util';

/** RFC genérico (público en general, extranjero): no identifica a un cliente. */
const GENERIC_RFC = new Set(['XAXX010101000', 'XEXX010101000']);

export type ReceivableCurrency = 'MXN' | 'USD';

export interface ReceivableParty {
  customer_id: number;
  /** Nombre corto con el que se identifica la sucursal del cliente. */
  code: string;
  company: string;
  rfc: string | null;
  agent_id: string | null;
  credit_days: number | null;
}

export type ReceivableMovementKind = 'charge' | 'payment' | 'credit_note' | 'reversal' | 'cancellation';

export interface ReceivableMovement {
  id: string;
  date: string;
  kind: ReceivableMovementKind;
  /** Positivo sube el saldo; negativo lo baja. */
  delta: number;
  method: string | null;
  reference: string | null;
}

/** Venta por cobrar con lo que se le ha movido hasta el corte. */
export interface ReceivableDocument {
  sales_order_id: string;
  fiscal_configuration_id: string;
  customer_id: number;
  folio: string;
  invoice: string | null;
  /** Varias ventas pueden compartir factura. */
  invoice_id: string | null;
  /** PUE o PPD; `null` sin factura. */
  payment_method: 'PUE' | 'PPD' | null;
  is_credit: boolean;
  status: string;
  currency: ReceivableCurrency;
  date: string;
  due_date: string;
  total: number;
  paid: number;
  balance: number;
  movements: ReceivableMovement[];
}

export interface AgingAmounts {
  overdue: number;
  /** Vencido por tramo: [1–n, n+1–2n, 2n+1–3n, más]. */
  overdue_buckets: number[];
  upcoming: number;
  upcoming_buckets: number[];
  total: number;
  documents: number;
  /** Días de atraso del documento más viejo; 0 si nada está vencido. */
  max_days_overdue: number;
}

export interface AgingRow extends AgingAmounts {
  key: string;
  currency: ReceivableCurrency;
  customer_id: number;
  customer_ids: number[];
  name: string;
  code: string | null;
  rfc: string | null;
  agent_ids: Array<string | null>;
  credit_days: number | null;
  branches: AgingRow[];
}

/** La cobranza es por razón social: las sucursales de un cliente comparten RFC. */
export function receivableGroupKey(party: Pick<ReceivableParty, 'customer_id' | 'company' | 'rfc'>): string {
  const rfc = party.rfc?.trim().toUpperCase() ?? '';
  if (rfc.length >= 12 && !GENERIC_RFC.has(rfc)) return `rfc:${rfc}`;
  return `customer:${party.customer_id}`;
}

/** Días de calendario entre dos fechas `YYYY-MM-DD` (positivo si `to` es después). */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** Tramo de antigüedad (0 a 3): con 7 días → 0–7, 8–14, 15–21 y 22 o más. */
export function agingBucket(days: number, size: number): number {
  return Math.min(3, Math.max(0, Math.ceil(days / size) - 1));
}

export function agingBucketLabels(size: number): string[] {
  return [`0–${size}`, `${size + 1}–${size * 2}`, `${size * 2 + 1}–${size * 3}`, `${size * 3 + 1} o más`];
}

export function emptyAmounts(): AgingAmounts {
  return {
    overdue: 0,
    overdue_buckets: [0, 0, 0, 0],
    upcoming: 0,
    upcoming_buckets: [0, 0, 0, 0],
    total: 0,
    documents: 0,
    max_days_overdue: 0,
  };
}

function addDocument(target: AgingAmounts, balance: number, days: number, size: number): void {
  const bucket = agingBucket(Math.abs(days), size);
  if (days > 0) {
    target.overdue = roundDebtMoney(target.overdue + balance);
    target.overdue_buckets[bucket] = roundDebtMoney(target.overdue_buckets[bucket] + balance);
    target.max_days_overdue = Math.max(target.max_days_overdue, days);
  } else {
    target.upcoming = roundDebtMoney(target.upcoming + balance);
    target.upcoming_buckets[bucket] = roundDebtMoney(target.upcoming_buckets[bucket] + balance);
  }
  target.total = roundDebtMoney(target.total + balance);
  target.documents += 1;
}

/** Antigüedad de saldos: un renglón por razón social y moneda, con sus sucursales adentro. */
export function buildAging(
  documents: ReceivableDocument[],
  parties: Map<number, ReceivableParty>,
  cutDate: string,
  bucketDays: number,
): AgingRow[] {
  const groups = new Map<string, AgingRow>();
  const blank = (key: string, party: ReceivableParty, currency: ReceivableCurrency, code: string | null): AgingRow => ({
    ...emptyAmounts(),
    key,
    currency,
    customer_id: party.customer_id,
    customer_ids: [],
    name: party.company,
    code,
    rfc: party.rfc,
    agent_ids: [],
    credit_days: party.credit_days,
    branches: [],
  });
  for (const document of documents) {
    if (document.balance <= 0.009) continue;
    const party = parties.get(document.customer_id);
    if (!party) continue;
    const key = `${receivableGroupKey(party)}|${document.currency}`;
    const group = groups.get(key) ?? blank(key, party, document.currency, null);
    groups.set(key, group);
    let branch = group.branches.find((row) => row.customer_id === party.customer_id);
    if (!branch) {
      branch = blank(`${key}|${party.customer_id}`, party, document.currency, party.code);
      branch.customer_ids = [party.customer_id];
      branch.agent_ids = [party.agent_id];
      group.branches.push(branch);
      group.customer_ids.push(party.customer_id);
      if (!group.agent_ids.includes(party.agent_id)) group.agent_ids.push(party.agent_id);
      group.credit_days = Math.max(group.credit_days ?? 0, party.credit_days ?? 0) || group.credit_days;
    }
    const days = daysBetween(document.due_date, cutDate);
    addDocument(group, document.balance, days, bucketDays);
    addDocument(branch, document.balance, days, bucketDays);
  }
  const rows = [...groups.values()];
  for (const row of rows) {
    row.branches.sort((a, b) => (a.code ?? '').localeCompare(b.code ?? '', 'es'));
    if (row.branches.length === 1) row.code = row.branches[0].code;
  }
  return rows.sort((a, b) => a.name.localeCompare(b.name, 'es') || a.currency.localeCompare(b.currency));
}

export function sumAmounts(rows: AgingAmounts[]): AgingAmounts {
  const total = emptyAmounts();
  for (const row of rows) {
    total.overdue = roundDebtMoney(total.overdue + row.overdue);
    total.upcoming = roundDebtMoney(total.upcoming + row.upcoming);
    total.total = roundDebtMoney(total.total + row.total);
    total.documents += row.documents;
    total.max_days_overdue = Math.max(total.max_days_overdue, row.max_days_overdue);
    for (let i = 0; i < 4; i += 1) {
      total.overdue_buckets[i] = roundDebtMoney(total.overdue_buckets[i] + row.overdue_buckets[i]);
      total.upcoming_buckets[i] = roundDebtMoney(total.upcoming_buckets[i] + row.upcoming_buckets[i]);
    }
  }
  return total;
}

export interface StatementRow {
  id: string;
  sales_order_id: string;
  fiscal_configuration_id: string;
  date: string;
  kind: ReceivableMovementKind;
  folio: string;
  invoice: string | null;
  payment_method: 'PUE' | 'PPD' | null;
  is_credit: boolean;
  method: string | null;
  reference: string | null;
  charge: number;
  payment: number;
  /** Saldo del documento al corte; solo en el renglón del cargo. */
  balance: number | null;
  due_date: string | null;
  days_overdue: number | null;
}

export interface StatementSection {
  key: string;
  customer_id: number;
  code: string;
  company: string;
  currency: ReceivableCurrency;
  opening: number;
  charges: number;
  payments: number;
  closing: number;
  overdue: number;
  rows: StatementRow[];
}

/**
 * Estado de cuenta por sucursal del cliente. `onlyPending`: un renglón por documento que sigue
 * debiéndose, con lo que se le ha abonado. Si no, cada cargo y abono del periodo.
 */
export function buildStatement(
  documents: ReceivableDocument[],
  parties: Map<number, ReceivableParty>,
  range: { from: string | null; to: string },
  onlyPending: boolean,
): StatementSection[] {
  const sections = new Map<string, StatementSection>();
  for (const document of documents) {
    const party = parties.get(document.customer_id);
    if (!party || (onlyPending && document.balance <= 0.009)) continue;
    const key = `${document.customer_id}|${document.currency}`;
    const section = sections.get(key) ?? {
      key,
      customer_id: document.customer_id,
      code: party.code,
      company: party.company,
      currency: document.currency,
      opening: 0,
      charges: 0,
      payments: 0,
      closing: 0,
      overdue: 0,
      rows: [],
    };
    sections.set(key, section);
    const days = daysBetween(document.due_date, range.to);
    const base = {
      sales_order_id: document.sales_order_id,
      fiscal_configuration_id: document.fiscal_configuration_id,
      folio: document.folio,
      invoice: document.invoice,
      payment_method: document.payment_method,
      is_credit: document.is_credit,
    };
    const due = {
      balance: document.balance,
      due_date: document.due_date,
      days_overdue: document.balance > 0.009 ? days : null,
    };
    section.closing = roundDebtMoney(section.closing + document.balance);
    if (days > 0) section.overdue = roundDebtMoney(section.overdue + document.balance);

    if (onlyPending) {
      if (range.from && document.date < range.from) {
        section.opening = roundDebtMoney(section.opening + document.balance);
        continue;
      }
      section.charges = roundDebtMoney(section.charges + document.balance + document.paid);
      section.payments = roundDebtMoney(section.payments + document.paid);
      section.rows.push({
        ...base,
        ...due,
        id: document.sales_order_id,
        date: document.date,
        kind: 'charge',
        method: null,
        reference: null,
        charge: roundDebtMoney(document.balance + document.paid),
        payment: document.paid,
      });
      continue;
    }
    for (const movement of document.movements) {
      if (range.from && movement.date < range.from) {
        section.opening = roundDebtMoney(section.opening + movement.delta);
        continue;
      }
      const charge = movement.delta > 0 ? movement.delta : 0;
      const payment = movement.delta < 0 ? -movement.delta : 0;
      section.charges = roundDebtMoney(section.charges + charge);
      section.payments = roundDebtMoney(section.payments + payment);
      section.rows.push({
        ...base,
        ...(movement.kind === 'charge' ? due : { balance: null, due_date: null, days_overdue: null }),
        id: movement.id,
        date: movement.date,
        kind: movement.kind,
        method: movement.method,
        reference: movement.reference,
        charge,
        payment,
      });
    }
  }
  const list = [...sections.values()].filter((section) => section.rows.length || Math.abs(section.closing) > 0.009);
  for (const section of list) {
    section.rows.sort(
      (a, b) => a.date.localeCompare(b.date) || a.folio.localeCompare(b.folio) || Number(b.kind === 'charge') - Number(a.kind === 'charge'),
    );
  }
  return list.sort((a, b) => a.code.localeCompare(b.code, 'es') || a.currency.localeCompare(b.currency));
}

/** CLABE de 18 dígitos con su dígito verificador correcto. */
export function isValidClabe(value: string): boolean {
  if (!/^\d{18}$/.test(value)) return false;
  const weights = [3, 7, 1];
  const sum = [...value.slice(0, 17)].reduce((total, digit, index) => total + ((Number(digit) * weights[index % 3]) % 10), 0);
  return (10 - (sum % 10)) % 10 === Number(value[17]);
}
