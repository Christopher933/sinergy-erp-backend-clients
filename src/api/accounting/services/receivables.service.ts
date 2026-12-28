import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { BankAccount } from '../../../entities/accounting/bank-account.entity';
import { Customer } from '../../../entities/customers/customer.entity';
import { FiscalConfiguration } from '../../../entities/billing/fiscal-configuration.entity';
import { User } from '../../../entities/users/user.entity';
import { INVOICED_ORDER_SQL } from '../../sales-orders/utils/invoiced-order-sql.util';
import { getTodayDateString, posCalendarDateSql } from '../../pos-shifts/utils/unclosed-shift-alert';
import {
  AssignCollectionAgentDto,
  QueryReceivablePaymentsDto,
  QueryReceivablesDto,
  QueryStatementDto,
  SaveBankAccountDto,
} from '../dto/receivables.dto';
import { customerDebtDisplayName, isWalkInDebtCustomer, roundDebtMoney } from '../utils/customer-debt-ledger.util';
import { pendingSaleDebt } from '../utils/pending-sale-debt.util';
import {
  agingBucketLabels,
  AgingRow,
  buildAging,
  buildStatement,
  daysBetween,
  isValidClabe,
  ReceivableDocument,
  receivableGroupKey,
  ReceivableMovement,
  ReceivableParty,
  sumAmounts,
} from '../utils/receivables.util';

const LIVE_SQL = `ei.stamp_status IN ('stamped', 'cancel_pending', 'cancel_error') AND COALESCE(ei.sat_status, '') <> 'Cancelado'`;
const DEFAULT_BUCKET_DAYS = 7;

export interface DocumentFilter {
  fiscalConfigurationId?: string;
  customerIds?: number[];
  orderIds?: string[];
  cutDate: string;
  /** Incluye lo ya pagado (estado de cuenta con todos los movimientos). */
  settled?: boolean;
  /** Suma las ya pagadas desde ese día que siguen sin factura. */
  uninvoicedSince?: string;
}

export interface CollectionAgent {
  id: string;
  name: string;
  email: string | null;
  customers: number;
}

const userName = (row: { first_name?: string | null; last_name?: string | null; email?: string | null }) =>
  [row.first_name, row.last_name].filter(Boolean).join(' ').trim() || row.email || 'Sin nombre';

/**
 * Cuentas por cobrar: antigüedad de saldos y estado de cuenta.
 * Todo sale de la orden, sus pagos y sus notas de crédito, así que la antigüedad, el estado de
 * cuenta y lo que se puede cobrar siempre dan el mismo saldo.
 */
@Injectable()
export class ReceivablesService {
  constructor(private readonly dataSource: DataSource) {}

  async aging(tenantId: string, query: QueryReceivablesDto) {
    const cutDate = query.cut_date ?? getTodayDateString();
    const bucketDays = query.bucket_days ?? DEFAULT_BUCKET_DAYS;
    const [loaded, agents] = await Promise.all([
      this.documents(tenantId, { fiscalConfigurationId: query.fiscal_configuration_id, cutDate }),
      this.agents(tenantId),
    ]);
    const documents = this.filterDocuments(loaded.documents, loaded.parties, query, cutDate);
    const rows = buildAging(documents, loaded.parties, cutDate, bucketDays);
    const currencies = [...new Set(rows.map((row) => row.currency))].sort();
    const listed = new Set(rows.flatMap((row) => row.customer_ids));
    return {
      /** Clientes que coinciden con la búsqueda y no deben: también se les saca estado de cuenta. */
      settled_customers: query.search?.trim()
        ? (await this.searchCustomers(tenantId, query.search.trim())).filter((party) => !listed.has(party.customer_id)).slice(0, 10)
        : [],
      cut_date: cutDate,
      bucket_days: bucketDays,
      bucket_labels: agingBucketLabels(bucketDays),
      rows,
      totals: currencies.map((currency) => ({
        currency,
        customers: rows.filter((row) => row.currency === currency).length,
        ...sumAmounts(rows.filter((row) => row.currency === currency)),
      })),
      agents,
      documents,
      parties: loaded.parties,
    };
  }

