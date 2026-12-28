# UI — Cuentas por cobrar

Antigüedad de saldos, estado de cuenta, pagos de clientes, agentes de cobranza y cuentas de depósito. API: `/api/tenant/receivables`.

## 2026-12-28 — Aplicar pagos
- `GET /tenant/receivables/application?search=`: razones sociales con algo abierto (pendiente, vencido, facturas, remisiones). La búsqueda no recorta el saldo.
- `GET /tenant/receivables/application/:customerId`: facturas y remisiones de todas las sucursales con el mismo RFC, con `to_weigh`.
- `POST /tenant/receivables/payments` acepta `amounts` (en el orden de `order_ids`): lo aplicado a cada venta; debe sumar `amount`. Sin él reparte por vencimiento, como antes. Responde `complement.invoice_ids`.
- Los pagos recibidos traen `complement_id`.
- Código: `payment-application.service.ts`, `payment-application.util.ts`.

## 2026-12-28 — Proceso de cobranza

Sustituye en pantalla a «Cuentas por cobrar» y «Flujo de deuda», que daban dos versiones de lo mismo. Los endpoints viejos siguen.

**Permisos.** Consultar: `Accounting:Read`. Registrar pagos, asignar agentes y editar cuentas: `Accounting:ManageReceivables`.

**Qué entra.** Toda venta entregada o facturada con saldo, a crédito o de contado. Saldo = total − anticipo − abonos − notas de crédito. Vence a los días de crédito del cliente; de contado, el mismo día. Las sucursales con el mismo RFC son un solo cliente (los RFC genéricos no se juntan).

| Endpoint | Para qué |
|---|---|
| `GET /` | Antigüedad a una fecha de corte: 4 tramos vencidos y 4 por vencer de `bucket_days` días |
| `GET export/excel?detail=company\|branch\|document` | El mismo reporte en Excel |
| `GET statement` y `statement/export/excel\|pdf` | Estado de cuenta por razón social o sucursal; el Excel sin `customer_id` trae a todos |
| `GET payments` | Pagos recibidos del periodo, de cualquier origen |
| `POST payments` | Un pago para una o varias ventas |
| `POST agents/assign`, `GET agents/excel`, `POST agents/import` | Agente de cobranza por cliente. En el Excel, lo vacío no cambia |
| `GET/POST bank-accounts`, `PATCH bank-accounts/:id` | Cuentas de depósito por razón social (CLABE de 18 o cuenta de 10) |

**Pago.**
- Folio `PAG-00001` por organización. Se aplica primero a lo que vence antes.
- Solo ventas en pesos, de un cliente y de una razón social nuestra. Las facturadas en dólares se cobran desde la orden, que convierte con el tipo de cambio del día.
- `expected_pending` es el saldo que vio el usuario; si cambió, se rechaza. Se registra un pago a la vez por organización.
- Las facturas PPD llevan un solo complemento con todas; PUE y ventas sin factura no llevan. Si el timbrado falla, el pago queda registrado y se avisa (`complement.status = failed`).
- La cuenta de depósito va en el complemento (`RfcEmisorCtaBen`, `CtaBeneficiario`) solo con cheque, transferencia y tarjeta.

**Tablas.** `acc_bank_accounts`, `acc_receivable_payments`; `customers.collection_agent_user_id`; `inv_s_sales_order_payments.receivable_payment_id`.
