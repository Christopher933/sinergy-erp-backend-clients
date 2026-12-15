"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ATTENDANCE_TIMEZONE_VALUES = exports.DEFAULT_ATTENDANCE_TIMEZONE = exports.ATTENDANCE_TIMEZONES = void 0;
exports.utcOffsetHours = utcOffsetHours;
exports.deviceOffset = deviceOffset;
exports.ATTENDANCE_TIMEZONES = [
    { value: 'America/Tijuana', label: 'Tijuana / Mexicali' },
    { value: 'America/Hermosillo', label: 'Sonora' },
    { value: 'America/Mazatlan', label: 'Sinaloa / BCS / Nayarit' },
    { value: 'America/Ciudad_Juarez', label: 'Ciudad Juárez' },
    { value: 'America/Mexico_City', label: 'Centro (CDMX, Guadalajara, Monterrey)' },
    { value: 'America/Cancun', label: 'Quintana Roo' },
];
exports.DEFAULT_ATTENDANCE_TIMEZONE = 'America/Tijuana';
exports.ATTENDANCE_TIMEZONE_VALUES = exports.ATTENDANCE_TIMEZONES.map((z) => z.value);
function utcOffsetHours(timeZone, at = new Date()) {
    try {
        const parts = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'shortOffset' }).formatToParts(at);
        const name = parts.find((p) => p.type === 'timeZoneName')?.value ?? '';
        if (name === 'GMT' || name === 'UTC')
            return 0;
        const m = /GMT([+-])(\d{1,2})(?::(\d{2}))?/.exec(name);
        if (!m)
            return null;
        const hours = Number(m[2]) + (m[3] ? Number(m[3]) / 60 : 0);
        return m[1] === '-' ? -hours : hours;
    }
    catch {
        return null;
    }
}
function deviceOffset(device, at = new Date()) {
    const fromZone = device?.timezone ? utcOffsetHours(device.timezone, at) : null;
    if (fromZone !== null)
        return fromZone;
    return device?.timezone_offset ?? -8;
}
//# sourceMappingURL=attendance-timezone.util.js.map