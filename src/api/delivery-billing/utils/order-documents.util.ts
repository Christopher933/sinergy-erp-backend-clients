import type { EntityManager } from 'typeorm';
import type { OrderDocumentKind } from '../../../entities/sales-orders/order-document.entity';

export interface OrderDocumentView {
  /** null = factura timbrada antes de que existieran los folios por serie. */
  id: string | null;
  sales_order_id: string;
  kind: OrderDocumentKind;
  folio: string;
  electronic_invoice_id: string | null;
  collects_cash: boolean;
  /** Solo la N de una reposición. */
  redelivery_id: string | null;
  created_at: string | null;
}

export type BillingDocument = 'invoice' | 'remission' | 'notice';
export type BillingTerms = 'cash' | 'credit';

interface OrderHint {
  is_credit?: boolean | number | null;
  delivery_payment?: string | null;
}

export function documentFolio(kind: OrderDocumentKind, number: number): string {
  return `${kind}-${number}`;
}

export function isInvoiceKind(kind: OrderDocumentKind | null | undefined): boolean {
  return kind === 'CN' || kind === 'CR';
}

/** Crédito: lo que se indicó en la orden; si no, el crédito del cliente. */
export function orderTerms(order: OrderHint, creditCustomer: boolean): BillingTerms {
  if (order.delivery_payment) return order.delivery_payment === 'credit' ? 'credit' : 'cash';
  return Number(order.is_credit) || creditCustomer ? 'credit' : 'cash';
}

/** Serie de una factura. PUE siempre es de contado; PPD depende de las condiciones. */
export function invoiceKind(xml: string, terms: BillingTerms): OrderDocumentKind {
  if (/<cfdi:Comprobante\b[^>]*\bMetodoPago="PUE"/.test(xml)) return 'CN';
  return terms === 'credit' ? 'CR' : 'CN';
}

/** Pone serie y folio en el comprobante, los traiga o no. */
export function withSeriesAndFolio(xml: string, series: string, folio: string): string {
  return xml.replace(/<cfdi:Comprobante\b[^>]*>/, (tag) =>
    tag
      .replace(/\s(?:Serie|Folio)="[^"]*"/g, '')
      .replace('<cfdi:Comprobante', `<cfdi:Comprobante Serie="${series}" Folio="${folio}"`),
  );
}

const LIVE_INVOICE = `ei.stamp_status IN ('stamped', 'cancel_pending', 'cancel_error') AND COALESCE(ei.sat_status, '') <> 'Cancelado'`;
const LIVE_INCOME = `${LIVE_INVOICE} AND COALESCE(ei.tipo_comprobante, 'I') = 'I' AND COALESCE(ei.invoice_role, 'standard') <> 'advance'`;

