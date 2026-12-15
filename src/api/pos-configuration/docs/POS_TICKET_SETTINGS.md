# Configuración del ticket del punto de venta

## 2026-12-15 — Montos a la derecha, nombres largos y letra

- `compactMoneyLine` y `productLine` (`escpos.util.ts`): el nombre largo se parte en renglones a la izquierda y el monto queda en el primer renglón pegado a la derecha (antes el monto se iba abajo o el nombre se cortaba). Aplica a todos los tickets. Pruebas en `pos-ticket-options.util.spec.ts`.
- Opciones `text_bold` (ESC E 1) y `text_tall` (GS ! 0x01, doble alto con 48 columnas).

## 2026-12-15 — Creación

- Tabla `pos_ticket_settings` (migración `1799170000000`): una fila por nivel (`scope_key` = `org`, `fc:<razón social>` o `br:<sucursal>`), `options` JSON con solo lo que ese nivel cambia.
- Cascada: completo (por defecto) ← organización ← razón social ← sucursal (`resolveTicketOptions` en `sales-orders/utils/pos-ticket-options.util.ts`, con pruebas).
- API `tenant/pos-ticket-settings` (permiso `settings:ViewMenu`, como `pos-settings`): `GET` niveles, guardado y efectivo; `PUT` guarda un nivel; `DELETE` lo quita y vuelve a heredar.
- `SalesOrderPosReceiptService` lee las opciones al generar el ticket; sin tabla o con error imprime completo. En modo corto cada renglón es "nombre … importe", con IVA (si lo hay) y Total.
- Por qué: La Góndola de la Venecia pidió un ticket corto, configurable por razón social y sucursal. Arranca con el corto a nivel organización.
