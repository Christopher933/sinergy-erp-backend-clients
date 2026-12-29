"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.estimateVat = estimateVat;
exports.estimateIncomeTax = estimateIncomeTax;
exports.dueDate = dueDate;
const ledger_postings_util_1 = require("./ledger-postings.util");
function estimateVat(months, month, opening) {
    let credit = (0, ledger_postings_util_1.round2)(opening);
    let result = { collected: 0, paid: 0, credit_used: 0, payable: 0, credit_left: credit };
    for (const row of months.slice(0, month)) {
        const used = (0, ledger_postings_util_1.round2)(Math.min(credit, Math.max(0, row.difference)));
        const left = (0, ledger_postings_util_1.round2)(credit - used + Math.max(0, -row.difference));
        result = {
            collected: row.collected,
            paid: row.paid,
            credit_used: used,
            payable: (0, ledger_postings_util_1.round2)(Math.max(0, row.difference) - used),
            credit_left: left,
        };
        credit = left;
    }
    return result;
}
const CORPORATE_RATE = 0.3;
function estimateIncomeTax(input) {
    if (input.coefficient === null)
        return null;
    const profit = (0, ledger_postings_util_1.round2)(Math.max(0, input.income) * input.coefficient);
    const base = (0, ledger_postings_util_1.round2)(Math.max(0, profit - input.losses));
    const tax = (0, ledger_postings_util_1.round2)(base * CORPORATE_RATE);
    return { ...input, profit, base, tax, payable: (0, ledger_postings_util_1.round2)(Math.max(0, tax - input.previous_payments)) };
}
const pad = (value) => String(value).padStart(2, '0');
function dueDate(kind, period, isCompany) {
    const [year, month] = period.split('-').map(Number);
    const on = (monthsLater, day) => {
        const date = new Date(Date.UTC(year, month - 1 + monthsLater, 1));
        const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
        return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(Math.min(day, last))}`;
    };
    switch (kind) {
        case 'monthly_taxes':
            return on(1, 17);
        case 'diot':
            return on(1, 31);
        case 'annual':
            return isCompany ? `${year + 1}-03-31` : `${year + 1}-04-30`;
        default:
            return on(2, isCompany ? 3 : 5);
    }
}
//# sourceMappingURL=tax-estimate.util.js.map