  async statement(tenantId: string, query: QueryStatementDto) {
    const to = query.date_to ?? getTodayDateString();
    const from = query.date_from ?? null;
    if (from && from > to) throw new BadRequestException('La fecha inicial es mayor que la final.');
    const onlyPending = query.only_pending ?? false;
    const customerIds = query.customer_id
      ? await this.relatedCustomers(tenantId, query.customer_id, query.scope ?? 'company')
      : undefined;
    const { documents, parties } = await this.documents(tenantId, {
      fiscalConfigurationId: query.fiscal_configuration_id,
      customerIds,
      cutDate: to,
      settled: !onlyPending,
    });
    const sections = buildStatement(documents, parties, { from, to }, onlyPending);
    const main = query.customer_id ? parties.get(query.customer_id) ?? (await this.party(tenantId, query.customer_id)) : null;
    const currencies = [...new Set(sections.map((section) => section.currency))].sort();
    const total = (currency: string, key: 'opening' | 'charges' | 'payments' | 'closing' | 'overdue') =>
      roundDebtMoney(sections.filter((row) => row.currency === currency).reduce((sum, row) => sum + row[key], 0));
    return {
      date_from: from,
      date_to: to,
      only_pending: onlyPending,
      customer: main,
      /** Sucursales de la razón social, aunque no deban. */
      customer_ids: customerIds ?? [],
      sections,
      totals: currencies.map((currency) => ({
        currency,
        opening: total(currency, 'opening'),
        charges: total(currency, 'charges'),
        payments: total(currency, 'payments'),
        closing: total(currency, 'closing'),
        overdue: total(currency, 'overdue'),
      })),
    };
  }

