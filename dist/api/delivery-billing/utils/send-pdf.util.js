"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendPdf = sendPdf;
function sendPdf(res, file) {
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${file.fileName}"`);
    res.send(file.buffer);
}
//# sourceMappingURL=send-pdf.util.js.map