/** Documentos vigentes de cada orden: los de serie propia y las facturas anteriores a las series. */
export async function loadOrderDocuments(
  manager: Pick<EntityManager, 'query'>,
  tenantId: string,
  orderIds: string[],
): Promise<Map<string, OrderDocumentView[]>> {
  const result = new Map<string, OrderDocumentView[]>();
  if (!orderIds.length) return result;
  const marks = orderIds.map(() => '?').join(', ');
  const [numbered, invoices]: [any[], any[]] = await Promise.all([
    manager.query(
      `SELECT d.id, d.sales_order_id, d.kind, d.number, d.electronic_invoice_id, d.collects_cash, d.redelivery_id, d.created_at
         FROM order_documents d
         LEFT JOIN electronic_invoices ei ON ei.id = d.electronic_invoice_id
        WHERE d.tenant_id = ? AND d.sales_order_id IN (${marks}) AND d.cancelled_at IS NULL
          AND (d.electronic_invoice_id IS NULL OR (${LIVE_INVOICE}))
        ORDER BY d.created_at`,
      [tenantId, ...orderIds],
    ),
    manager.query(
      `SELECT ei.id, ei.source_id AS sales_order_id, ei.series, ei.folio, ei.uuid, ei.stamped_at, so.is_credit, so.delivery_payment
         FROM electronic_invoices ei JOIN inv_s_sales_orders so ON so.id = ei.source_id
        WHERE ei.tenant_id = ? AND ei.source_module = 'sales_orders' AND ei.source_id IN (${marks}) AND ${LIVE_INCOME}
        UNION
       SELECT ei.id, eio.sales_order_id, ei.series, ei.folio, ei.uuid, ei.stamped_at, so.is_credit, so.delivery_payment
         FROM electronic_invoice_orders eio
         JOIN electronic_invoices ei ON ei.id = eio.electronic_invoice_id
         JOIN inv_s_sales_orders so ON so.id = eio.sales_order_id
        WHERE eio.tenant_id = ? AND eio.sales_order_id IN (${marks}) AND ${LIVE_INCOME}`,
      [tenantId, ...orderIds, tenantId, ...orderIds],
    ),
  ]);
  const push = (view: OrderDocumentView) => {
    const list = result.get(view.sales_order_id) ?? [];
    list.push(view);
    result.set(view.sales_order_id, list);
  };
  for (const row of numbered) {
    push({
      id: row.id,
      sales_order_id: row.sales_order_id,
      kind: row.kind,
      folio: documentFolio(row.kind, Number(row.number)),
      electronic_invoice_id: row.electronic_invoice_id ?? null,
      collects_cash: Number(row.collects_cash) === 1,
      redelivery_id: row.redelivery_id ?? null,
      created_at: row.created_at ? new Date(row.created_at).toISOString() : null,
    });
  }
  const known = new Set(numbered.map((row) => `${row.sales_order_id}:${row.electronic_invoice_id}`));
  for (const row of invoices) {
    if (known.has(`${row.sales_order_id}:${row.id}`)) continue;
    push({
      id: null,
      sales_order_id: row.sales_order_id,
      kind: orderTerms(row, false) === 'credit' ? 'CR' : 'CN',
      folio: [row.series, row.folio].filter(Boolean).join('-') || String(row.uuid ?? '').slice(0, 8).toUpperCase(),
      electronic_invoice_id: row.id,
      collects_cash: row.delivery_payment === 'cash',
      redelivery_id: null,
      created_at: row.stamped_at ? new Date(row.stamped_at).toISOString() : null,
    });
  }
  return result;
}

/**
 * El que acompaña la entrega: la factura si ya hay; si no, el más reciente. Una reposición lleva su propia N;
 * las que se abrieron antes de esa regla siguen con el documento de la orden.
 */
export function currentDocument(
  documents: OrderDocumentView[] | undefined,
  redeliveryId?: string | null,
): OrderDocumentView | null {
  const own = redeliveryId ? documents?.find((doc) => doc.redelivery_id === redeliveryId) : undefined;
  if (own) return own;
  const original = (documents ?? []).filter((doc) => !doc.redelivery_id);
  return original.filter((doc) => isInvoiceKind(doc.kind)).at(-1) ?? original.at(-1) ?? null;
}

/** Saldo en pesos de cada orden: total menos pagos y notas de crédito vigentes. */
export async function loadOrderBalances(
  manager: Pick<EntityManager, 'query'>,
  tenantId: string,
  orderIds: string[],
): Promise<Map<string, number>> {
  if (!orderIds.length) return new Map();
  const rows: Array<{ id: string; balance: string }> = await manager.query(
    `SELECT so.id, GREATEST(0, so.total
        - COALESCE((SELECT SUM(p.amount) FROM inv_s_sales_order_payments p WHERE p.sales_order_id = so.id), 0)
        - COALESCE((SELECT SUM(ei.total) FROM electronic_invoices ei WHERE ei.source_module = 'sales_orders' AND ei.source_id = so.id
            AND ei.tipo_comprobante = 'E' AND ei.invoice_role = 'credit_note' AND ${LIVE_INVOICE}), 0)) AS balance
       FROM inv_s_sales_orders so
      WHERE so.tenant_id = ? AND so.payment_status <> 'Pagado' AND so.id IN (${orderIds.map(() => '?').join(', ')})`,
    [tenantId, ...orderIds],
  );
  return new Map(rows.map((row) => [row.id, Math.round(Number(row.balance) * 100) / 100]));
}
