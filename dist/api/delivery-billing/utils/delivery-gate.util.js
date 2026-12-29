"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.departureDocuments = departureDocuments;
exports.assertReadyToDepart = assertReadyToDepart;
exports.assertCashReturned = assertCashReturned;
exports.syncShippingDocuments = syncShippingDocuments;
const common_1 = require("@nestjs/common");
const uuid_1 = require("uuid");
const credit_hold_util_1 = require("../../credit-approvals/utils/credit-hold.util");
const order_documents_util_1 = require("./order-documents.util");
async function departureDocuments(manager, rules, tenantId, shippingId) {
    if (!rules.billing_before_departure)
        return null;
    const orders = await manager.query(`SELECT DISTINCT so.id, so.folio FROM shipping_stops st JOIN inv_s_sales_orders so ON so.id = st.sales_order_id
      WHERE st.tenant_id = ? AND st.shipping_id = ?`, [tenantId, shippingId]);
    const documents = await (0, order_documents_util_1.loadOrderDocuments)(manager, tenantId, orders.map((order) => order.id));
    const missing = orders.filter((order) => !(0, order_documents_util_1.currentDocument)(documents.get(order.id))).map((order) => order.folio);
    return { total: orders.length, ready: orders.length - missing.length, missing };
}
async function assertReadyToDepart(manager, rules, tenantId, shippingId) {
    await (0, credit_hold_util_1.assertCreditReleased)(manager, rules, tenantId, { shippingId });
    const state = await departureDocuments(manager, rules, tenantId, shippingId);
    if (!state)
        return;
    if (state.missing.length) {
        throw new common_1.BadRequestException(`Falta factura o remisión de: ${state.missing.join(', ')}. Facturación debe generarla antes de iniciar el viaje.`);
    }
    await syncShippingDocuments(manager, tenantId, shippingId);
}
function assertCashReturned(rules, shipping) {
    if (!rules.cash_return || shipping.cash_closed_at)
        return;
    throw new common_1.BadRequestException('Falta que Caja reciba los documentos y el efectivo del chofer. La unidad se libera cuando Caja termine.');
}
async function syncShippingDocuments(manager, tenantId, shippingId) {
    const stops = await manager.query(`SELECT DISTINCT sales_order_id FROM shipping_stops WHERE tenant_id = ? AND shipping_id = ?`, [tenantId, shippingId]);
    const ids = stops.map((stop) => stop.sales_order_id);
    await manager.query(`DELETE FROM shipping_documents WHERE tenant_id = ? AND shipping_id = ? AND status = 'pending'
      ${ids.length ? `AND sales_order_id NOT IN (${ids.map(() => '?').join(', ')})` : ''}`, [tenantId, shippingId, ...ids]);
    const [documents, balances] = await Promise.all([
        (0, order_documents_util_1.loadOrderDocuments)(manager, tenantId, ids),
        (0, order_documents_util_1.loadOrderBalances)(manager, tenantId, ids),
    ]);
    for (const id of ids) {
        const document = (0, order_documents_util_1.currentDocument)(documents.get(id));
        if (!document)
            continue;
        const due = document.collects_cash ? balances.get(id) ?? 0 : 0;
        await manager.query(`INSERT INTO shipping_documents (id, tenant_id, shipping_id, sales_order_id, folio, kind, collects_cash, amount_due)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         folio = IF(status = 'pending', VALUES(folio), folio),
         kind = IF(status = 'pending', VALUES(kind), kind),
         collects_cash = IF(status = 'pending', VALUES(collects_cash), collects_cash)`, [(0, uuid_1.v4)(), tenantId, shippingId, id, document.folio, document.kind, document.collects_cash ? 1 : 0, due]);
    }
}
//# sourceMappingURL=delivery-gate.util.js.map