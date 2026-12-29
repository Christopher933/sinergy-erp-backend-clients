import type { EntityManager } from 'typeorm';

const LIVE = `ei.stamp_status IN ('stamped', 'cancel_pending', 'cancel_error') AND COALESCE(ei.sat_status, '') <> 'Cancelado'`;

/**
 * Folio del complemento de pago vigente que cubre un pago o una factura. null = ninguno.
 * Los complementos anteriores a `metadata.documents` cubren toda la orden donde se timbraron.
 */
export async function liveComplementFolio(
  manager: Pick<EntityManager, 'query'>,
  tenantId: string,
  target: { payment_id: string; sales_order_id: string } | { invoice_id: string },
): Promise<string | null> {
  const [match, params] =
    'payment_id' in target
      ? [
          `JSON_CONTAINS(JSON_EXTRACT(ei.metadata, '$.documents'), JSON_OBJECT('payment_id', ?))
           OR (JSON_EXTRACT(ei.metadata, '$.documents') IS NULL AND ei.source_module = 'sales_orders' AND ei.source_id = ?)`,
          [target.payment_id, target.sales_order_id],
        ]
      : [
          `JSON_CONTAINS(JSON_EXTRACT(ei.metadata, '$.documents'), JSON_OBJECT('invoice_id', ?)) OR ei.related_invoice_id = ?`,
          [target.invoice_id, target.invoice_id],
        ];
  const [row]: Array<{ folio: string | null; uuid: string | null }> = await manager.query(
    `SELECT CONCAT_WS('-', NULLIF(ei.series, ''), NULLIF(ei.folio, '')) AS folio, ei.uuid
       FROM electronic_invoices ei
      WHERE ei.tenant_id = ? AND ei.tipo_comprobante = 'P' AND ${LIVE} AND (${match}) LIMIT 1`,
    [tenantId, ...params],
  );
  if (!row) return null;
  return row.folio || String(row.uuid ?? '').slice(0, 8).toUpperCase() || 'CEP';
}
