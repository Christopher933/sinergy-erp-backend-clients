"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.creditHoldReasons = creditHoldReasons;
exports.agreementCovers = agreementCovers;
exports.decisionStands = decisionStands;
exports.assertCreditReleased = assertCreditReleased;
exports.loadCreditHolds = loadCreditHolds;
exports.splitReasons = splitReasons;
const common_1 = require("@nestjs/common");
function creditHoldReasons(check) {
    if (!check.credit_enabled)
        return ['no_credit'];
    const reasons = [];
    if (check.overdue > 0.009)
        reasons.push('overdue');
    if (check.used - check.limit > 0.01)
        reasons.push('limit');
    return reasons;
}
function agreementCovers(agreement, debt, today) {
    return !!agreement && agreement.promised_date >= today && debt <= Number(agreement.max_debt) + 0.01;
}
function decisionStands(status, decidedTotal, total) {
    if (status === 'rejected')
        return true;
    return status === 'approved' && (decidedTotal <= 0.009 || total <= decidedTotal * 1.1 + 0.01);
}
async function assertCreditReleased(manager, rules, tenantId, target) {
    if (!rules.credit_hold)
        return;
    const [where, id] = 'orderId' in target
        ? ['h.sales_order_id = ?', target.orderId]
        : ['h.sales_order_id IN (SELECT st.sales_order_id FROM shipping_stops st WHERE st.shipping_id = ?)', target.shippingId];
    const rows = await manager.query(`SELECT so.folio, h.status FROM sales_order_credit_holds h JOIN inv_s_sales_orders so ON so.id = h.sales_order_id
      WHERE h.tenant_id = ? AND h.status IN ('pending', 'rejected') AND ${where}`, [tenantId, id]);
    if (!rows.length)
        return;
    const rejected = rows.filter((row) => row.status === 'rejected').map((row) => row.folio);
    if (rejected.length) {
        throw new common_1.BadRequestException(`Cobranza no autorizó el crédito de: ${rejected.join(', ')}. Cámbiala a contado o cancélala.`);
    }
    throw new common_1.BadRequestException(`Falta que Cobranza autorice el crédito de: ${rows.map((row) => row.folio).join(', ')}.`);
}
async function loadCreditHolds(manager, rules, tenantId, orderIds) {
    if (!rules.credit_hold || !orderIds.length)
        return new Map();
    const rows = await manager.query(`SELECT sales_order_id, status, reasons, note FROM sales_order_credit_holds
      WHERE tenant_id = ? AND status <> 'released' AND sales_order_id IN (${orderIds.map(() => '?').join(', ')})`, [tenantId, ...orderIds]);
    return new Map(rows.map((row) => [row.sales_order_id, { status: row.status, reasons: splitReasons(row.reasons), note: row.note }]));
}
function splitReasons(reasons) {
    return reasons.split(',').filter(Boolean);
}
//# sourceMappingURL=credit-hold.util.js.map