"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isApplicationDocument = isApplicationDocument;
exports.previousMonthStart = previousMonthStart;
exports.buildApplicationCompanies = buildApplicationCompanies;
const customer_debt_ledger_util_1 = require("./customer-debt-ledger.util");
const receivables_util_1 = require("./receivables.util");
function isApplicationDocument(document, kind) {
    return kind === 'invoice' ? !!document.invoice && document.balance > 0.009 : !document.invoice;
}
function previousMonthStart(day) {
    const [year, month] = day.split('-').map(Number);
    return new Date(Date.UTC(year, month - 2, 1)).toISOString().slice(0, 10);
}
function buildApplicationCompanies(documents, parties, today, search, kind = 'invoice') {
    const term = search?.trim().toLowerCase();
    const groups = new Map();
    for (const document of documents) {
        if (!isApplicationDocument(document, kind))
            continue;
        const amount = kind === 'remission' ? document.total : document.balance;
        const party = parties.get(document.customer_id);
        if (!party)
            continue;
        const key = (0, receivables_util_1.receivableGroupKey)(party);
        let group = groups.get(key);
        if (!group) {
            group = {
                row: {
                    key,
                    customer_id: party.customer_id,
                    name: key.startsWith('customer:') && party.code !== party.company ? `${party.company} · ${party.code}` : party.company,
                    rfc: party.rfc,
                    branches: 0,
                    pending: 0,
                    pending_usd: 0,
                    overdue: 0,
                    invoices: 0,
                    remissions: 0,
                },
                branches: new Set(),
                invoices: new Set(),
                matches: !term,
            };
            groups.set(key, group);
        }
        const { row } = group;
        group.branches.add(party.customer_id);
        if (document.currency === 'USD')
            row.pending_usd = (0, customer_debt_ledger_util_1.roundDebtMoney)(row.pending_usd + amount);
        else {
            row.pending = (0, customer_debt_ledger_util_1.roundDebtMoney)(row.pending + amount);
            if ((0, receivables_util_1.daysBetween)(document.due_date, today) > 0)
                row.overdue = (0, customer_debt_ledger_util_1.roundDebtMoney)(row.overdue + document.balance);
        }
        if (document.invoice_id)
            group.invoices.add(document.invoice_id);
        else
            row.remissions += 1;
        group.matches ||= [party.code, party.company, party.rfc, document.folio, document.invoice].some((value) => value?.toLowerCase().includes(term));
    }
    return [...groups.values()]
        .filter((group) => group.matches)
        .map((group) => ({ ...group.row, branches: group.branches.size, invoices: group.invoices.size }))
        .sort((a, b) => b.pending - a.pending || a.name.localeCompare(b.name, 'es'));
}
//# sourceMappingURL=payment-application.util.js.map