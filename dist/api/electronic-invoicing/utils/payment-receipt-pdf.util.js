"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.receiptDate = receiptDate;
exports.timbreOriginalString = timbreOriginalString;
exports.buildPaymentReceiptDocument = buildPaymentReceiptDocument;
const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const WIDTH = 564;
function receiptDate(value) {
    const [, year, month, day] = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? '') ?? [];
    return year ? `${day}/${MONTHS[Number(month) - 1]}/${year}` : '';
}
function timbreOriginalString(timbre) {
    if (!timbre.uuid)
        return '';
    return `||1.1|${timbre.uuid}|${timbre.fechaTimbrado}|${timbre.rfcProvCertif}|${timbre.selloCFD}|${timbre.noCertificadoSAT}||`;
}
const money = (value) => new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value) || 0);
const wrap = (text, size) => (text.match(new RegExp(`.{1,${size}}`, 'g')) ?? []).join('\n');
function buildPaymentReceiptDocument(data) {
    const { cfdi, payments, color } = data;
    const rule = () => ({ canvas: [{ type: 'line', x1: 0, y1: 0, x2: WIDTH, y2: 0, lineWidth: 1, lineColor: color }], margin: [0, 6, 0, 6] });
    const title = (text) => ({ text, fontSize: 12.5, bold: true, alignment: 'center', margin: [0, 0, 0, 6] });
    const pair = (label, value) => ({ text: [{ text: `${label} `, bold: true }, value || ''], margin: [0, 0, 0, 2] });
    return {
        pageSize: 'LETTER',
        pageMargins: [24, 18, 24, 26],
        background: () => data.logo ? { image: data.logo, fit: [250, 250], opacity: 0.1, alignment: 'center', margin: [0, 330, 0, 0] } : null,
        footer: (page, pages) => pages > 1 ? { text: `Página ${page} de ${pages}`, alignment: 'center', fontSize: 7, color: '#64748b' } : null,
        content: [
            ...(data.preview
                ? [{ text: 'VISTA PREVIA: documento sin timbrar, no válido ante el SAT.', bold: true, color: '#92400e', alignment: 'center', margin: [0, 0, 0, 6] }]
                : []),
            {
                columns: [
                    data.logo ? { width: 150, image: data.logo, fit: [140, 100], alignment: 'center' } : { width: 0, text: '' },
                    {
                        width: '*',
                        stack: [
                            { text: 'RECIBO ELECTRÓNICO DE PAGO', fontSize: 19, bold: true, color },
                            { text: data.issuerName, fontSize: 13, bold: true, color, margin: [0, 1, 0, 2] },
                            { text: `RFC: ${cfdi.emisor.rfc}`, fontSize: 9, bold: true, color },
                            { text: 'Lugar de expedición:', color, margin: [0, 2, 0, 1] },
                            ...(data.issuerAddress ? [{ text: data.issuerAddress, color }] : []),
                            ...(data.issuerContact ?? '')
                                .split('\n')
                                .map((line) => line.trim())
                                .filter(Boolean)
                                .map((text) => ({ text, color, margin: [0, 1, 0, 0], preserveLeadingSpaces: true })),
                        ],
                        alignment: 'center',
                    },
                ],
            },
            rule(),
            title('DATOS DEL RECEPTOR'),
            {
                columns: [
                    {
                        width: '*',
                        stack: [
                            { text: cfdi.receptor.nombre, fontSize: 9.5, bold: true },
                            { text: cfdi.receptor.rfc },
                            { text: data.receiverAddress, margin: [0, 0, 0, 3] },
                            pair('Fecha de emisión:', receiptDate(cfdi.fecha)),
                            pair('Lugar de expedición:', cfdi.lugarExpedicion),
                            pair('Folio fiscal:', cfdi.timbre.uuid || 'Pendiente de timbrado'),
                        ],
                    },
                    {
                        width: 210,
                        stack: [
                            pair('Serie y folio:', [cfdi.serie, cfdi.folio].filter(Boolean).join(' - ')),
                            pair('Tipo de comprobante:', 'P - Pago'),
                            pair('No. de serie certificado SAT:', cfdi.timbre.noCertificadoSAT),
                            pair('No. de certificado emisor:', cfdi.noCertificado),
                        ],
                    },
                ],
                columnGap: 12,
            },
            ...payments.flatMap((payment) => [
                rule(),
                title('DETALLE DEL PAGO'),
                {
                    columns: [
                        {
                            width: '*',
                            stack: [
                                pair('RFC emisor cuenta beneficiario:', payment.bancoRfc),
                                pair('Cuenta beneficiario:', payment.cuenta),
                                pair('No. de operación:', payment.operacion),
                            ],
                        },
                        {
                            width: 210,
                            stack: [
                                pair('Fecha de pago:', receiptDate(payment.fecha)),
                                pair('Forma de pago:', data.formaPagoLabel(payment.formaPago)),
                                pair('Moneda:', payment.moneda === 'USD' ? 'USD - Dólar americano' : 'MXN - Peso mexicano'),
                                pair('Tipo de cambio:', payment.tipoCambio),
                                pair('Monto:', money(payment.monto)),
                            ],
                        },
                    ],
                    columnGap: 12,
                },
                rule(),
                documentsTable(payment),
            ]),
            {
                unbreakable: true,
                margin: [0, 22, 0, 0],
                stack: [
                    {
                        table: {
                            widths: ['*'],
                            body: [
                                [
                                    {
                                        text: `Régimen fiscal: ${data.regimen}. Este documento es una representación impresa de un CFDI. Serie del certificado: ${cfdi.noCertificado}`,
                                        color: '#ffffff',
                                        fillColor: color,
                                        fontSize: 6.5,
                                        alignment: 'center',
                                        margin: [4, 2, 4, 2],
                                    },
                                ],
                            ],
                        },
                        layout: 'noBorders',
                        margin: [0, 0, 0, 6],
                    },
                    {
                        columns: [
                            data.qr ? { width: 104, image: data.qr, fit: [100, 100] } : { width: 104, text: 'Sin QR', color: '#94a3b8' },
                            {
                                width: '*',
                                fontSize: 6.5,
                                stack: [
                                    { text: 'Sello digital del CFDI', bold: true },
                                    { text: wrap(cfdi.timbre.selloCFD, 112), margin: [0, 0, 0, 4] },
                                    { text: 'Sello del SAT', bold: true },
                                    { text: wrap(cfdi.timbre.selloSAT, 112), margin: [0, 0, 0, 4] },
                                    { text: 'Cadena original del complemento de certificación digital del SAT', bold: true },
                                    { text: wrap(timbreOriginalString(cfdi.timbre), 112) },
                                ],
                            },
                        ],
                        columnGap: 8,
                    },
                ],
            },
        ],
        defaultStyle: { font: 'Roboto', fontSize: 8, color: '#111827' },
    };
}
function documentsTable(payment) {
    const right = (text, extra = {}) => ({ text, alignment: 'right', ...extra });
    const head = (text, alignment = 'left') => ({ text, bold: true, alignment, margin: [0, 0, 0, 5] });
    return {
        table: {
            headerRows: 1,
            dontBreakRows: true,
            widths: ['*', 28, 66, 34, 30, 32, 30, 54, 58, 54],
            body: [
                [
                    head('ID Documento'),
                    head('Serie'),
                    head('Folio'),
                    head('Moneda'),
                    head('T.C.'),
                    head('M. pago'),
                    head('N. parc.'),
                    head('Saldo ant.', 'right'),
                    head('Importe pagado', 'right'),
                    head('Saldo pend.', 'right'),
                ],
                ...payment.documentos.map((row) => [
                    { text: row.uuid.toLowerCase(), noWrap: true },
                    row.serie,
                    row.folio,
                    row.moneda,
                    row.tipoCambio,
                    'PPD',
                    { text: row.parcialidad, alignment: 'center' },
                    right(money(row.saldoAnterior)),
                    right(money(row.pagado)),
                    right(money(row.saldo)),
                ]),
            ],
        },
        fontSize: 7,
        layout: {
            hLineWidth: () => 0,
            vLineWidth: () => 0,
            paddingLeft: () => 1,
            paddingRight: () => 3,
            paddingTop: () => 0.5,
            paddingBottom: () => 0.5,
        },
    };
}
//# sourceMappingURL=payment-receipt-pdf.util.js.map