"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.finkokErrorMessage = finkokErrorMessage;
exports.stampRejectionMessage = stampRejectionMessage;
exports.satSchemaDetail = satSchemaDetail;
const BY_CODE = {
    '702': 'Finkok no reconoció el usuario o la contraseña de este ambiente. Revísalos en Configuración, integración Finkok.',
};
const ENGLISH = /\b(sorry|error|when|validating|reseller|user|please|failed|invalid|unable|password|username)\b/i;
function finkokErrorMessage(code, raw) {
    const codigo = String(code || '').trim();
    const text = String(raw || '').trim();
    const known = codigo ? BY_CODE[codigo] : undefined;
    if (known) {
        return `${codigo}: ${known}`;
    }
    if (!text || ENGLISH.test(text)) {
        return codigo
            ? `${codigo}: Finkok rechazó la operación. Revisa el ambiente y las credenciales.`
            : 'Finkok rechazó la operación. Revisa el ambiente y las credenciales.';
    }
    return codigo ? `${codigo}: ${text}` : text;
}
function stampRejectionMessage(code, raw, extra, fecha, postalCode) {
    let message = finkokErrorMessage(code, raw);
    if (String(code || '').trim() === '401' && fecha) {
        const lugar = postalCode ? `, código postal ${postalCode}` : '';
        message += `. Fecha enviada ${fecha}${lugar}. Finkok la compara con la hora de ese código postal: no puede ir adelantada ni tener más de 72 horas.`;
    }
    const detail = extra?.trim();
    if (detail) {
        message += ` ${detail}`;
    }
    return message;
}
function satSchemaDetail(extra) {
    const text = String(extra || '').trim();
    if (!text)
        return null;
    const match = /Element '(?:\{[^}]*\})?\/?([^']+)', attribute '([^']+)': \[facet '([^']+)'\] The value '([^']*)'/.exec(text);
    if (!match)
        return `Detalle del SAT: ${text}`;
    const [, element, attribute, facet, value] = match;
    if (/^Placa(VM)?$/.test(attribute)) {
        return `La placa «${value}» no es válida para el SAT: debe tener de 5 a 7 letras o números, sin guiones ni espacios. Corrígela en el camión o remolque.`;
    }
    const rule = facet === 'pattern' ? 'no tiene el formato permitido' : facet === 'enumeration' ? 'no está en el catálogo del SAT' : `no cumple la regla ${facet}`;
    return `El SAT rechazó ${attribute} = «${value}» en ${element}: ${rule}.`;
}
//# sourceMappingURL=finkok-error-message.util.js.map