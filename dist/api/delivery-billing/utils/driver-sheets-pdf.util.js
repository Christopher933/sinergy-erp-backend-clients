"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sheetDay = sheetDay;
exports.documentSummary = documentSummary;
exports.buildDriverSheet = buildDriverSheet;
exports.buildReturnReceipt = buildReturnReceipt;
exports.buildDriversReport = buildDriversReport;
exports.renderSheet = renderSheet;
const path = __importStar(require("path"));
const pdfmake_1 = __importDefault(require("pdfmake"));
const font = (name) => path.join(process.cwd(), `src/_public/fonts/Roboto-${name}.ttf`);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const KIND_LABELS = {
    RE: 'Remisión',
    CN: 'Factura contado',
    CR: 'Factura crédito',
    N: 'Notificación',
};
const OUTCOMES = { delivered: 'Entregada', partial: 'Parcial', not_delivered: 'No entregada' };
const STATUSES = { received: 'Recibido', missing: 'No aparece', pending: 'Pendiente' };
const LINE = '#cbd5e1';
const money = (value) => `$${value.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
const right = (text, extra = {}) => ({ text, alignment: 'right', ...extra });
function sheetDay(day) {
    const [year, month, date] = (day ?? '').slice(0, 10).split('-').map(Number);
    return year && month && date ? `${MONTHS[month - 1]} ${date} ${String(year).slice(2)}` : '';
}
function documentSummary(kinds) {
    const count = (kind) => kinds.filter((item) => item === kind).length;
    const invoices = count('CN') + count('CR');
    const parts = [];
    if (invoices) {
        const split = count('CN') && count('CR') ? ` (${count('CN')} contado, ${count('CR')} crédito)` : count('CN') ? ' de contado' : ' a crédito';
        parts.push(`${plural(invoices, 'factura', 'facturas')}${split}`);
    }
    if (count('RE'))
        parts.push(plural(count('RE'), 'remisión', 'remisiones'));
    if (count('N'))
        parts.push(plural(count('N'), 'notificación', 'notificaciones'));
    return parts.join(' · ');
}
function head(title, info) {
    return [
        { text: title, fontSize: 16, bold: true, margin: [0, 0, 0, 8] },
        {
            columns: info
                .filter(([, value]) => value)
                .map(([label, value]) => ({ width: 'auto', stack: [{ text: label, fontSize: 8, color: '#475569' }, { text: value, fontSize: 11, bold: true }] })),
            columnGap: 22,
            margin: [0, 0, 0, 12],
        },
    ];
}
function table(widths, header, body) {
    return {
        table: {
            headerRows: 1,
            dontBreakRows: true,
            widths,
            body: [header.map((cell) => ({ ...(typeof cell === 'string' ? { text: cell } : cell), bold: true, fontSize: 8, color: '#475569' })), ...body],
        },
        layout: {
            hLineWidth: () => 0.6,
            vLineWidth: () => 0,
            hLineColor: () => LINE,
            paddingTop: () => 5,
            paddingBottom: () => 5,
        },
    };
}
function signatures(names) {
    return {
        unbreakable: true,
        margin: [0, 46, 0, 0],
        columnGap: 24,
        columns: names.map((name) => ({
            stack: [{ canvas: [{ type: 'line', x1: 0, y1: 0, x2: 150, y2: 0, lineWidth: 0.8 }] }, { text: name, margin: [0, 4, 0, 0] }],
        })),
    };
}
const page = (content, landscape = false) => ({
    pageSize: 'LETTER',
    pageOrientation: landscape ? 'landscape' : 'portrait',
    pageMargins: [32, 30, 32, 34],
    defaultStyle: { font: 'Roboto', fontSize: 9.5 },
    footer: (current, pages) => ({ text: `${current} de ${pages}`, alignment: 'center', fontSize: 8, color: '#64748b' }),
    content,
});
function buildDriverSheet(input) {
    const cash = input.rows.reduce((sum, row) => sum + row.cash, 0);
    return page([
        ...head('Hoja del chofer', [
            ['Chofer', input.driver_name],
            ['Unidad', input.unit],
            ['Ruta', input.route],
            ['Envío', input.folio],
            ['Fecha', sheetDay(input.date)],
        ]),
        {
            text: [{ text: plural(input.rows.length, 'orden', 'órdenes'), bold: true }, ` · ${documentSummary(input.rows.map((row) => row.kind))}`],
            fontSize: 11,
            margin: [0, 0, 0, 8],
        },
        table([16, 74, 82, '*', 66, 76, 34], ['#', 'Folio', 'Documento', 'Cliente', 'Orden', right('Cobrar efectivo'), { text: 'Regresó', alignment: 'center' }], input.rows.map((row, index) => [
            String(index + 1),
            { text: row.folio, bold: true, fontSize: 11 },
            KIND_LABELS[row.kind],
            row.customer,
            row.order,
            right(row.cash > 0 ? money(row.cash) : '—', { bold: row.cash > 0 }),
            { canvas: [{ type: 'rect', x: 11, y: 0, w: 11, h: 11, lineWidth: 0.8 }] },
        ])),
        { text: `Efectivo que debe entregar en Caja: ${money(cash)}`, alignment: 'right', bold: true, fontSize: 12, margin: [0, 10, 0, 0] },
        signatures(['Entrega Logística', 'Recibe chofer', 'Recibe Caja']),
    ]);
}
function buildReturnReceipt(view) {
    const difference = Math.round((view.cash_received - view.cash_expected) * 100) / 100;
    return page([
        ...head('Retorno de unidad', [
            ['Chofer', view.driver_name],
            ['Unidad', view.unit],
            ['Ruta', view.route],
            ['Envío', view.folio],
            ['Fecha', sheetDay(view.date)],
            ['Estado', view.closed_at ? 'Cerrado' : 'Por cerrar'],
        ]),
        {
            text: [
                { text: `${view.received} de ${view.documents.length} documentos recibidos`, bold: true },
                ` · ${documentSummary(view.documents.flatMap((document) => (document.kind ? [document.kind] : [])))}`,
            ],
            fontSize: 11,
            margin: [0, 0, 0, 8],
        },
        table([70, '*', 62, 62, 58, 66, 66], ['Folio', 'Cliente', 'Orden', 'Entrega', 'Documento', right('Debe entregar'), right('Entregó')], view.documents.map((document) => [
            { text: document.folio ?? 'Sin documento', bold: true },
            { stack: [document.customer_name, ...(document.notes ? [{ text: document.notes, fontSize: 8, color: '#475569' }] : [])] },
            document.order_folio,
            document.outcome ? OUTCOMES[document.outcome] : 'Sin reporte',
            STATUSES[document.status],
            right(document.collects_cash ? money(document.expected) : '—'),
            right(document.collects_cash ? money(document.amount_received ?? 0) : '—'),
        ])),
        {
            alignment: 'right',
            margin: [0, 10, 0, 0],
            stack: [
                { text: `Efectivo por entregar: ${money(view.cash_expected)}` },
                { text: `Efectivo recibido: ${money(view.cash_received)}`, bold: true, fontSize: 12, margin: [0, 2, 0, 0] },
                ...(difference ? [{ text: `${difference < 0 ? 'Faltan' : 'Sobran'} ${money(Math.abs(difference))}`, bold: true, margin: [0, 2, 0, 0] }] : []),
            ],
        },
        ...(view.notes ? [{ text: `Nota: ${view.notes}`, margin: [0, 8, 0, 0] }] : []),
        signatures(['Entrega chofer', view.cashier_name ? `Recibe Caja: ${view.cashier_name}` : 'Recibe Caja']),
    ]);
}
function buildDriversReport(views, range) {
    const sum = (pick) => views.reduce((total, view) => total + pick(view), 0);
    const folios = (view, kind) => view.documents
        .filter((document) => document.kind === kind)
        .map((document) => `${document.folio}${document.status === 'missing' ? ' (no aparece)' : ''}`)
        .join(', ') || '—';
    const period = [...new Set([range.date_from, range.date_to].filter(Boolean).map((day) => sheetDay(day)))].join(' a ');
    return page([
        ...head('Choferes y folios', [
            ['Periodo', period || 'Todos'],
            ['Choferes', String(views.length)],
            ['Documentos', `${sum((view) => view.received)} de ${sum((view) => view.documents.length)} recibidos`],
        ]),
        table([92, 58, '*', '*', '*', 60, 62, 62, 48], ['Chofer', 'Envío', 'RE', 'CN', 'CR', 'N', right('Debe entregar'), right('Entregó'), 'Estado'], [
            ...views.map((view) => [
                { stack: [{ text: view.driver_name ?? 'Sin chofer', bold: true }, { text: view.unit ?? '', fontSize: 8, color: '#475569' }] },
                { stack: [view.folio ?? '', { text: sheetDay(view.date), fontSize: 8, color: '#475569' }] },
                folios(view, 'RE'),
                folios(view, 'CN'),
                folios(view, 'CR'),
                folios(view, 'N'),
                right(money(view.cash_expected)),
                right(money(view.cash_received)),
                view.closed_at ? 'Cerrado' : 'Pendiente',
            ]),
            [
                { text: 'Total', bold: true, colSpan: 6 },
                '',
                '',
                '',
                '',
                '',
                right(money(sum((view) => view.cash_expected)), { bold: true }),
                right(money(sum((view) => view.cash_received)), { bold: true }),
                '',
            ],
        ]),
    ], true);
}
function renderSheet(definition) {
    const printer = new pdfmake_1.default({
        Roboto: { normal: font('Regular'), bold: font('Bold'), italics: font('Italic'), bolditalics: font('BoldItalic') },
    });
    const document = printer.createPdfKitDocument(definition);
    return new Promise((resolve, reject) => {
        const chunks = [];
        document.on('data', (chunk) => chunks.push(chunk));
        document.on('end', () => resolve(Buffer.concat(chunks)));
        document.on('error', reject);
        document.end();
    });
}
//# sourceMappingURL=driver-sheets-pdf.util.js.map