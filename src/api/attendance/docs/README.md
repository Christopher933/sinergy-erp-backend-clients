# Checador (Attendance) — ZKTeco ADMS

## 2026-12-14 — Creación del módulo

Reloj checador ZKTeco (MB160 y compatibles) en modo **ADMS / Servidor en la nube**: el reloj manda las checadas por HTTP al backend y se ligan al empleado cuyo `employee_code` coincide con el **ID de usuario** del reloj. Pedido del cliente para instalar el reloj y ver checadas de los empleados de nómina.

### Estructura

| Archivo | Qué hace |
|---|---|
| `src/entities/attendance/attendance-device.entity.ts` | Reloj por organización (`serial_number` único global, `timezone_offset`, `last_seen_at`, `device_info`). |
| `src/entities/attendance/attendance-punch.entity.ts` | Checada: `device_pin`, `punched_at` (hora local del reloj), `punch_date`, `employee_id` (nullable). Única por reloj+PIN+hora. |
| `iclock.controller.ts` | Protocolo ADMS público (`/iclock/cdata`, `/iclock/getrequest`, `/iclock/devicecmd`, `/iclock/ping`). |
| `attendance.controller.ts` | `tenant/attendance`: `punches/daily`, `devices` (CRUD). |
| `attendance.service.ts` | Recepción, ligado PIN↔empleado, consultas. |
| `adms-protocol.util.ts` (+ spec) | Parser de ATTLOG/INFO y respuesta de opciones. |
| Migración `1799130000000-attendance-devices-punches.ts` | Tablas `attendance_devices` y `attendance_punches`. |

### Protocolo

- `main.ts` reescribe `/iclock/…` a `/api/iclock/…` y lee el cuerpo como texto plano.
- `GET /iclock/cdata?SN=…` → opciones (`ATTLOGStamp=None` = manda todo lo pendiente, `TimeZone` del reloj).
- `POST /iclock/cdata?SN=…&table=ATTLOG` → líneas `PIN\tYYYY-MM-DD HH:mm:ss\testado\tverificación…`; responde `OK: n`. Duplicados se ignoran (`INSERT IGNORE`).
- Otras tablas (OPERLOG, ATTPHOTO) se confirman sin guardar.
- Reloj no registrado o desactivado: no se guarda nada y se responde `ERROR`, así el reloj reintenta y sube todo cuando se registra el S/N.

### Ligado con empleados

- `employee_code` del empleado = ID de usuario del reloj (se ignoran ceros a la izquierda y mayúsculas).
- Checadas sin empleado se re-ligan solas al consultar (`relinkPunches`) cuando se captura el número después.

### Permisos

Usa los del módulo Empleados: `Employee:Read` ve todo y los relojes; `Employee:ViewOwn` solo sus checadas; `Employee:Update` registra/desactiva relojes; `Employee:Delete` elimina relojes sin checadas.

### Configuración del reloj

Comunicación › Servidor en la nube: ADMS, dominio `sapi.sinergydigital.mx`, puerto 443, HTTPS activado. Si el firmware no tiene HTTPS, el puerto 80 hoy redirige (301) a HTTPS y el reloj no lo sigue: habría que exceptuar `/iclock` de la redirección en nginx.
