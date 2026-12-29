# UI — Clasificación del cliente para Facturación

## 2026-12-28 — Cuatro opciones
- Valores: `invoice_credit`, `invoice_cash`, `remission`, `public` o `null`. Sustituye a los seis anteriores.

## 2026-12-28 — Creación
- Create y Update de cliente aceptan `billing_class`: `invoice_credit`, `invoice_cash`, `remission_credit`, `remission_cash`, `public_credit`, `public_cash` o `null`. El detalle lo devuelve.
- Al guardarla se actualiza `uses_remissions`.
- El Excel de clientes trae la columna «Clasificación».
- Por qué: Facturación necesita saber con qué trabaja cada cliente sin mezclarlo con «Generar factura» del punto de venta.
- Proceso: `src/api/delivery-billing/docs/PROCESS_DELIVERY_PIPELINE.md`.
