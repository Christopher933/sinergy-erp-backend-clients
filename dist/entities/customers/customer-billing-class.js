"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CUSTOMER_BILLING_CLASS_LABELS = exports.CUSTOMER_BILLING_CLASSES = void 0;
exports.classUsesRemission = classUsesRemission;
exports.classIsPublic = classIsPublic;
exports.classIsCredit = classIsCredit;
exports.CUSTOMER_BILLING_CLASSES = [
    'invoice_credit',
    'invoice_cash',
    'remission_credit',
    'remission_cash',
    'public_credit',
    'public_cash',
];
exports.CUSTOMER_BILLING_CLASS_LABELS = {
    invoice_credit: 'Factura crédito',
    invoice_cash: 'Factura contado',
    remission_credit: 'Remisión crédito',
    remission_cash: 'Remisión contado',
    public_credit: 'Factura público crédito',
    public_cash: 'Factura público contado',
};
function classUsesRemission(value) {
    return !!value?.startsWith('remission_');
}
function classIsPublic(value) {
    return !!value?.startsWith('public_');
}
function classIsCredit(value, creditCustomer) {
    return value ? value.endsWith('_credit') : creditCustomer;
}
//# sourceMappingURL=customer-billing-class.js.map