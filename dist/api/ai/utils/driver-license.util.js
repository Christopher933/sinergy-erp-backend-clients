"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DRIVER_LICENSE_INSTRUCTIONS = exports.DRIVER_LICENSE_SCHEMA = void 0;
exports.toNameCase = toNameCase;
exports.normalizeDriverLicense = normalizeDriverLicense;
const nullableString = { anyOf: [{ type: 'string' }, { type: 'null' }] };
exports.DRIVER_LICENSE_SCHEMA = {
    type: 'object',
    additionalProperties: false,
    required: [
        'is_license',
        'first_name',
        'last_name',
        'license_number',
        'license_type',
        'is_federal',
        'issuer',
        'expiry_date',
        'curp',
        'rfc',
    ],
    properties: {
        is_license: { type: 'boolean' },
        first_name: nullableString,
        last_name: nullableString,
        license_number: nullableString,
        license_type: nullableString,
        is_federal: { type: 'boolean' },
        issuer: nullableString,
        expiry_date: nullableString,
        curp: nullableString,
        rfc: nullableString,
    },
};
exports.DRIVER_LICENSE_INSTRUCTIONS = [
    'La imagen debería ser una licencia de conducir de México (federal de la SICT/SCT o estatal).',
    'Extrae los datos tal como aparecen impresos. Si un dato no se ve o no se lee con seguridad, usa null; no lo inventes.',
    '- is_license: true solo si la imagen es una licencia de conducir.',
    '- first_name: nombre(s) de pila. last_name: apellido paterno y materno.',
    '- license_number: el número o folio de la licencia, sin espacios.',
    '- license_type: tipo o categoría (por ejemplo "B", "E", "Chofer", "Automovilista").',
    '- is_federal: true si es licencia federal (SICT/SCT, autotransporte federal).',
    '- issuer: quién la expide (por ejemplo "SICT" o el estado).',
    '- expiry_date: fecha de vencimiento en formato AAAA-MM-DD; null si es permanente o no se ve.',
    '- curp y rfc: solo si aparecen impresos.',
].join('\n');
const CURP_PATTERN = /^[A-Z]{4}\d{6}[HMX][A-Z]{5}[A-Z0-9]\d$/;
const RFC_PATTERN = /^[A-ZÑ&]{4}\d{6}[A-Z0-9]{3}$/;
function cleanText(value) {
    if (typeof value !== 'string')
        return null;
    const text = value.replace(/\s+/g, ' ').trim();
    return text ? text : null;
}
function toNameCase(value) {
    if (!value)
        return null;
    return value
        .toLocaleLowerCase('es-MX')
        .replace(/(^|[\s'-])(\p{L})/gu, (_m, sep, letter) => sep + letter.toLocaleUpperCase('es-MX'));
}
function cleanDate(value) {
    const text = cleanText(value);
    if (!text || !/^\d{4}-\d{2}-\d{2}$/.test(text))
        return null;
    const date = new Date(`${text}T00:00:00Z`);
    return Number.isNaN(date.getTime()) ? null : text;
}
function normalizeDriverLicense(raw, today = new Date()) {
    const curpText = cleanText(raw.curp)?.toUpperCase().replace(/\s/g, '') ?? null;
    const curp = curpText && CURP_PATTERN.test(curpText) ? curpText : null;
    const rfcText = cleanText(raw.rfc)?.toUpperCase().replace(/[\s-]/g, '') ?? null;
    const rfc = rfcText && RFC_PATTERN.test(rfcText) ? rfcText : null;
    const expiry = cleanDate(raw.expiry_date);
    const todayKey = today.toISOString().slice(0, 10);
    return {
        is_license: raw.is_license === true,
        first_name: toNameCase(cleanText(raw.first_name)),
        last_name: toNameCase(cleanText(raw.last_name)),
        license_number: cleanText(raw.license_number)?.toUpperCase().replace(/\s/g, '').slice(0, 30) ?? null,
        license_type: cleanText(raw.license_type),
        is_federal: raw.is_federal === true,
        issuer: cleanText(raw.issuer),
        expiry_date: expiry,
        is_expired: !!expiry && expiry < todayKey,
        curp,
        rfc,
        rfc_prefix: !rfc && curp ? curp.slice(0, 10) : null,
    };
}
//# sourceMappingURL=driver-license.util.js.map