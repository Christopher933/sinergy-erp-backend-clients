# Proceso de entrega por etapas (documento base)

Mapa único del recorrido de un pedido: qué etapa sigue, quién la hace, qué regla la enciende y qué empresa la usa.
Antes de tocar cualquier candado de envíos, facturación o retorno, se revisa y se actualiza este archivo.

## 2026-12-28 — Cuatro clasificaciones
- `billing_class`: `invoice_credit`, `invoice_cash`, `remission`, `public` (migración `1799480000000`). Remisión y público siguen el crédito del cliente.
- Generar documento acepta `as_public` para esa orden; sin él vale la clasificación. La lista devuelve `suggested.as_public`.

## 2026-12-28 — Autorización de crédito
- Regla nueva `credit_hold` (etapa 1b), pedida por Cobranza. Detalle: `../../credit-approvals/docs/API_CREDIT_APPROVALS.md`.

## 2026-12-28 — Clasificación del cliente
- `customers.billing_class` (`invoice_*`, `remission_*`, `public_*` + `_credit` / `_cash`; null = sin clasificar) define documento y cobro propuestos. Orden de prioridad: lo que indica la orden, la clasificación, el crédito del cliente.
- `public_*` factura a XAXX010101000 aunque el cliente tenga RFC.
- `uses_remissions` ya no se captura: se actualiza sola a partir de la clasificación.
- Migración `1799470000000`. Carga inicial de La Verdulería: 315 clientes desde sus dos catálogos (manda el NUEVO).

## 2026-12-28 — Creación
- Se agregan Facturación antes de salir, hoja del chofer, folios RE / CN / CR / N y recepción del chofer en Caja.
- Por qué: es el proceso de La Verdulería. Las demás empresas deben seguir trabajando igual que hoy.

## 1. Recorrido

| # | Etapa | Quién | Qué deja listo | Regla que la enciende |
|---|---|---|---|---|
| 1 | Orden de venta | Ventas | Productos, si lleva factura o remisión y cómo se cobra | Siempre (lo de factura/remisión y cobro: `billing_before_departure`) |
| 1b | **Autorización de crédito** | Cobranza | Orden a crédito liberada, sola o con acuerdo de pago | `credit_hold` |
| 2 | Planificación | Logística | Envío con unidad, chofer y órdenes | `planner_shipments` |
| 3 | Armado y verificación | Mesa de control | Pedido armado y confirmado | `confirm_assembly_start`, `storage_positions` |
| 4 | **Facturación** | Facturación | Cada orden del envío con su factura, remisión o notificación | `billing_before_departure` |
| 5 | Iniciar viaje | Logística o chofer | Unidad en ruta y hoja del chofer | Siempre (la hoja y el candado: `billing_before_departure`) |
| 6 | Entregas | Chofer | Completa, parcial o no entregada | Siempre |
| 7 | Retorno de unidad, paso 1: mercancía | Almacén | Qué regresó, merma y qué se repone | Siempre (`redelivery_on_return` pregunta si se repone) |
| 8 | **Retorno de unidad, paso 2: facturas y efectivo** | Caja | Documentos de regreso y efectivo entregado | `cash_return` |
| 9 | Unidad libre | Sistema | Envío Completado; la unidad puede salir otra vez | Siempre |

## 2. Reglas por empresa

- Viven en `control_desk_settings.fields` (JSON, una fila por empresa). Las lee solo `ControlDeskSettingsService`.
- **Toda regla nace apagada.** Sin fila o sin la clave, la empresa trabaja como siempre.
- Se cambian en Configuración › Proceso de Mesa de Control.
- Prohibido preguntar por el nombre o el id de una empresa en el código: siempre se pregunta por la regla.
- Una regla que depende de otra se apaga sola si falta la primera (`normalizeControlDeskSettings`).

