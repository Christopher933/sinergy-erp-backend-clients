import { roundDebtMoney } from './customer-debt-ledger.util';
import { daysBetween, ReceivableDocument, receivableGroupKey, ReceivableParty } from './receivables.util';

export interface ApplicationCompany {
  key: string;
  /** Cualquier sucursal de la razón social: con ella se abre el detalle. */
  customer_id: number;
  name: string;
  rfc: string | null;
  branches: number;
  /** En pesos; lo de dólares va aparte. Con remisiones, lo que falta facturar. */
  pending: number;
  pending_usd: number;
  overdue: number;
  invoices: number;
  remissions: number;
}

export type ApplicationKind = 'invoice' | 'remission';

/** Facturas con saldo para cobranza; ventas sin factura, pagadas o no, para facturar. */
export function isApplicationDocument(document: Pick<ReceivableDocument, 'invoice' | 'balance'>, kind: ApplicationKind): boolean {
  return kind === 'invoice' ? !!document.invoice && document.balance > 0.009 : !document.invoice;
}

/** Primer día del mes anterior: hasta ahí se buscan remisiones pagadas sin facturar. */
export function previousMonthStart(day: string): string {
  const [year, month] = day.split('-').map(Number);
  return new Date(Date.UTC(year, month - 2, 1)).toISOString().slice(0, 10);
}

/** Una fila por razón social. La búsqueda elige a la razón social completa: su saldo no se recorta. */
export function buildApplicationCompanies(
  documents: ReceivableDocument[],
  parties: Map<number, ReceivableParty>,
  today: string,
  search?: string,
  kind: ApplicationKind = 'invoice',
): ApplicationCompany[] {
  const term = search?.trim().toLowerCase();
  const groups = new Map<string, { row: ApplicationCompany; branches: Set<number>; invoices: Set<string>; matches: boolean }>();
  for (const document of documents) {
    if (!isApplicationDocument(document, kind)) continue;
    // Una remisión se factura completa aunque ya tenga abonos.
    const amount = kind === 'remission' ? document.total : document.balance;
    const party = parties.get(document.customer_id);
    if (!party) continue;
    const key = receivableGroupKey(party);
    let group = groups.get(key);
    if (!group) {
      group = {
        row: {
          key,
          customer_id: party.customer_id,
          // Con RFC genérico la razón social se repite: se agrega el cliente.
          name: key.startsWith('customer:') && party.code !== party.company ? `${party.company} · ${party.code}` : party.company,
          rfc: party.rfc,
          branches: 0,
          pending: 0,
          pending_usd: 0,
          overdue: 0,
          invoices: 0,
          remissions: 0,
        },
        branches: new Set(),
        invoices: new Set(),
        matches: !term,
      };
      groups.set(key, group);
    }
    const { row } = group;
    group.branches.add(party.customer_id);
    if (document.currency === 'USD') row.pending_usd = roundDebtMoney(row.pending_usd + amount);
    else {
      row.pending = roundDebtMoney(row.pending + amount);
      if (daysBetween(document.due_date, today) > 0) row.overdue = roundDebtMoney(row.overdue + document.balance);
    }
    if (document.invoice_id) group.invoices.add(document.invoice_id);
    else row.remissions += 1;
    group.matches ||= [party.code, party.company, party.rfc, document.folio, document.invoice].some((value) =>
      value?.toLowerCase().includes(term!),
    );
  }
  return [...groups.values()]
    .filter((group) => group.matches)
    .map((group) => ({ ...group.row, branches: group.branches.size, invoices: group.invoices.size }))
    .sort((a, b) => b.pending - a.pending || a.name.localeCompare(b.name, 'es'));
}
