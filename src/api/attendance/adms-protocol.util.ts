/**
 * Utilidades del protocolo ZKTeco ADMS ("iclock" push). El reloj llama por HTTP:
 *  - GET  /iclock/cdata?SN=…&options=all  → el servidor responde las opciones.
 *  - POST /iclock/cdata?SN=…&table=ATTLOG → cuerpo con una checada por línea (separada por tabuladores).
 *  - GET  /iclock/getrequest?SN=…        → comandos pendientes ("OK" si no hay).
 *  - POST /iclock/devicecmd?SN=…          → resultado de comandos.
 */

export interface ParsedAttendanceLine {
  pin: string;
  punchedAt: string; // 'YYYY-MM-DD HH:mm:ss' hora local del reloj
  punchDate: string; // 'YYYY-MM-DD'
  state: number;
  verify: number;
  raw: string;
}

const DATETIME_RE = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})$/;

/** Convierte el cuerpo del POST (texto o Buffer) a texto. */
export function bodyToText(body: unknown): string {
  if (body == null) return '';
  if (typeof body === 'string') return body;
  if (Buffer.isBuffer(body)) return body.toString('utf8');
  if (typeof body === 'object') {
    // Si algún parser lo tomó como formulario, las llaves son el contenido.
    const keys = Object.keys(body as Record<string, unknown>);
    if (keys.length === 1 && !(body as Record<string, unknown>)[keys[0]]) return keys[0];
  }
  return '';
}

/** Líneas de ATTLOG: PIN \t fecha hora \t estado \t verificación \t workcode … */
export function parseAttLog(text: string): ParsedAttendanceLine[] {
  const out: ParsedAttendanceLine[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const parts = line.split('\t');
    const pin = (parts[0] ?? '').trim();
    const dt = (parts[1] ?? '').trim();
    const m = DATETIME_RE.exec(dt);
    if (!pin || pin.length > 30 || !m) continue;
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

/** Cuenta las líneas no vacías (para responder "OK: n" a tablas que no se guardan). */
export function countLines(text: string): number {
  return text.split(/\r?\n/).filter((l) => l.trim()).length;
}

/** Parámetro INFO de getrequest: "Ver 8.0.4,usuarios,huellas,checadas,ip,…". */
export function parseInfo(info: string | undefined): Record<string, string> | null {
  if (!info) return null;
  const labels = ['firmware', 'users', 'fingerprints', 'attlogs', 'ip', 'fp_version', 'face_version', 'face_templates', 'faces'];
  const values = info.split(',');
  const result: Record<string, string> = {};
  labels.forEach((label, i) => {
    if (values[i] != null && values[i] !== '') result[label] = values[i].trim().slice(0, 80);
  });
  return Object.keys(result).length ? result : null;
}

/** Normaliza un código para comparar PIN del reloj contra número de empleado (sin ceros a la izquierda). */
export function normalizePin(value: string | null | undefined): string {
  const v = String(value ?? '').trim();
  const stripped = v.replace(/^0+(?=.)/, '');
  return stripped.toUpperCase();
}

/** Respuesta de opciones para el GET inicial. ATTLOGStamp=None pide todas las checadas que el reloj tenga sin enviar. */
export function buildOptionsResponse(sn: string, timezoneOffset: number): string {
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

function toSmallInt(value: string | undefined): number {
  const n = parseInt(String(value ?? '').trim(), 10);
  return Number.isFinite(n) && n >= 0 && n < 32000 ? n : 0;
}