  /** Ventas por cobrar al corte, con sus movimientos. */
  async documents(
    tenantId: string,
    filter: DocumentFilter,
  ): Promise<{ documents: ReceivableDocument[]; parties: Map<number, ReceivableParty> }> {
    const where = ['so.tenant_id = ?', `so.general_status NOT IN ('Cancelada', 'En cola')`];
    const params: unknown[] = [tenantId];
    const inList = (column: string, values: Array<string | number>) => {
      where.push(`${column} IN (${values.map(() => '?').join(', ')})`);
      params.push(...values);
    };
    if (filter.fiscalConfigurationId) {
      where.push('so.fiscal_configuration_id = ?');
      params.push(filter.fiscalConfigurationId);
    }
    if (filter.customerIds) {
      if (!filter.customerIds.length) return { documents: [], parties: new Map() };
      inList('so.customer_id', filter.customerIds);
    }
    if (filter.orderIds) inList('so.id', filter.orderIds);
    if (!filter.settled) {
      where.push(`(so.payment_status = 'Pendiente' OR EXISTS (
        SELECT 1 FROM inv_s_sales_order_payments lp WHERE lp.sales_order_id = so.id AND lp.payment_date > ?)
        ${filter.uninvoicedSince ? `OR (so.created_at >= ? AND NOT ${INVOICED_ORDER_SQL})` : ''})`);
      params.push(filter.cutDate, ...(filter.uninvoicedSince ? [filter.uninvoicedSince] : []));
    }
    const rows: Array<Record<string, any>> = await this.dataSource.query(
      `SELECT so.id, so.folio, so.total, so.payment_status, so.general_status, so.is_credit,
              so.fiscal_configuration_id, so.customer_id,
              COALESCE(NULLIF(so.currency, ''), 'MXN') AS currency,
              DATE_FORMAT(${posCalendarDateSql('so.created_at')}, '%Y-%m-%d') AS day,
              c.name, c.lastname, c.company_name, c.fiscal_razon_social, c.fiscal_rfc, c.collection_agent_user_id,
              IF(cc.credit_enabled = 1, cc.credit_days, NULL) AS credit_days,
              (SELECT DATE_FORMAT(l.due_date, '%Y-%m-%d') FROM acc_customer_debt_ledger l
                WHERE l.tenant_id = so.tenant_id AND l.sales_order_id = so.id AND l.movement_type = 'charge'
                ORDER BY l.occurred_at DESC LIMIT 1) AS ledger_due,
              (SELECT MAX(q.advance_requested_total) FROM inv_s_quotations q
                WHERE q.tenant_id = so.tenant_id AND q.converted_to_sales_order_id = so.id) AS advance_requested
         FROM inv_s_sales_orders so
         INNER JOIN customers c ON c.id = so.customer_id
         LEFT JOIN customer_credits cc ON cc.tenant_id = so.tenant_id AND cc.customer_id = so.customer_id
          AND cc.fiscal_configuration_id = so.fiscal_configuration_id
        WHERE ${where.join(' AND ')}
        ORDER BY so.created_at ASC, so.id ASC`,
      params,
    );
    const orders = rows.filter((row) => row.day <= filter.cutDate && !isWalkInDebtCustomer(row as any));
    const parties = new Map<number, ReceivableParty>();
    for (const row of orders) {
      const id = Number(row.customer_id);
      const known = parties.get(id);
      const days = row.credit_days == null ? null : Number(row.credit_days);
      if (known) known.credit_days = Math.max(known.credit_days ?? 0, days ?? 0) || known.credit_days;
      else parties.set(id, toParty(id, row, days));
    }
    if (!orders.length) return { documents: [], parties };

    const ids = orders.map((order) => order.id as string);
    const marks = ids.map(() => '?').join(', ');
    const [payments, invoices] = await Promise.all([
      this.dataSource.query(
        `SELECT id, sales_order_id, amount, payment_method, reference_number, source,
                DATE_FORMAT(payment_date, '%Y-%m-%d') AS day
           FROM inv_s_sales_order_payments
          WHERE tenant_id = ? AND sales_order_id IN (${marks}) AND COALESCE(payment_method, '') <> 'credit'
          ORDER BY payment_date ASC, created_at ASC`,
        [tenantId, ...ids],
      ) as Promise<Array<Record<string, any>>>,
      this.invoicesByOrder(tenantId, ids),
    ]);
    const paymentsByOrder = groupBy(payments, (row) => row.sales_order_id);

    const documents = orders.flatMap((order): ReceivableDocument[] => {
      const own = paymentsByOrder.get(order.id) ?? [];
      const orderInvoices = invoices.get(order.id) ?? [];
      const advancePaid = sum(own.filter((row) => row.source === 'advance').map((row) => row.amount));
      const abonos = own.filter((row) => row.source !== 'advance');
      const notes = orderInvoices.filter((row) => row.invoice_role === 'credit_note');
      const pending = pendingSaleDebt(
        {
          total: order.total,
          payment_status: order.payment_status,
          general_status: order.general_status,
          credit_notes: sum(notes.map((row) => row.total)),
          advance_requested: order.advance_requested,
          advance_paid: advancePaid,
          advance_invoiced: sum(orderInvoices.filter((row) => row.invoice_role === 'advance').map((row) => row.total)),
        },
        sum(abonos.map((row) => row.amount)),
      );
      const settledMovements: ReceivableMovement[] = [
        ...abonos.map((row) => ({
          id: row.id,
          date: row.day,
          kind: 'payment' as const,
          delta: -roundDebtMoney(Number(row.amount)),
          method: row.payment_method,
          reference: row.reference_number,
        })),
        ...notes.map((row) => ({
          id: row.id,
          date: row.day,
          kind: 'credit_note' as const,
          delta: -roundDebtMoney(Number(row.total)),
          method: null,
          reference: invoiceFolio(row),
        })),
      ];
      // El cargo es lo que se debe hoy más lo ya cubierto: la suma siempre cuadra con el saldo.
      const charge = roundDebtMoney(pending - sum(settledMovements.map((row) => row.delta)));
      if (charge <= 0.009) return [];
      const movements: ReceivableMovement[] = [
        { id: `charge:${order.id}`, date: order.day, kind: 'charge', delta: charge, method: null, reference: null },
        ...settledMovements.filter((row) => row.date <= filter.cutDate),
      ];
      const balance = roundDebtMoney(sum(movements.map((row) => row.delta)));
      const income = orderInvoices.find((row) => row.tipo_comprobante === 'I' && row.invoice_role !== 'advance');
      const creditDays = order.credit_days == null ? 0 : Number(order.credit_days);
      return [
        {
          sales_order_id: order.id,
          fiscal_configuration_id: order.fiscal_configuration_id,
          customer_id: Number(order.customer_id),
          folio: order.folio,
          invoice: income ? invoiceFolio(income) : null,
          invoice_id: income?.id ?? null,
          payment_method: income ? (Number(income.is_ppd) ? 'PPD' : 'PUE') : null,
          is_credit: Number(order.is_credit) === 1 || order.credit_days != null,
          status: order.general_status,
          currency: order.currency === 'USD' ? 'USD' : 'MXN',
          date: order.day,
          due_date: order.ledger_due ?? addDays(order.day, creditDays),
          total: roundDebtMoney(Number(order.total)),
          paid: roundDebtMoney(charge - balance),
          balance,
          movements,
        },
      ];
    });
    return { documents, parties };
  }

