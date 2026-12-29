import type { LedgerFilingKind } from '../../../entities/general-ledger/ledger-filing.entity';
import type { VatMonth } from './ledger-balances.util';
import { round2 } from './ledger-postings.util';

export interface VatEstimate {
  collected: number;
  paid: number;
  /** Saldo a favor de meses anteriores que se usa este mes. */
  credit_used: number;
  /** Por pagar este mes. */
  payable: number;
  /** A favor que queda para el siguiente mes. */
  credit_left: number;
}

/** IVA del mes, arrastrando desde enero lo que quedó a favor. */
export function estimateVat(months: VatMonth[], month: number, opening: number): VatEstimate {
  let credit = round2(opening);
  let result: VatEstimate = { collected: 0, paid: 0, credit_used: 0, payable: 0, credit_left: credit };
  for (const row of months.slice(0, month)) {
    const used = round2(Math.min(credit, Math.max(0, row.difference)));
    const left = round2(credit - used + Math.max(0, -row.difference));
    result = {
      collected: row.collected,
      paid: row.paid,
      credit_used: used,
      payable: round2(Math.max(0, row.difference) - used),
      credit_left: left,
    };
    credit = left;
  }
  return result;
}

const CORPORATE_RATE = 0.3;

export interface IncomeTaxInput {
  /** Ingresos nominales de enero al mes. */
  income: number;
  coefficient: number | null;
  losses: number;
  /** Pagos provisionales del mismo año ya hechos. */
  previous_payments: number;
}

export interface IncomeTaxEstimate extends IncomeTaxInput {
  profit: number;
  base: number;
  tax: number;
  payable: number;
}

/** Pago provisional de ISR, régimen general de personas morales (LISR 14). null = falta el coeficiente. */
export function estimateIncomeTax(input: IncomeTaxInput): IncomeTaxEstimate | null {
  if (input.coefficient === null) return null;
  const profit = round2(Math.max(0, input.income) * input.coefficient);
  const base = round2(Math.max(0, profit - input.losses));
  const tax = round2(base * CORPORATE_RATE);
  return { ...input, profit, base, tax, payable: round2(Math.max(0, tax - input.previous_payments)) };
}

const pad = (value: number): string => String(value).padStart(2, '0');

/**
 * Último día para presentar. Es la fecha de la regla, sin recorrerla por fines de semana ni días inhábiles:
 * así nunca se avisa de más.
 */
export function dueDate(kind: LedgerFilingKind, period: string, isCompany: boolean): string {
  const [year, month] = period.split('-').map(Number);
  const on = (monthsLater: number, day: number): string => {
    const date = new Date(Date.UTC(year, month - 1 + monthsLater, 1));
    const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
    return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(Math.min(day, last))}`;
  };
  switch (kind) {
    case 'monthly_taxes':
      return on(1, 17);
    case 'diot':
      return on(1, 31);
    case 'annual':
      return isCompany ? `${year + 1}-03-31` : `${year + 1}-04-30`;
    default:
      return on(2, isCompany ? 3 : 5);
  }
}
