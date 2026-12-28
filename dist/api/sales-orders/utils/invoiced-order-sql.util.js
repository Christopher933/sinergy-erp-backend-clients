"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.INVOICED_ORDER_SQL = void 0;
const LIVE_INCOME_SQL = `ei.stamp_status IN ('stamped', 'cancel_pending', 'cancel_error') AND COALESCE(ei.sat_status, '') <> 'Cancelado'
  AND COALESCE(ei.tipo_comprobante, 'I') = 'I'`;
exports.INVOICED_ORDER_SQL = `(EXISTS (SELECT 1 FROM electronic_invoices ei WHERE ei.tenant_id = so.tenant_id
    AND ei.source_module = 'sales_orders' AND ei.source_id = so.id AND ${LIVE_INCOME_SQL})
  OR EXISTS (SELECT 1 FROM electronic_invoice_orders eio INNER JOIN electronic_invoices ei ON ei.id = eio.electronic_invoice_id
    WHERE eio.tenant_id = so.tenant_id AND eio.sales_order_id = so.id AND ${LIVE_INCOME_SQL})
  OR EXISTS (SELECT 1 FROM global_invoice_orders gio INNER JOIN global_invoices gi ON gi.id = gio.global_invoice_id
    WHERE gio.sales_order_id = so.id AND gi.status IN ('pending', 'active')))`;
//# sourceMappingURL=invoiced-order-sql.util.js.map