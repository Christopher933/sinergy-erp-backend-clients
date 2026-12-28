"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.customerSearchCondition = customerSearchCondition;
exports.razonSearchCondition = razonSearchCondition;
const SEARCH_COLUMNS = [
    'name',
    'lastname',
    'company_name',
    'fiscal_razon_social',
    'fiscal_rfc',
    'email',
    'additional_name',
    'additional_lastname',
];
const PHONE_COLUMNS = ['phone', 'additional_phone'];
const escapeLike = (text) => text.replace(/[\\%_]/g, (char) => `\\${char}`);
const digitsSql = (column) => `REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(${column}, ' ', ''), '-', ''), '(', ''), ')', ''), '+', '')`;
function customerSearchCondition(search, alias) {
    const text = search.trim().slice(0, 100);
    if (text.length < 2)
        return null;
    if (/^[\d\s()+-]+$/.test(text)) {
        const digits = text.replace(/\D/g, '');
        if (!digits)
            return null;
        const columns = PHONE_COLUMNS.map((column) => `${digitsSql(`${alias}.${column}`)} LIKE ?`);
        return {
            sql: `(${[...columns, `${alias}.name LIKE ?`].join(' OR ')})`,
            params: [...columns.map(() => `%${digits}%`), `%${escapeLike(text)}%`],
        };
    }
    const words = text.split(/\s+/).slice(0, 6);
    const params = [];
    const sql = words.map((word) => {
        const like = `%${escapeLike(word)}%`;
        return `(${[...SEARCH_COLUMNS, ...PHONE_COLUMNS]
            .map((column) => {
            params.push(like);
            return `${alias}.${column} LIKE ?`;
        })
            .join(' OR ')})`;
    });
    return { sql: `(${sql.join(' AND ')})`, params };
}
function razonSearchCondition(search, alias) {
    const text = search.trim().slice(0, 100);
    if (text.length < 2)
        return null;
    const params = [];
    const sql = text
        .split(/\s+/)
        .slice(0, 6)
        .map((word) => {
        const like = `%${escapeLike(word)}%`;
        params.push(like, like);
        return `(${alias}.fiscal_razon_social LIKE ? OR ${alias}.fiscal_rfc LIKE ?)`;
    });
    return { sql: `(${sql.join(' AND ')})`, params };
}
//# sourceMappingURL=customer-options.util.js.map