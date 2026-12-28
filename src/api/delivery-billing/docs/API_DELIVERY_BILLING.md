# API — Facturación de envíos (`tenant/delivery-billing`)

Proceso y reglas: `PROCESS_DELIVERY_PIPELINE.md`. Con la regla `billing_before_departure` apagada no se usa.

## 2026-12-28 — Creación

| Método | Ruta | Permiso | Qué hace |
|---|---|---|---|
| GET | `/` | `DeliveryBilling:Read` | Envíos por salir entre fechas, con sus órdenes y documento |
| GET | `/series` | `DeliveryBilling:Read` | Siguiente número de cada serie |
| PUT | `/series` | `DeliveryBilling:Create` | Define el siguiente; nunca menor a lo usado |
| POST | `/orders/:id/document` | `DeliveryBilling:Create` | Genera factura, remisión o notificación |
| GET | `/orders/:id/pdf` | `DeliveryBilling:Read` | PDF del documento |
| DELETE | `/documents/:id` | `DeliveryBilling:Create` | Quita remisión o notificación antes de salir |
| GET | `/shippings/:id/sheet` | `DeliveryBilling:Read` | Hoja del chofer |

- Efectivo: PUE 01. Transferencia: PUE 03. Contado por definir y crédito: PPD 99.
- Público en general solo se factura de contado (S01, régimen 616, `InformacionGlobal` diaria).
- Tablas: `order_documents`, `order_document_series`.
