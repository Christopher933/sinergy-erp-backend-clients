# API — Procesos en segundo plano

## 2026-12-16 — Creación: bitácora y «Surtir órdenes en espera»

- Tabla `background_process_logs` (proceso, evento, origen, orden, producto, cantidad, mensaje, fecha). `BackgroundProcessLogService.log()` nunca rompe el proceso que la llama.
- `GET tenant/background-processes`: procesos con estado (encendido, quién lo enciende, órdenes en espera, conteos 24 h).
- `GET tenant/background-processes/logs?process&event&search&page&limit`: bitácora, más reciente primero.
- `POST tenant/background-processes/:code/run`: correr ahora (sales_orders:Update).
- Proceso `stock_waiting_orders` (Ventas): ver `sales-orders/docs/UI_SALES_ORDER_CREATION_SETTINGS.md`.

