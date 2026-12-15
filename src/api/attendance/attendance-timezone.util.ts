/**
 * Zonas horarias de los relojes checadores. Se guarda la zona (IANA) de cada reloj y el desfase
 * se calcula en el momento, con horario de verano incluido (Tijuana: −8 en invierno, −7 en verano).
 * No afecta la zona horaria del servidor ni de otros módulos.
 */
export const ATTENDANCE_TIMEZONES: { value: string; label: string }[] = [
  { value: 'America/Tijuana', label: 'Tijuana / Mexicali' },
  { value: 'America/Hermosillo', label: 'Sonora' },
  { value: 'America/Mazatlan', label: 'Sinaloa / BCS / Nayarit' },
  { value: 'America/Ciudad_Juarez', label: 'Ciudad Juárez' },
  { value: 'America/Mexico_City', label: 'Centro (CDMX, Guadalajara, Monterrey)' },
  { value: 'America/Cancun', label: 'Quintana Roo' },
];

export const DEFAULT_ATTENDANCE_TIMEZONE = 'America/Tijuana';

export const ATTENDANCE_TIMEZONE_VALUES = ATTENDANCE_TIMEZONES.map((z) => z.value);

/** Desfase en horas respecto a UTC de una zona en un momento (ej. America/Tijuana en diciembre → −8). */
export function utcOffsetHours(timeZone: string, at: Date = new Date()): number | null {
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'shortOffset' }).formatToParts(at);
    const name = parts.find((p) => p.type === 'timeZoneName')?.value ?? '';
    if (name === 'GMT' || name === 'UTC') return 0;
    const m = /GMT([+-])(\d{1,2})(?::(\d{2}))?/.exec(name);
    if (!m) return null;
    const hours = Number(m[2]) + (m[3] ? Number(m[3]) / 60 : 0);
    return m[1] === '-' ? -hours : hours;
  } catch {
    return null;
  }
}

/** Desfase que corresponde hoy al reloj: el de su zona, o el último enviado si la zona no es válida. */
export function deviceOffset(
  device: { timezone?: string | null; timezone_offset?: number | null } | null,
  at: Date = new Date(),
): number {
  const fromZone = device?.timezone ? utcOffsetHours(device.timezone, at) : null;
  if (fromZone !== null) return fromZone;
  return device?.timezone_offset ?? -8;
}
