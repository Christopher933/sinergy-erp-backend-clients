const DAY = 86_400_000;

/** El SAT puede tardar en mostrar una factura: cada solicitud vuelve a cubrir los últimos días. */
export const OVERLAP_DAYS = 3;
/** Hasta cuándo hacia atrás se revisa si un proveedor canceló. */
export const CANCELLED_DAYS = 90;

export const addDays = (date: string, days: number): string =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);

/** Hoy en el centro del país, la hora que usa el SAT. */
export const satToday = (now = new Date()): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(now);

/** Siguiente tramo por pedir, un mes como máximo y hasta ayer; null = ya está al día. */
export function nextRange(
  since: string,
  requestedTo: string | null,
  today: string,
): { from: string; to: string } | null {
  const yesterday = addDays(today, -1);
  const start = requestedTo ? addDays(requestedTo, 1) : since;
  if (start > yesterday) return null;
  const [year, month] = start.split('-').map(Number);
  const monthEnd = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
  const overlap = requestedTo ? addDays(start, -OVERLAP_DAYS) : start;
  return { from: overlap < since ? since : overlap, to: monthEnd < yesterday ? monthEnd : yesterday };
}

/** Un tramo con más facturas de las que el SAT entrega juntas se parte a la mitad. */
export function splitRange(from: string, to: string): Array<{ from: string; to: string }> {
  const days = Math.round((Date.parse(to) - Date.parse(from)) / DAY);
  if (days < 1) return [];
  const middle = addDays(from, Math.floor(days / 2));
  return [
    { from, to: middle },
    { from: addDays(middle, 1), to },
  ];
}

/** Repetir la misma solicitud está limitado de por vida: cada intento empieza un segundo antes. */
export function queryWindow(from: string, to: string, attempts: number): { from: string; to: string } {
  const start = new Date(Date.parse(`${from}T00:00:00Z`) - attempts * 1000).toISOString().slice(0, 19);
  return { from: start, to: `${to}T23:59:59` };
}