  /** Pagos recibidos: los de aquí van juntos; los de caja o de la orden, uno por renglón. */
  async payments(tenantId: string, query: QueryReceivablePaymentsDto) {
    if (query.date_from > query.date_to) throw new BadRequestException('La fecha inicial es mayor que la final.');
    const term = query.search?.trim();
    const like = term ? `%${term.replace(/[\\%_]/g, '\\$&')}%` : null;
    const rows: Array<Record<string, any>> = await this.dataSource.query(
      `SELECT COALESCE(p.receivable_payment_id, p.id) AS id, MAX(rp.folio) AS folio,
              DATE_FORMAT(MAX(p.payment_date), '%Y-%m-%d') AS date, SUM(p.amount) AS amount, MAX(p.currency) AS currency,
              MAX(p.payment_method) AS method, MAX(p.reference_number) AS reference, MAX(p.source) AS source,
              MAX(so.customer_id) AS customer_id,
              MAX(COALESCE(NULLIF(c.fiscal_razon_social, ''), NULLIF(c.company_name, ''), TRIM(CONCAT_WS(' ', c.name, c.lastname)))) AS customer,
              GROUP_CONCAT(DISTINCT c.name ORDER BY c.name SEPARATOR ', ') AS codes,
              GROUP_CONCAT(so.folio ORDER BY so.created_at SEPARATOR ', ') AS folios, COUNT(*) AS documents,
              MAX(TRIM(CONCAT_WS(' ', u.first_name, u.last_name))) AS created_by, MAX(p.created_at) AS created_at,
              MAX(ba.name) AS account, MAX(rp.complement_status) AS complement_status, MAX(rp.complement_message) AS complement_message
         FROM inv_s_sales_order_payments p
         INNER JOIN inv_s_sales_orders so ON so.id = p.sales_order_id
         INNER JOIN customers c ON c.id = so.customer_id
         LEFT JOIN users u ON u.id = p.created_by
         LEFT JOIN acc_receivable_payments rp ON rp.id = p.receivable_payment_id
         LEFT JOIN acc_bank_accounts ba ON ba.id = rp.bank_account_id
        WHERE p.tenant_id = ? AND p.payment_date BETWEEN ? AND ? AND p.payment_method <> 'credit'
          ${query.fiscal_configuration_id ? 'AND so.fiscal_configuration_id = ?' : ''}
          ${like ? `AND (c.name LIKE ? OR c.fiscal_razon_social LIKE ? OR c.fiscal_rfc LIKE ? OR so.folio LIKE ? OR p.reference_number LIKE ? OR rp.folio LIKE ?)` : ''}
        GROUP BY COALESCE(p.receivable_payment_id, p.id)
        ORDER BY date DESC, created_at DESC LIMIT 501`,
      [
        tenantId,
        query.date_from,
        query.date_to,
        ...(query.fiscal_configuration_id ? [query.fiscal_configuration_id] : []),
        ...(like ? Array(6).fill(like) : []),
      ],
    );
    const complements = await this.complementsByPayment(tenantId, rows.filter((row) => row.complement_status === 'stamped').map((row) => row.id));
    return {
      has_more: rows.length > 500,
      payments: rows.slice(0, 500).map((row) => ({
        ...row,
        complement_id: complements.get(row.id) ?? null,
        amount: roundDebtMoney(Number(row.amount)),
        documents: Number(row.documents),
        customer_id: Number(row.customer_id),
      })),
    };
  }

