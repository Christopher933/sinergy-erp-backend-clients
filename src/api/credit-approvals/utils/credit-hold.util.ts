import { BadRequestException } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import type { CreditHoldReason, CreditHoldStatus } from '../../../entities/customers/credit-hold.entity';
import type { ControlDeskSettings } from '../../realtime/control-desk-settings.service';

type Rules = Pick<ControlDeskSettings, 'credit_hold'>;

export interface CreditCheck {
  credit_enabled: boolean;
  /** Vencido de toda la razón social, en pesos, sin contar esta orden. */
  overdue: number;
  /** Lo usado contra el límite, con esta orden incluida, en la moneda del crédito. */
  used: number;
  limit: number;
}

/** Por qué se detiene la orden; vacío = pasa sola. */
export function creditHoldReasons(check: CreditCheck): CreditHoldReason[] {
  if (!check.credit_enabled) return ['no_credit'];
  const reasons: CreditHoldReason[] = [];
  if (check.overdue > 0.009) reasons.push('overdue');
  if (check.used - check.limit > 0.01) reasons.push('limit');
  return reasons;
}

/** El acuerdo cubre la orden si sigue vigente y el adeudo total no pasa de lo pactado. */
export function agreementCovers(
  agreement: { promised_date: string; max_debt: number | string } | null | undefined,
  debt: number,
  today: string,
): boolean {
  return !!agreement && agreement.promised_date >= today && debt <= Number(agreement.max_debt) + 0.01;
}

/** Una decisión vale mientras la orden no crezca más de 10 % (el pesaje siempre mueve un poco el total). */
export function decisionStands(status: CreditHoldStatus, decidedTotal: number, total: number): boolean {
  if (status === 'rejected') return true;
  return status === 'approved' && (decidedTotal <= 0.009 || total <= decidedTotal * 1.1 + 0.01);
}

/** Candado: con la regla apagada no consulta nada. */
export async function assertCreditReleased(
  manager: Pick<EntityManager, 'query'>,
  rules: Rules,
  tenantId: string,
  target: { orderId: string } | { shippingId: string },
): Promise<void> {
  if (!rules.credit_hold) return;
  const [where, id] =
    'orderId' in target
      ? ['h.sales_order_id = ?', target.orderId]
      : ['h.sales_order_id IN (SELECT st.sales_order_id FROM shipping_stops st WHERE st.shipping_id = ?)', target.shippingId];
  const rows: Array<{ folio: string; status: CreditHoldStatus }> = await manager.query(
    `SELECT so.folio, h.status FROM sales_order_credit_holds h JOIN inv_s_sales_orders so ON so.id = h.sales_order_id
      WHERE h.tenant_id = ? AND h.status IN ('pending', 'rejected') AND ${where}`,
    [tenantId, id],
  );
  if (!rows.length) return;
  const rejected = rows.filter((row) => row.status === 'rejected').map((row) => row.folio);
  if (rejected.length) {
    throw new BadRequestException(`Cobranza no autorizó el crédito de: ${rejected.join(', ')}. Cámbiala a contado o cancélala.`);
  }
  throw new BadRequestException(`Falta que Cobranza autorice el crédito de: ${rows.map((row) => row.folio).join(', ')}.`);
}

export interface OrderCreditHold {
  status: CreditHoldStatus;
  reasons: CreditHoldReason[];
  note: string | null;
}

/** Lo que muestran la lista y el detalle de órdenes. Lo ya liberado no se menciona. */
export async function loadCreditHolds(
  manager: Pick<EntityManager, 'query'>,
  rules: Rules,
  tenantId: string,
  orderIds: string[],
): Promise<Map<string, OrderCreditHold>> {
  if (!rules.credit_hold || !orderIds.length) return new Map();
  const rows: Array<{ sales_order_id: string; status: CreditHoldStatus; reasons: string; note: string | null }> = await manager.query(
    `SELECT sales_order_id, status, reasons, note FROM sales_order_credit_holds
      WHERE tenant_id = ? AND status <> 'released' AND sales_order_id IN (${orderIds.map(() => '?').join(', ')})`,
    [tenantId, ...orderIds],
  );
  return new Map(rows.map((row) => [row.sales_order_id, { status: row.status, reasons: splitReasons(row.reasons), note: row.note }]));
}

export function splitReasons(reasons: string): CreditHoldReason[] {
  return reasons.split(',').filter(Boolean) as CreditHoldReason[];
}
