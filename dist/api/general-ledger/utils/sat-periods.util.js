"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.satToday = exports.addDays = exports.CANCELLED_DAYS = exports.OVERLAP_DAYS = void 0;
exports.nextRange = nextRange;
exports.splitRange = splitRange;
exports.queryWindow = queryWindow;
const DAY = 86_400_000;
exports.OVERLAP_DAYS = 3;
exports.CANCELLED_DAYS = 90;
const addDays = (date, days) => new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);
exports.addDays = addDays;
const satToday = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(now);
exports.satToday = satToday;
function nextRange(since, requestedTo, today) {
    const yesterday = (0, exports.addDays)(today, -1);
    const start = requestedTo ? (0, exports.addDays)(requestedTo, 1) : since;
    if (start > yesterday)
        return null;
    const [year, month] = start.split('-').map(Number);
    const monthEnd = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
    const overlap = requestedTo ? (0, exports.addDays)(start, -exports.OVERLAP_DAYS) : start;
    return { from: overlap < since ? since : overlap, to: monthEnd < yesterday ? monthEnd : yesterday };
}
function splitRange(from, to) {
    const days = Math.round((Date.parse(to) - Date.parse(from)) / DAY);
    if (days < 1)
        return [];
    const middle = (0, exports.addDays)(from, Math.floor(days / 2));
    return [
        { from, to: middle },
        { from: (0, exports.addDays)(middle, 1), to },
    ];
}
function queryWindow(from, to, attempts) {
    const start = new Date(Date.parse(`${from}T00:00:00Z`) - attempts * 1000).toISOString().slice(0, 19);
    return { from: start, to: `${to}T23:59:59` };
}
//# sourceMappingURL=sat-periods.util.js.map