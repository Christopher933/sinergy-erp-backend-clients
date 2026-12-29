"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DOCUMENT_CATALOG = exports.STANDARD_FORMAT = void 0;
exports.findDocument = findDocument;
exports.findFormat = findFormat;
exports.normalizeOptions = normalizeOptions;
exports.STANDARD_FORMAT = 'standard';
exports.DOCUMENT_CATALOG = [
    {
        key: 'remission',
        label: 'Remisión',
        formats: [
            { key: exports.STANDARD_FORMAT, label: 'Estándar', hint: 'El de Pólux, en una hoja.', options: [] },
            {
                key: 'promissory',
                label: 'Con pagaré',
                hint: 'Encabezado a color, claves del SAT, total con letra, pagaré para firmar y copias.',
                options: [
                    { key: 'color', label: 'Color', type: 'color', default: '#1e3a5f' },
                    { key: 'contact', label: 'Correo y teléfonos', type: 'textarea', default: '', max: 200, hint: 'Un dato por renglón.' },
                    { key: 'slogan', label: 'Lema', type: 'text', default: '', max: 80 },
                    { key: 'thanks', label: 'Despedida', type: 'text', default: 'Gracias por su preferencia.', max: 80 },
                    {
                        key: 'copies',
                        label: 'Hojas',
                        type: 'select',
                        default: 2,
                        choices: [
                            { value: 1, label: 'Solo original' },
                            { value: 2, label: 'Original y copia cliente' },
                            { value: 3, label: 'Original, copia cliente y copia archivo' },
                        ],
                    },
                    { key: 'watermark', label: 'Logo de fondo', type: 'toggle', default: true },
                    { key: 'promissory', label: 'Pagaré', type: 'toggle', default: true, hint: 'No sale si la venta ya está pagada.' },
                    { key: 'interest_rate', label: 'Interés mensual por mora (%)', type: 'number', default: 0, max: 100, when: 'promissory', hint: 'En 0 no se menciona.' },
                    { key: 'promissory_city', label: 'Ciudad del pagaré', type: 'text', default: '', max: 60, when: 'promissory', hint: 'Vacía usa la de la sucursal.' },
                ],
            },
        ],
    },
];
function findDocument(document) {
    return exports.DOCUMENT_CATALOG.find((item) => item.key === document);
}
function findFormat(document, format) {
    return findDocument(document)?.formats.find((item) => item.key === format);
}
function normalizeOptions(definition, raw) {
    const source = (raw && typeof raw === 'object' ? raw : {});
    return Object.fromEntries(definition.options.map((option) => [option.key, optionValue(option, source[option.key])]));
}
function optionValue(option, value) {
    if (value === undefined || value === null)
        return option.default;
    switch (option.type) {
        case 'toggle':
            return value === true;
        case 'color':
            return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : option.default;
        case 'number': {
            const number = Number(value);
            return Number.isFinite(number) ? Math.min(Math.max(number, 0), option.max ?? Number.MAX_SAFE_INTEGER) : option.default;
        }
        case 'select':
            return option.choices?.some((choice) => choice.value === Number(value)) ? Number(value) : option.default;
        default:
            return String(value).trim().slice(0, option.max ?? 200);
    }
}
//# sourceMappingURL=document-format.catalog.js.map