  /** CEP vigente de cada pago, para abrirlo desde la lista. */
  private async complementsByPayment(tenantId: string, ids: string[]): Promise<Map<string, string>> {
    if (!ids.length) return new Map();
    const rows: Array<{ id: string; payment_id: string }> = await this.dataSource.query(
      `SELECT ei.id, JSON_UNQUOTE(JSON_EXTRACT(ei.metadata, '$.receivable_payment_id')) AS payment_id
         FROM electronic_invoices ei
        WHERE ei.tenant_id = ? AND ei.tipo_comprobante = 'P' AND ${LIVE_SQL}
          AND JSON_UNQUOTE(JSON_EXTRACT(ei.metadata, '$.receivable_payment_id')) IN (?)`,
      [tenantId, ids],
    );
    return new Map(rows.map((row) => [row.payment_id, row.id]));
  }

  // --- Agentes de cobranza ---------------------------------------------------

  async agents(tenantId: string): Promise<CollectionAgent[]> {
    const rows: Array<Record<string, any>> = await this.dataSource.query(
      `SELECT u.id, u.first_name, u.last_name, u.email,
              (SELECT COUNT(*) FROM customers c WHERE c.tenant_id = u.tenant_id AND c.collection_agent_user_id = u.id) AS customers
         FROM users u INNER JOIN user_status us ON us.id = u.status_id
        WHERE u.tenant_id = ? AND (us.code = 'active' OR EXISTS (SELECT 1 FROM customers c WHERE c.collection_agent_user_id = u.id))
        ORDER BY u.first_name, u.last_name`,
      [tenantId],
    );
    return rows.map((row) => ({ id: row.id, name: userName(row as any), email: row.email, customers: Number(row.customers) }));
  }

  async assignAgent(tenantId: string, dto: AssignCollectionAgentDto): Promise<{ updated: number }> {
    const userId = dto.user_id ?? null;
    if (userId && !(await this.dataSource.getRepository(User).exists({ where: { id: userId, tenant_id: tenantId } }))) {
      throw new BadRequestException('Ese usuario no es de esta organización.');
    }
    const result = await this.dataSource
      .createQueryBuilder()
      .update(Customer)
      .set({ collection_agent_user_id: userId })
      .where('tenant_id = :tenantId AND id IN (:...ids)', { tenantId, ids: dto.customer_ids })
      .execute();
    return { updated: result.affected ?? 0 };
  }

