"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.expectedCash = expectedCash;
exports.summarizeReturn = summarizeReturn;
exports.closeBlockers = closeBlockers;
const order_document_entity_1 = require("../../../entities/sales-orders/order-document.entity");
const round = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
const money = (value) => `$${value.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
function expectedCash(input) {
    if (!input.collects || input.outcome === 'not_delivered')
        return 0;
    return round(Math.max(0, input.balance - input.dropped));
}
function summarizeReturn(base) {
    const counts = Object.fromEntries(order_document_entity_1.ORDER_DOCUMENT_KINDS.map((kind) => [kind, 0]));
    let received = 0;
    let missing = 0;
    let expected = 0;
    let cash = 0;
    for (const document of base.documents) {
        if (document.kind)
            counts[document.kind] += 1;
        if (document.status === 'received')
            received += 1;
        if (document.status === 'missing')
            missing += 1;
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
function closeBlockers(view) {
    const names = (list) => list.map((document) => document.folio ?? document.order_folio).join(', ');
    const blockers = [];
    const without = view.documents.filter((document) => !document.id);
    if (without.length)
        blockers.push(`Falta generar factura o remisión de: ${names(without)}.`);
    const missing = view.documents.filter((document) => document.id && document.status === 'missing');
    if (missing.length)
        blockers.push(`No aparece: ${names(missing)}. Se cierra cuando el chofer lo entregue.`);
    const pending = view.documents.filter((document) => document.id && document.status === 'pending');
    if (pending.length)
        blockers.push(`Falta revisar: ${names(pending)}.`);
    for (const document of view.documents) {
        if (document.status !== 'received' || !document.collects_cash || document.payment_id)
            continue;
        const received = document.amount_received ?? 0;
        if (received > document.balance + 0.001) {
            blockers.push(`${document.folio}: recibiste ${money(received)} y la orden solo debe ${money(document.balance)}.`);
        }
        else if (Math.abs(received - document.expected) > 0.009 && !document.notes) {
            const word = received < document.expected ? 'faltan' : 'sobran';
            blockers.push(`${document.folio}: ${word} ${money(Math.abs(received - document.expected))}. Escribe por qué.`);
        }
    }
    return blockers;
}
//# sourceMappingURL=driver-return.util.js.map