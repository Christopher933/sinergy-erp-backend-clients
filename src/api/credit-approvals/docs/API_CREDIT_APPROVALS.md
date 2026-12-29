# API — Autorización de crédito (`tenant/credit-approvals`)

Órdenes a crédito que esperan a Cobranza y acuerdos de pago. Regla `credit_hold` de `control_desk_settings`, **apagada por defecto**. Lugar en el proceso: `../../delivery-billing/docs/PROCESS_DELIVERY_PIPELINE.md`.

## 2026-12-28 — Creación
- Por qué: Cobranza pidió bloquear el crédito de quien debe y aprobarlo con acuerdos.
- Se revisa al crear o cambiar una orden a crédito (no POS). Se detiene por saldo vencido de la razón social (`overdue`), por pasar el límite del cliente (`limit`) o por no tener crédito activo (`no_credit`). Si la revisión falla, queda detenida (`unchecked`).
- Detenida o rechazada no se inicia en Mesa de Control, no se surte y su envío no sale (`assertCreditReleased`).
- Se libera sola cuando el cliente paga o la orden pasa a contado (cada 5 minutos y al abrir la lista).
- Autorizar vale para esa orden mientras no crezca más de 10 %. Con acuerdo (fecha, adeudo máximo y nota) cubre las demás órdenes de la razón social hasta esa fecha y monto.
- «Permitir exceder crédito» del perfil del cliente autoriza una orden y se gasta.
- Las órdenes anteriores a la regla no se tocan.
- Límite conocido: una orden por pesar nace en 0; el límite se vuelve a revisar solo si se modifica. Lo vencido sí se revisa siempre. Solo cuentan ventas del ERP.

| Método | Ruta | Permiso |
|---|---|---|
| GET | `/` pendientes, decididas (30 días) y acuerdos | `accounting:Read` |
| GET | `/count` | `accounting:Read` |
| POST | `/orders/:orderId/approve` `{ note?, promised_date?, max_debt? }` | `accounting:ApproveCredit` |
| POST | `/orders/:orderId/reject` `{ note }` | `accounting:ApproveCredit` |
| POST | `/agreements/:id/cancel` | `accounting:ApproveCredit` |

Tablas: `sales_order_credit_holds`, `customer_credit_agreements`.
