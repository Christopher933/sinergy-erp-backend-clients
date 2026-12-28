"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.complementAmount = complementAmount;
exports.complementDocuments = complementDocuments;
exports.complementState = complementState;
exports.matchesComplement = matchesComplement;
exports.complementFileName = complementFileName;
exports.complementFolder = complementFolder;
const round = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
const plain = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function complementAmount(payments) {
    const currencies = [...new Set(payments.map((payment) => payment.moneda))];
    if (currencies.length <= 1) {
        return { amount: round(payments.reduce((total, payment) => total + (Number(payment.monto) || 0), 0)), currency: currencies[0] ?? 'MXN' };
    }
    return {
        amount: round(payments.reduce((total, payment) => total + round((Number(payment.monto) || 0) * (Number(payment.tipoCambio) || 1)), 0)),
        currency: 'MXN',
    };
}
function complementDocuments(payments) {
    return payments.flatMap((payment) => payment.documentos.map((document) => ({
        uuid: document.uuid,
        folio: [document.serie, document.folio].filter(Boolean).join('-') || document.uuid.slice(0, 8),
        installment: Number(document.parcialidad) || 1,
        paid: Number(document.pagado) || 0,
        balance: Number(document.saldo) || 0,
        currency: document.moneda,
    })));
}
function complementState(stampStatus, satStatus) {
    if (stampStatus === 'cancelled' || satStatus === 'Cancelado')
        return 'cancelled';
    return stampStatus === 'cancel_pending' ? 'cancelling' : 'live';
}
function matchesComplement(row, search) {
    const term = plain(search.trim());
    if (!term)
        return true;
    return [row.customer, row.rfc, row.folio, row.uuid ?? '', row.reference, ...row.documents.flatMap((item) => [item.folio, item.uuid])].some((value) => plain(value).includes(term));
}
function complementFileName(row) {
    return [row.issued_at.slice(0, 10), row.folio, row.rfc, (row.uuid ?? row.id).slice(0, 8)]
        .map((part) => part.replace(/[^A-Za-z0-9&Ññ-]+/g, '-'))
        .join('_');
}
function complementFolder(row, manyIssuers, kind) {
    return [manyIssuers ? row.issuer_rfc : '', row.state === 'cancelled' ? 'Cancelados' : '', kind].filter(Boolean).join('/');
}
//# sourceMappingURL=payment-complements.util.js.map