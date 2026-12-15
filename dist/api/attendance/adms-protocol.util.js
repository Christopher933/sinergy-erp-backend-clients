"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bodyToText = bodyToText;
exports.parseAttLog = parseAttLog;
exports.countLines = countLines;
exports.parseInfo = parseInfo;
exports.normalizePin = normalizePin;
exports.buildOptionsResponse = buildOptionsResponse;
const DATETIME_RE = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})$/;
function bodyToText(body) {
    if (body == null)
        return '';
    if (typeof body === 'string')
        return body;
    if (Buffer.isBuffer(body))
        return body.toString('utf8');
    if (typeof body === 'object') {
        const keys = Object.keys(body);
        if (keys.length === 1 && !body[keys[0]])
            return keys[0];
    }
    return '';
}
function parseAttLog(text) {
    const out = [];
    for (const rawLine of text.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line)
            continue;
        const parts = line.split('\t');
        const pin = (parts[0] ?? '').trim();
        const dt = (parts[1] ?? '').trim();
        const m = DATETIME_RE.exec(dt);
        if (!pin || pin.length > 30 || !m)
            continue;
        out.push({
            pin,
            punchedAt: dt,
            punchDate: m[1],
            state: toSmallInt(parts[2]),
            verify: toSmallInt(parts[3]),
            raw: line.slice(0, 255),
        });
    }
    return out;
}
function countLines(text) {
    return text.split(/\r?\n/).filter((l) => l.trim()).length;
}
function parseInfo(info) {
    if (!info)
        return null;
    const labels = ['firmware', 'users', 'fingerprints', 'attlogs', 'ip', 'fp_version', 'face_version', 'face_templates', 'faces'];
    const values = info.split(',');
    const result = {};
    labels.forEach((label, i) => {
        if (values[i] != null && values[i] !== '')
            result[label] = values[i].trim().slice(0, 80);
    });
    return Object.keys(result).length ? result : null;
}
function normalizePin(value) {
    const v = String(value ?? '').trim();
    const stripped = v.replace(/^0+(?=.)/, '');
    return stripped.toUpperCase();
}
function buildOptionsResponse(sn, timezoneOffset) {
    return [
        `GET OPTION FROM: ${sn}`,
        'ATTLOGStamp=None',
        'OPERLOGStamp=9999',
        'ATTPHOTOStamp=None',
        'ErrorDelay=30',
        'Delay=10',
        'TransTimes=00:00;14:05',
        'TransInterval=1',
        'TransFlag=TransData AttLog\tOpLog',
        `TimeZone=${timezoneOffset}`,
        'Realtime=1',
        'Encrypt=None',
    ].join('\r\n');
}
function toSmallInt(value) {
    const n = parseInt(String(value ?? '').trim(), 10);
    return Number.isFinite(n) && n >= 0 && n < 32000 ? n : 0;
}
//# sourceMappingURL=adms-protocol.util.js.map