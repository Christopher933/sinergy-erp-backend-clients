import type { ShippingDocumentStatus } from '../../../entities/logistics/shipping-document.entity';
import type { StopDeliveryStatus } from '../../../entities/logistics/shipping-stop.entity';
import { ORDER_DOCUMENT_KINDS, OrderDocumentKind } from '../../../entities/sales-orders/order-document.entity';

export interface ReturnDocument {
  /** null = la orden viaja sin documento. */
  id: string | null;
  sales_order_id: string;
  order_folio: string;
  customer_name: string;
  folio: string | null;
  kind: OrderDocumentKind | null;
  collects_cash: boolean;
  /** Lo impreso en la hoja al salir. */
  amount_due: number;
  /** Lo que debe entregar según lo que recibió el cliente. */
  expected: number;
  balance: number;
  amount_received: number | null;
  outcome: StopDeliveryStatus | null;
  status: ShippingDocumentStatus;
  notes: string | null;
  payment_id: string | null;
}

export interface DriverReturnBase {
  id: string;
  folio: string | null;
  date: string;
  status: string;
  driver_name: string | null;
  unit: string | null;
  branch_name: string | null;
  route: string | null;
  started_at: string | null;
  closed_at: string | null;
  cashier_name: string | null;
  notes: string | null;
  returned_at: string | null;
  /** Órdenes con la mercancía ya revisada. */
  goods_done: number;
  /** Almacén ya aprobó todas las órdenes. */
  goods_reviewed: boolean;
  documents: ReturnDocument[];
}

export interface DriverReturnView extends DriverReturnBase {
  counts: Record<OrderDocumentKind, number>;
  received: number;
  missing: number;
  cash_expected: number;
  cash_received: number;
  /** Lo que impide cerrar. Vacío si ya cerró. */
  blockers: string[];
}

const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
const money = (value: number) => `$${value.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Efectivo por entregar: saldo menos lo que el cliente ya no quiso. No entregada = nada. */
export function expectedCash(input: {
  collects: boolean;
  outcome: StopDeliveryStatus | null;
  balance: number;
  dropped: number;
}): number {
  if (!input.collects || input.outcome === 'not_delivered') return 0;
  return round(Math.max(0, input.balance - input.dropped));
}

export function summarizeReturn(base: DriverReturnBase): DriverReturnView {
  const counts = Object.fromEntries(ORDER_DOCUMENT_KINDS.map((kind) => [kind, 0])) as Record<OrderDocumentKind, number>;
  let received = 0;
  let missing = 0;
  let expected = 0;
  let cash = 0;
  for (const document of base.documents) {
    if (document.kind) counts[document.kind] += 1;
    if (document.status === 'received') received += 1;
    if (document.status === 'missing') missing += 1;
    expected += document.expected;
    cash += document.amount_received ?? 0;
  }
  return {
    ...base,
    counts,
    received,
    missing,
    cash_expected: round(expected),
    cash_received: round(cash),
    blockers: base.closed_at ? [] : closeBlockers(base),
  };
}

/** Lo que impide cerrar, en el orden en que conviene resolverlo. */
export function closeBlockers(view: Pick<DriverReturnBase, 'documents'>): string[] {
  const names = (list: ReturnDocument[]) => list.map((document) => document.folio ?? document.order_folio).join(', ');
  const blockers: string[] = [];
  const without = view.documents.filter((document) => !document.id);
  if (without.length) blockers.push(`Falta generar factura o remisión de: ${names(without)}.`);
  const missing = view.documents.filter((document) => document.id && document.status === 'missing');
  if (missing.length) blockers.push(`No aparece: ${names(missing)}. Se cierra cuando el chofer lo entregue.`);
  const pending = view.documents.filter((document) => document.id && document.status === 'pending');
  if (pending.length) blockers.push(`Falta revisar: ${names(pending)}.`);
  for (const document of view.documents) {
    if (document.status !== 'received' || !document.collects_cash || document.payment_id) continue;
    const received = document.amount_received ?? 0;
    if (received > document.balance + 0.001) {
      blockers.push(`${document.folio}: recibiste ${money(received)} y la orden solo debe ${money(document.balance)}.`);
    } else if (Math.abs(received - document.expected) > 0.009 && !document.notes) {
      const word = received < document.expected ? 'faltan' : 'sobran';
      blockers.push(`${document.folio}: ${word} ${money(Math.abs(received - document.expected))}. Escribe por qué.`);
    }
  }
  return blockers;
}
