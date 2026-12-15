# Checador (Attendance) — ZKTeco ADMS

## 2026-12-14 — Zona horaria por reloj con horario de verano

- `attendance_devices.timezone` (IANA, migración `1799150000000`); `timezone_offset` pasa a ser el último desfase enviado al reloj.
- `attendance-timezone.util.ts`: lista cerrada de zonas de México y `deviceOffset()` calcula el desfase del día con `Intl` (Tijuana −8 invierno / −7 verano).
- `getrequest`: si el desfase vigente difiere del enviado (cambio de zona o de horario de verano), responde `C:n:CHECK` (máx. 1 vez cada 10 min) para que el reloj recargue opciones y ajuste su hora sin apagarlo.
- Por qué: antes el desfase era fijo −6 y el reloj de Tijuana marcaba la hora del centro. No toca la zona del servidor ni de otros módulos.

## 2026-12-14 — Mis checadas en el portal de empleado

`GET /tenant/employee-portal/me/attendance` (permiso del portal `Read`) devuelve las checadas por día del empleado de la sesión con `AttendanceService.daily` (exportado por `AttendanceModule`). Corrección: `listDevices` truena si `last_seen_at` llega como `Date`; ahora acepta Date o texto.

## 2026-12-14 — El reloj entra por IP y puerto 80

El MB160 no tiene HTTPS y su campo de servidor solo acepta IP. En el reloj: dominio OFF, servidor `3.13.89.156`, puerto 80. En el servidor se agregó al final de `/etc/nginx/sites-available/sinergydigital` un bloque `listen 80 default_server` que pasa solo `/iclock/` a `localhost:3001` y redirige lo demás a HTTPS (respaldo en `/home/ubuntu/sinergydigital.bak-*`). Seguridad: solo se guardan checadas de números de serie registrados y activos.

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

Comunicación › Servidor en la nube: ADMS, nombre de dominio OFF, servidor `3.13.89.156`, puerto 80 (ver sección 2026-12-14).