  /** Todos los clientes, para el Excel que se llena y se vuelve a subir. */
  async agentPortfolio(tenantId: string) {
    const rows: Array<Record<string, any>> = await this.dataSource.query(
      `SELECT c.id, c.name, c.lastname, c.company_name, c.fiscal_razon_social, c.fiscal_rfc, c.collection_agent_user_id,
              (SELECT MAX(cc.credit_days) FROM customer_credits cc WHERE cc.customer_id = c.id AND cc.credit_enabled = 1) AS credit_days
         FROM customers c WHERE c.tenant_id = ? ORDER BY c.fiscal_razon_social, c.name`,
      [tenantId],
    );
    return rows
      .filter((row) => !isWalkInDebtCustomer(row as any))
      .map((row) => toParty(Number(row.id), row, row.credit_days == null ? null : Number(row.credit_days)));
  }

  // --- Cuentas de depósito ---------------------------------------------------

  bankAccounts(tenantId: string): Promise<BankAccount[]> {
    return this.dataSource
      .getRepository(BankAccount)
      .find({ where: { tenant_id: tenantId }, order: { is_active: 'DESC', name: 'ASC' } });
  }

  async saveBankAccount(tenantId: string, dto: SaveBankAccountDto, id?: string): Promise<BankAccount> {
    const repo = this.dataSource.getRepository(BankAccount);
    const current = id ? await repo.findOne({ where: { id, tenant_id: tenantId } }) : null;
    if (id && !current) throw new NotFoundException('La cuenta no existe.');
    if (dto.account_number.length === 18 && !isValidClabe(dto.account_number)) {
      throw new BadRequestException('La CLABE no es correcta: revisa los dígitos.');
    }
    const fiscal = await this.dataSource
      .getRepository(FiscalConfiguration)
      .exists({ where: { id: dto.fiscal_configuration_id, tenant_id: tenantId } });
    if (!fiscal) throw new BadRequestException('Elige la razón social de la cuenta.');
    const same = await repo.findOne({
      where: { fiscal_configuration_id: dto.fiscal_configuration_id, account_number: dto.account_number },
    });
    if (same && same.id !== id) throw new BadRequestException('Esa cuenta ya está dada de alta.');
    return repo.save(repo.create({ ...current, ...dto, tenant_id: tenantId, is_active: dto.is_active ?? current?.is_active ?? true }));
  }

  // --- Internos --------------------------------------------------------------

  filterDocuments(
    documents: ReceivableDocument[],
    parties: Map<number, ReceivableParty>,
    query: QueryReceivablesDto,
    cutDate: string,
  ): ReceivableDocument[] {
    const term = query.search?.trim().toLowerCase();
    return documents.filter((document) => {
      const party = parties.get(document.customer_id)!;
      const overdue = daysBetween(document.due_date, cutDate) > 0;
      if (query.status === 'overdue' && !overdue) return false;
      if (query.status === 'upcoming' && overdue) return false;
      if (query.sale_type === 'credit' && !document.is_credit) return false;
      if (query.sale_type === 'cash' && document.is_credit) return false;
      if (query.agent && (party.agent_id ?? 'none') !== query.agent) return false;
      if (!term) return true;
      return [party.code, party.company, party.rfc, document.folio, document.invoice].some((value) =>
        value?.toLowerCase().includes(term),
      );
    });
  }

  private async searchCustomers(tenantId: string, term: string): Promise<ReceivableParty[]> {
    const like = `%${term.replace(/[\\%_]/g, '\\$&')}%`;
    const rows: Array<Record<string, any>> = await this.dataSource.query(
      `SELECT c.id, c.name, c.lastname, c.company_name, c.fiscal_razon_social, c.fiscal_rfc, c.collection_agent_user_id
         FROM customers c
        WHERE c.tenant_id = ? AND (CONCAT_WS(' ', c.name, c.lastname) LIKE ? OR c.company_name LIKE ? OR c.fiscal_razon_social LIKE ? OR c.fiscal_rfc LIKE ?)
        ORDER BY c.name LIMIT 30`,
      [tenantId, like, like, like, like],
    );
    return rows.filter((row) => !isWalkInDebtCustomer(row as any)).map((row) => toParty(Number(row.id), row, null));
  }

