import { BadRequestException } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import type { ControlDeskSettings } from '../../realtime/control-desk-settings.service';
import { assertCreditReleased } from '../../credit-approvals/utils/credit-hold.util';
import { currentDocument, loadOrderBalances, loadOrderDocuments } from './order-documents.util';

type Rules = Pick<ControlDeskSettings, 'billing_before_departure' | 'cash_return' | 'credit_hold'>;

export interface DepartureDocuments {
  total: number;
  ready: number;
  /** Folios de las órdenes sin documento. */
  missing: string[];
}

/** Cuántas órdenes del envío ya tienen con qué salir. null = la empresa no usa esta etapa. */
export async function departureDocuments(
  manager: Pick<EntityManager, 'query'>,
  rules: Rules,
  tenantId: string,
  shippingId: string,
): Promise<DepartureDocuments | null> {
  if (!rules.billing_before_departure) return null;
  const orders: Array<{ id: string; folio: string }> = await manager.query(
    `SELECT DISTINCT so.id, so.folio FROM shipping_stops st JOIN inv_s_sales_orders so ON so.id = st.sales_order_id
      WHERE st.tenant_id = ? AND st.shipping_id = ?`,
    [tenantId, shippingId],
  );
  const documents = await loadOrderDocuments(manager, tenantId, orders.map((order) => order.id));
  const missing = orders.filter((order) => !currentDocument(documents.get(order.id))).map((order) => order.folio);
  return { total: orders.length, ready: orders.length - missing.length, missing };
}

/** Candado de salida: crédito autorizado y documento de cada orden, según las reglas encendidas. Guarda la hoja del chofer. */
export async function assertReadyToDepart(
  manager: Pick<EntityManager, 'query'>,
  rules: Rules,
  tenantId: string,
  shippingId: string,
): Promise<void> {
  await assertCreditReleased(manager, rules, tenantId, { shippingId });
  const state = await departureDocuments(manager, rules, tenantId, shippingId);
  if (!state) return;
  if (state.missing.length) {
    throw new BadRequestException(
      `Falta factura o remisión de: ${state.missing.join(', ')}. Facturación debe generarla antes de iniciar el viaje.`,
    );
  }
  await syncShippingDocuments(manager, tenantId, shippingId);
}

/** Candado de cierre: Caja ya recibió documentos y efectivo. */
export function assertCashReturned(rules: Rules, shipping: { cash_closed_at?: Date | null }): void {
  if (!rules.cash_return || shipping.cash_closed_at) return;
  throw new BadRequestException(
    'Falta que Caja reciba los documentos y el efectivo del chofer. La unidad se libera cuando Caja termine.',
  );
}

/** Hoja del chofer: un renglón por orden. Se pone al día mientras Caja no revise ese renglón. */
export async function syncShippingDocuments(
  manager: Pick<EntityManager, 'query'>,
  tenantId: string,
  shippingId: string,
): Promise<void> {
  const stops: Array<{ sales_order_id: string }> = await manager.query(
    `SELECT DISTINCT sales_order_id FROM shipping_stops WHERE tenant_id = ? AND shipping_id = ?`,
    [tenantId, shippingId],
  );
  const ids = stops.map((stop) => stop.sales_order_id);
  // Órdenes que se movieron a otro viaje.
  await manager.query(
    `DELETE FROM shipping_documents WHERE tenant_id = ? AND shipping_id = ? AND status = 'pending'
      ${ids.length ? `AND sales_order_id NOT IN (${ids.map(() => '?').join(', ')})` : ''}`,
    [tenantId, shippingId, ...ids],
  );
  const [documents, balances] = await Promise.all([
    loadOrderDocuments(manager, tenantId, ids),
    loadOrderBalances(manager, tenantId, ids),
  ]);
  for (const id of ids) {
    const document = currentDocument(documents.get(id));
    if (!document) continue;
    const due = document.collects_cash ? balances.get(id) ?? 0 : 0;
    await manager.query(
      `INSERT INTO shipping_documents (id, tenant_id, shipping_id, sales_order_id, folio, kind, collects_cash, amount_due)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         folio = IF(status = 'pending', VALUES(folio), folio),
         kind = IF(status = 'pending', VALUES(kind), kind),
         collects_cash = IF(status = 'pending', VALUES(collects_cash), collects_cash)`,
      [uuidv4(), tenantId, shippingId, id, document.folio, document.kind, document.collects_cash ? 1 : 0, due],
    );
  }
}
