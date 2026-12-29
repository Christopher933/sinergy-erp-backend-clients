"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CUSTOMER_BILLING_CLASS_LABELS = exports.CUSTOMER_BILLING_CLASSES = void 0;
exports.classUsesRemission = classUsesRemission;
exports.classIsPublic = classIsPublic;
exports.classIsCredit = classIsCredit;
exports.CUSTOMER_BILLING_CLASSES = ['invoice_credit', 'invoice_cash', 'remission', 'public'];
exports.CUSTOMER_BILLING_CLASS_LABELS = {
    invoice_credit: 'Factura crédito',
    invoice_cash: 'Factura contado',
    remission: 'Remisión',
    public: 'Factura público',
};
function classUsesRemission(value) {
    return value === 'remission';
}
function classIsPublic(value) {
    return value === 'public';
}
function classIsCredit(value, creditCustomer) {
    if (value === 'invoice_credit')
        return true;
    return value === 'invoice_cash' ? false : creditCustomer;
}
//# sourceMappingURL=customer-billing-class.js.map