| Regla | Qué cambia | Depende de | Encendida en |
|---|---|---|---|
| `planner_shipments` | Agrupa órdenes en envíos | — | La Verdulería |
| `confirm_assembly_start` | Almacén ve la orden cuando Mesa la inicia | — | La Verdulería |
| `storage_positions` | Resguardo o carga a la unidad | — | La Verdulería |
| `realtime` | Avisos en vivo | — | La Verdulería |
| `backorder_on_shortage` | El faltante pasa a otra orden | — | La Verdulería |
| `redelivery_on_return` | Lo que faltó se repone o se descuenta | — | La Verdulería |
| `billing_before_departure` | Etapa 4, folios por documento, hoja del chofer y candado al iniciar viaje | — | La Verdulería |
| `cash_return` | Etapa 8 y candado al cerrar el envío | `billing_before_departure` | La Verdulería |
| `credit_hold` | Etapa 1b: con saldo vencido o sobre el límite no se surte ni sale | — | La Verdulería |

Una empresa necesita tres cosas para usar una etapa nueva: la **regla** encendida, el **módulo** activo y el **permiso** en el rol.

| Etapa | Módulo | Entidad de permisos |
|---|---|---|
| Facturación | `delivery_billing` | `DeliveryBilling` (ViewMenu, Read, Create) |
| Recepción del chofer | `driver_returns` | `DriverReturn` (ViewMenu, Read, Update) |

## 3. Candados

Cada candado se revisa en el backend, dentro de `if (regla)`. La pantalla solo explica qué falta.

| Acción | Con la regla apagada | Con la regla encendida |
|---|---|---|
| Iniciar viaje (Logística, chofer o primera entrega) | Órdenes cargadas en la unidad | Además, cada orden con documento |
| Iniciar en Mesa, surtir o iniciar viaje | Sin revisión de crédito | Orden a crédito autorizada (`credit_hold`) |
| Terminar envío | Órdenes aprobadas | Además, Caja cerró la recepción |
| Usar la unidad en otro viaje | La unidad no debe estar en ruta | Igual: sigue en ruta hasta que Almacén **y** Caja terminan |

Pruebas que protegen a las demás empresas: `control-desk-settings.service.spec.ts` y `delivery-gate.util.spec.ts`.

## 4. Folios

| Serie | Documento | ¿Es CFDI? | Cuándo |
|---|---|---|---|
| RE | Remisión | No | El cliente trabaja con remisión o así se pidió en la orden |
| CN | Factura de contado | Sí, `Serie="CN"` | Factura sin crédito |
| CR | Factura a crédito | Sí, `Serie="CR"` | Factura con crédito (PPD) |
| N | Notificación | No | Se elige a mano; por confirmar con la empresa |

- Un consecutivo por serie y por empresa (`order_document_series`). La OSV conserva su folio; el documento tiene el suyo.
- El número se aparta con candado y solo avanza si el documento se generó: un timbrado rechazado no deja hueco.
- Una orden puede tener dos documentos: primero su remisión y después la factura.
- Varias remisiones en una sola factura comparten el mismo folio CN o CR.
- El folio inicial se define en Facturación › Folios, para continuar el del sistema anterior.

## 5. Efectivo del chofer

- Lo que debe entregar = saldo de las órdenes marcadas «Efectivo al chofer», menos lo que el cliente no recibió y ya no quiere. Una orden no entregada no se cobra.
- Caja captura lo recibido por documento. Si falta o sobra dinero, pide una nota.
- Al cerrar, cada cobro se registra como pago de su orden y entra al corte abierto de la sucursal. Sin corte abierto no se recibe efectivo.
- Un documento marcado «No aparece» impide cerrar hasta que se recibe.

## 6. Cómo agregar una etapa o regla

1. Agregar la clave en `ControlDeskSettings` con valor `false` y, si depende de otra, en `normalizeControlDeskSettings`.
2. Poner el candado en el backend dentro de la regla, con una prueba de «apagada = igual que hoy».
3. Agregar el interruptor en Configuración › Proceso de Mesa de Control.
4. Actualizar las tablas 1, 2 y 3 de este archivo.
5. La migración enciende la regla solo en la empresa que la pidió.

## 7. Siguiente paso: control desde el administrador

Las reglas ya son datos, no código. Para manejarlas por etapas desde el administrador falta una vista que:
- muestre la tabla 1 como línea de etapas por empresa, con encendido y apagado;
- active a la vez regla, módulo y permisos de la etapa;
- avise si hay envíos en ruta antes de cambiar un candado;
- guarde quién cambió qué y cuándo.
