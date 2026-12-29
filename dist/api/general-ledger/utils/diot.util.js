"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isRfc = exports.DIOT_FIELDS = void 0;
exports.buildDiot = buildDiot;
exports.diotText = diotText;
const ledger_postings_util_1 = require("./ledger-postings.util");
const RFC = /^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/;
const GLOBAL_RFC = 'XAXX010101000';
const FOREIGN_RFC = 'XEXX010101000';
exports.DIOT_FIELDS = 54;
const AMOUNTS = ['base_16', 'base_8', 'base_0', 'exempt', 'vat_16', 'vat_8', 'vat_withheld'];
const isRfc = (value) => RFC.test(value ?? '');
exports.isRfc = isRfc;
function buildDiot(documents) {
    const vendors = new Map();
    const issues = [];
    for (const document of documents) {
        const name = document.name ?? 'Proveedor sin nombre';
        const rfc = (document.rfc ?? '').trim().toUpperCase();
        if (document.tax_detail.foreign || rfc === FOREIGN_RFC) {
            issues.push({ name, folio: document.folio, reason: 'Proveedor extranjero: captúralo en el portal con su pedimento' });
            continue;
        }
        if (!(0, exports.isRfc)(rfc)) {
            issues.push({ name, folio: document.folio, reason: rfc ? `El RFC ${rfc} no es válido` : 'Falta su RFC' });
            continue;
        }
        const operation = rfc === GLOBAL_RFC ? '87' : document.tax_detail.operation;
        const key = `${rfc}|${operation}`;
        let vendor = vendors.get(key);
        if (!vendor) {
            vendor = {
                rfc,
                name,
                operation,
                documents: 0,
                base_16: 0,
                base_8: 0,
                base_0: 0,
                exempt: 0,
                vat_16: 0,
                vat_8: 0,
                vat_withheld: 0,
            };
            vendors.set(key, vendor);
        }
        vendor.documents++;
        for (const field of AMOUNTS)
            vendor[field] = (0, ledger_postings_util_1.round2)(vendor[field] + Number(document.tax_detail[field] ?? 0));
    }
    const list = [...vendors.values()].sort((a, b) => a.name.localeCompare(b.name, 'es'));
    return { vendors: list, issues, vat: (0, ledger_postings_util_1.round2)(list.reduce((sum, row) => sum + row.vat_16 + row.vat_8, 0)) };
}
function diotText(diot) {
    return diot.vendors
        .map((vendor) => {
        const fields = Array(exports.DIOT_FIELDS).fill('');
        const put = (position, amount) => {
            const whole = Math.round(amount);
            if (whole > 0)
                fields[position - 1] = String(whole);
        };
        fields[0] = vendor.rfc === GLOBAL_RFC ? '15' : '04';
        fields[1] = vendor.operation;
        fields[2] = vendor.rfc;
        put(8, vendor.base_8);
        put(12, vendor.base_16);
        put(18, vendor.vat_8);
        put(22, vendor.vat_16);
        put(48, vendor.vat_withheld);
        put(50, vendor.exempt);
        put(51, vendor.base_0);
        fields[53] = '01';
        return fields.join('|');
    })
        .join('\r\n');
}
//# sourceMappingURL=diot.util.js.map