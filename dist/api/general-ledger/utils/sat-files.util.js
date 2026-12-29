"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.satFileName = exports.invalidSatAccounts = exports.escapeXml = exports.SAT_LEVELS = void 0;
exports.accountLevels = accountLevels;
exports.reportedAccounts = reportedAccounts;
exports.catalogXml = catalogXml;
exports.trialBalanceXml = trialBalanceXml;
const sat_account_codes_1 = require("./sat-account-codes");
exports.SAT_LEVELS = 2;
const NAMESPACE = 'http://www.sat.gob.mx/esquemas/ContabilidadE/1_3';
const escapeXml = (value) => value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
exports.escapeXml = escapeXml;
const attributes = (values) => Object.entries(values)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => ` ${key}="${(0, exports.escapeXml)(String(value))}"`)
    .join('');
function accountLevels(accounts) {
    const byId = new Map(accounts.map((account) => [account.id, account]));
    return new Map(accounts.map((account) => {
        let level = 1;
        for (let parent = account.parent_id && byId.get(account.parent_id); parent && level < 10; level++) {
            parent = parent.parent_id ? byId.get(parent.parent_id) : undefined;
        }
        return [account.id, level];
    }));
}
function reportedAccounts(accounts) {
    const levels = accountLevels(accounts);
    return accounts
        .map((account) => ({ ...account, level: levels.get(account.id) }))
        .filter((account) => account.level <= exports.SAT_LEVELS)
        .sort((a, b) => a.code.localeCompare(b.code, 'es', { numeric: true }));
}
const invalidSatAccounts = (accounts) => reportedAccounts(accounts).filter((account) => !sat_account_codes_1.SAT_ACCOUNT_CODES.has(account.sat_code ?? ''));
exports.invalidSatAccounts = invalidSatAccounts;
function document(prefix, node, root, scope, extra, body) {
    const [year, month] = scope.period.split('-');
    return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        `<${prefix}:${root} xmlns:${prefix}="${NAMESPACE}/${node}" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"` +
            ` xsi:schemaLocation="${NAMESPACE}/${node} ${NAMESPACE}/${node}/${node}_1_3.xsd"` +
            `${attributes({ Version: '1.3', RFC: scope.rfc, Mes: month, Anio: year, ...extra })}>`,
        ...body.map((line) => `  ${line}`),
        `</${prefix}:${root}>`,
        '',
    ].join('\n');
}
function catalogXml(scope, accounts) {
    const codes = new Map(accounts.map((account) => [account.id, account.code]));
    return document('catalogocuentas', 'CatalogoCuentas', 'Catalogo', scope, {}, reportedAccounts(accounts).map((account) => `<catalogocuentas:Ctas${attributes({
        CodAgrup: account.sat_code ?? '',
        NumCta: account.code,
        Desc: account.name,
        SubCtaDe: account.parent_id ? codes.get(account.parent_id) : undefined,
        Nivel: account.level,
        Natur: account.nature === 'debit' ? 'D' : 'A',
    })}/>`));
}
function trialBalanceXml(scope, rows) {
    return document('BCE', 'BalanzaComprobacion', 'Balanza', scope, { TipoEnvio: 'N' }, rows
        .filter((row) => row.account_id && row.level < exports.SAT_LEVELS)
        .map((row) => `<BCE:Ctas${attributes({
        NumCta: row.code,
        SaldoIni: row.opening.toFixed(2),
        Debe: row.debit.toFixed(2),
        Haber: row.credit.toFixed(2),
        SaldoFin: row.closing.toFixed(2),
    })}/>`));
}
const satFileName = (scope, kind) => `${scope.rfc}${scope.period.replace('-', '')}${kind}`;
exports.satFileName = satFileName;
//# sourceMappingURL=sat-files.util.js.map