  private async party(tenantId: string, id: number): Promise<ReceivableParty> {
    const customer = await this.dataSource.getRepository(Customer).findOne({ where: { id, tenant_id: tenantId } });
    if (!customer) throw new NotFoundException('Cliente no encontrado');
    return toParty(id, customer as any, null);
  }

  /** Las sucursales comparten RFC; sin RFC propio, solo ese cliente. */
  async relatedCustomers(tenantId: string, id: number, scope: 'company' | 'branch'): Promise<number[]> {
    const party = await this.party(tenantId, id);
    if (scope === 'branch' || !receivableGroupKey(party).startsWith('rfc:')) return [id];
    const rows: Array<{ id: number }> = await this.dataSource.query(
      'SELECT id FROM customers WHERE tenant_id = ? AND UPPER(TRIM(fiscal_rfc)) = ?',
      [tenantId, party.rfc!.trim().toUpperCase()],
    );
    return rows.map((row) => Number(row.id));
  }

  /** Facturas y notas vigentes por orden, también las que cubren varias órdenes. */
  private async invoicesByOrder(tenantId: string, ids: string[]): Promise<Map<string, Array<Record<string, any>>>> {
    const marks = ids.map(() => '?').join(', ');
    const columns = `ei.id, ei.series, ei.folio, ei.total, COALESCE(ei.tipo_comprobante, 'I') AS tipo_comprobante, ei.invoice_role,
      LOCATE('MetodoPago="PPD"', ei.xml_stamped) > 0 AS is_ppd,
      DATE_FORMAT(${posCalendarDateSql('ei.created_at')}, '%Y-%m-%d') AS day`;
    const [own, grouped] = await Promise.all([
      this.dataSource.query(
        `SELECT ei.source_id AS order_id, ${columns} FROM electronic_invoices ei
          WHERE ei.tenant_id = ? AND ei.source_module = 'sales_orders' AND ei.source_id IN (${marks}) AND ${LIVE_SQL}
          ORDER BY ei.total DESC`,
        [tenantId, ...ids],
      ),
      this.dataSource.query(
        `SELECT eio.sales_order_id AS order_id, ${columns} FROM electronic_invoice_orders eio
          INNER JOIN electronic_invoices ei ON ei.id = eio.electronic_invoice_id
          WHERE eio.tenant_id = ? AND eio.sales_order_id IN (${marks}) AND ei.source_id <> eio.sales_order_id
            AND COALESCE(ei.tipo_comprobante, 'I') = 'I' AND ${LIVE_SQL}`,
        [tenantId, ...ids],
      ),
    ]);
    return groupBy([...own, ...grouped], (row) => row.order_id);
  }
}

function toParty(id: number, row: Record<string, any>, creditDays: number | null): ReceivableParty {
  const code = [row.name, row.lastname].filter(Boolean).join(' ').trim();
  const company = customerDebtDisplayName(row);
  return {
    customer_id: id,
    code: code || company,
    company,
    rfc: row.fiscal_rfc?.trim() || null,
    agent_id: row.collection_agent_user_id ?? null,
    credit_days: creditDays,
  };
}

function invoiceFolio(row: Record<string, any>): string {
  return [row.series, row.folio].filter(Boolean).join('-') || 'Sin folio';
}

function sum(values: Array<number | string | null | undefined>): number {
  return roundDebtMoney(values.reduce<number>((total, value) => total + Number(value || 0), 0));
}

function addDays(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

function groupBy<T>(rows: T[], key: (row: T) => string): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const row of rows) map.set(key(row), [...(map.get(key(row)) ?? []), row]);
  return map;
}

export type AgingReport = Awaited<ReturnType<ReceivablesService['aging']>>;
export type StatementReport = Awaited<ReturnType<ReceivablesService['statement']>>;
export type { AgingRow };
