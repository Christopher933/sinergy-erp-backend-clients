"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.receivableGroupKey = receivableGroupKey;
exports.daysBetween = daysBetween;
exports.agingBucket = agingBucket;
exports.agingBucketLabels = agingBucketLabels;
exports.emptyAmounts = emptyAmounts;
exports.buildAging = buildAging;
exports.sumAmounts = sumAmounts;
exports.buildStatement = buildStatement;
exports.isValidClabe = isValidClabe;
const customer_debt_ledger_util_1 = require("./customer-debt-ledger.util");
const GENERIC_RFC = new Set(['XAXX010101000', 'XEXX010101000']);
function receivableGroupKey(party) {
    const rfc = party.rfc?.trim().toUpperCase() ?? '';
    if (rfc.length >= 12 && !GENERIC_RFC.has(rfc))
        return `rfc:${rfc}`;
    return `customer:${party.customer_id}`;
}
function daysBetween(from, to) {
    return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}
function agingBucket(days, size) {
    return Math.min(3, Math.max(0, Math.ceil(days / size) - 1));
}
function agingBucketLabels(size) {
    return [`0–${size}`, `${size + 1}–${size * 2}`, `${size * 2 + 1}–${size * 3}`, `${size * 3 + 1} o más`];
}
function emptyAmounts() {
    return {
        overdue: 0,
        overdue_buckets: [0, 0, 0, 0],
        upcoming: 0,
        upcoming_buckets: [0, 0, 0, 0],
        total: 0,
        documents: 0,
        max_days_overdue: 0,
    };
}
function addDocument(target, balance, days, size) {
    const bucket = agingBucket(Math.abs(days), size);
    if (days > 0) {
        target.overdue = (0, customer_debt_ledger_util_1.roundDebtMoney)(target.overdue + balance);
        target.overdue_buckets[bucket] = (0, customer_debt_ledger_util_1.roundDebtMoney)(target.overdue_buckets[bucket] + balance);
        target.max_days_overdue = Math.max(target.max_days_overdue, days);
    }
    else {
        target.upcoming = (0, customer_debt_ledger_util_1.roundDebtMoney)(target.upcoming + balance);
        target.upcoming_buckets[bucket] = (0, customer_debt_ledger_util_1.roundDebtMoney)(target.upcoming_buckets[bucket] + balance);
    }
    target.total = (0, customer_debt_ledger_util_1.roundDebtMoney)(target.total + balance);
    target.documents += 1;
}
function buildAging(documents, parties, cutDate, bucketDays) {
    const groups = new Map();
    const blank = (key, party, currency, code) => ({
        ...emptyAmounts(),
        key,
        currency,
        customer_id: party.customer_id,
        customer_ids: [],
        name: party.company,
        code,
        rfc: party.rfc,
        agent_ids: [],
        credit_days: party.credit_days,
        branches: [],
    });
    for (const document of documents) {
        if (document.balance <= 0.009)
            continue;
        const party = parties.get(document.customer_id);
        if (!party)
            continue;
        const key = `${receivableGroupKey(party)}|${document.currency}`;
        const group = groups.get(key) ?? blank(key, party, document.currency, null);
        groups.set(key, group);
        let branch = group.branches.find((row) => row.customer_id === party.customer_id);
        if (!branch) {
            branch = blank(`${key}|${party.customer_id}`, party, document.currency, party.code);
            branch.customer_ids = [party.customer_id];
            branch.agent_ids = [party.agent_id];
            group.branches.push(branch);
            group.customer_ids.push(party.customer_id);
            if (!group.agent_ids.includes(party.agent_id))
                group.agent_ids.push(party.agent_id);
            group.credit_days = Math.max(group.credit_days ?? 0, party.credit_days ?? 0) || group.credit_days;
        }
        const days = daysBetween(document.due_date, cutDate);
        addDocument(group, document.balance, days, bucketDays);
        addDocument(branch, document.balance, days, bucketDays);
    }
    const rows = [...groups.values()];
    for (const row of rows) {
        row.branches.sort((a, b) => (a.code ?? '').localeCompare(b.code ?? '', 'es'));
        if (row.branches.length === 1)
            row.code = row.branches[0].code;
    }
    return rows.sort((a, b) => a.name.localeCompare(b.name, 'es') || a.currency.localeCompare(b.currency));
}
function sumAmounts(rows) {
    const total = emptyAmounts();
    for (const row of rows) {
        total.overdue = (0, customer_debt_ledger_util_1.roundDebtMoney)(total.overdue + row.overdue);
        total.upcoming = (0, customer_debt_ledger_util_1.roundDebtMoney)(total.upcoming + row.upcoming);
        total.total = (0, customer_debt_ledger_util_1.roundDebtMoney)(total.total + row.total);
        total.documents += row.documents;
        total.max_days_overdue = Math.max(total.max_days_overdue, row.max_days_overdue);
        for (let i = 0; i < 4; i += 1) {
            total.overdue_buckets[i] = (0, customer_debt_ledger_util_1.roundDebtMoney)(total.overdue_buckets[i] + row.overdue_buckets[i]);
            total.upcoming_buckets[i] = (0, customer_debt_ledger_util_1.roundDebtMoney)(total.upcoming_buckets[i] + row.upcoming_buckets[i]);
        }
    }
    return total;
}
function buildStatement(documents, parties, range, onlyPending) {
    const sections = new Map();
    for (const document of documents) {
        const party = parties.get(document.customer_id);
        if (!party || (onlyPending && document.balance <= 0.009))
            continue;
        const key = `${document.customer_id}|${document.currency}`;
        const section = sections.get(key) ?? {
            key,
            customer_id: document.customer_id,
            code: party.code,
            company: party.company,
            currency: document.currency,
            opening: 0,
            charges: 0,
            payments: 0,
            closing: 0,
            overdue: 0,
            rows: [],
        };
        sections.set(key, section);
        const days = daysBetween(document.due_date, range.to);
        const base = {
            sales_order_id: document.sales_order_id,
            fiscal_configuration_id: document.fiscal_configuration_id,
            folio: document.folio,
            invoice: document.invoice,
            payment_method: document.payment_method,
            is_credit: document.is_credit,
        };
        const due = {
            balance: document.balance,
            due_date: document.due_date,
            days_overdue: document.balance > 0.009 ? days : null,
        };
        section.closing = (0, customer_debt_ledger_util_1.roundDebtMoney)(section.closing + document.balance);
        if (days > 0)
            section.overdue = (0, customer_debt_ledger_util_1.roundDebtMoney)(section.overdue + document.balance);
        if (onlyPending) {
            if (range.from && document.date < range.from) {
                section.opening = (0, customer_debt_ledger_util_1.roundDebtMoney)(section.opening + document.balance);
                continue;
            }
            section.charges = (0, customer_debt_ledger_util_1.roundDebtMoney)(section.charges + document.balance + document.paid);
            section.payments = (0, customer_debt_ledger_util_1.roundDebtMoney)(section.payments + document.paid);
            section.rows.push({
                ...base,
                ...due,
                id: document.sales_order_id,
                date: document.date,
                kind: 'charge',
                method: null,
                reference: null,
                charge: (0, customer_debt_ledger_util_1.roundDebtMoney)(document.balance + document.paid),
                payment: document.paid,
            });
            continue;
        }
        for (const movement of document.movements) {
            if (range.from && movement.date < range.from) {
                section.opening = (0, customer_debt_ledger_util_1.roundDebtMoney)(section.opening + movement.delta);
                continue;
            }
            const charge = movement.delta > 0 ? movement.delta : 0;
            const payment = movement.delta < 0 ? -movement.delta : 0;
            section.charges = (0, customer_debt_ledger_util_1.roundDebtMoney)(section.charges + charge);
            section.payments = (0, customer_debt_ledger_util_1.roundDebtMoney)(section.payments + payment);
            section.rows.push({
                ...base,
                ...(movement.kind === 'charge' ? due : { balance: null, due_date: null, days_overdue: null }),
                id: movement.id,
                date: movement.date,
                kind: movement.kind,
                method: movement.method,
                reference: movement.reference,
                charge,
                payment,
            });
        }
    }
    const list = [...sections.values()].filter((section) => section.rows.length || Math.abs(section.closing) > 0.009);
    for (const section of list) {
        section.rows.sort((a, b) => a.date.localeCompare(b.date) || a.folio.localeCompare(b.folio) || Number(b.kind === 'charge') - Number(a.kind === 'charge'));
    }
    return list.sort((a, b) => a.code.localeCompare(b.code, 'es') || a.currency.localeCompare(b.currency));
}
function isValidClabe(value) {
    if (!/^\d{18}$/.test(value))
        return false;
    const weights = [3, 7, 1];
    const sum = [...value.slice(0, 17)].reduce((total, digit, index) => total + ((Number(digit) * weights[index % 3]) % 10), 0);
    return (10 - (sum % 10)) % 10 === Number(value[17]);
}
//# sourceMappingURL=receivables.util.js.map