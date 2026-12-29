# API — Recepción del chofer en Caja (`tenant/driver-returns`)

Proceso y reglas: `PROCESS_DELIVERY_PIPELINE.md`. Regla: `cash_return`.

## 2026-12-28 — Un solo retorno por envío
- `POST /:id/start` también marca `return_started_at/by`: un inicio para mercancía y Caja. `started_at` toma el primero que exista.
- `status=pending`: en ruta, aunque Caja ya haya cerrado. `closed`: los dos pasos terminados.
- Cada envío trae `goods_done` (órdenes con mercancía revisada).
- Migración `1799460000000`: el módulo se llama «Retorno de unidad · Caja».

## 2026-12-28 — Creación

| Método | Ruta | Permiso | Qué hace |
|---|---|---|---|
| GET | `/` | `DriverReturn:Read` | Envíos por recibir o cerrados |
| GET | `/report` | `DriverReturn:Read` | PDF con todos los choferes y sus folios |
| GET | `/:id` | `DriverReturn:Read` | Documentos, efectivo y `blockers` |
| GET | `/:id/receipt` | `DriverReturn:Read` | Recibo del chofer |
| POST | `/:id/start` | `DriverReturn:Update` | Inicia la recepción |
| POST | `/:id/documents/:documentId` | `DriverReturn:Update` | Recibido, no aparece o pendiente, monto y nota |
| POST | `/:id/close` | `DriverReturn:Update` | Registra pagos en el corte y cierra |

- No cierra con documentos pendientes o faltantes, con diferencias sin nota, ni con efectivo sin corte abierto.
- Si Almacén ya aprobó todo, cerrar Caja completa el envío y libera la unidad.
