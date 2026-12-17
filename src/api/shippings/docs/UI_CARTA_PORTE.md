# UI — Carta porte

## 2026-12-17 — Km por tramo calculados por carretera

- Nuevo `GET /tenant/shippings/:id/carta-porte/route`: origen y destinos en el orden del CFDI (paradas y luego almacenes de transferencias) con GPS y una clave por destino (`stop:<id>` / `wh:<almacén>`).
- `POST :id/carta-porte` acepta `distances_km` (clave → km desde el punto anterior). Cada destino usa su km y el total es la suma; si falta alguno responde «Faltan los kilómetros hasta …». Sin `distances_km` se reparte el total del viaje como antes.
- Antes: km en línea recta del viaje, repartidos en partes iguales, y sin GPS no se podía timbrar.

## 2026-12-17 — PDF de carta porte con formato de factura

- El PDF se arma desde el XML timbrado (lo que vio el SAT): logo de la razón social, emisor con domicilio y régimen, recuadro con viaje/UUID/IdCCP/fechas, receptor, ruta (origen y destinos con domicilio, fecha y km), documentos del viaje (órdenes y TRF), mercancías con peso, autotransporte (placa, año, configuración, permiso SCT, seguro), operador, QR del SAT, sellos y certificados.
- Antes solo listaba UUID, chofer y unidad, y los destinos de transferencias salían vacíos.

## 2026-12-17 — PDF de carta porte: error 500

- El PDF fallaba con 500 porque la base regresa fechas como texto (`dateStrings: true`) y `formatDate` esperaba Date. Ahora acepta ambos.

## 2026-12-17 — Aviso claro en CFDI40147

- Si el SAT rechaza por CFDI40147, el error dice qué razón social revisar, qué CP se usó y dónde capturar el «Código postal fiscal» (Configuración → Razones sociales).
- Caso: MADERAS FINAS Y HERRAJES (Mexicali) no tenía CP fiscal; se usaba el de la sucursal (21010).

## 2026-12-17 — Domicilio fiscal del receptor (CFDI40147)

- `DomicilioFiscalReceptor` ahora es el **código postal fiscal** de la razón social (`fiscal_configurations.fiscal_postal_code`, nuevo en Razones sociales). Antes iba el CP de la sucursal de salida y los viajes de Rosarito (22704) se rechazaban; Centro (22000) sí timbraba. `LugarExpedicion` sigue siendo el CP de la sucursal.
- Sin CP fiscal capturado se usa el de la sucursal (como antes). Migración `1799250000000`: llena el CP con el de la sucursal con la que la razón ya timbró (Maderería: 22000).

## 2026-12-14 — Error 401 «Fecha y hora de generación fuera de rango»

- La fecha del CFDI se armaba con la hora del servidor (UTC) y quedaba horas en el futuro; Finkok la rechazaba.
- Ahora usa la hora de Tijuana, igual que el resto de los CFDI.

## 2026-12-14 — AnioModeloVM en IdentificacionVehicular

Con la placa corregida, Finkok rechazaba con «301 XML mal formado»: en Carta Porte 3.1 el atributo del año del vehículo se llama `AnioModeloVM`, no `AnioModelo`. Corregido en `carta-porte-xml.util.ts`; el viaje DIC1226-SAB-1 ya timbra en demo.

## 2026-12-14 — Placa de 5 a 7 caracteres y detalle del rechazo

El viaje DIC1226-SAB-1 falló con «CP999: Finkok rechazó la operación…»: la placa ABC-123-AD queda en 8 caracteres y el SAT (PlacaVM) solo acepta de 5 a 7 sin guiones. Ahora la revisión del camión marca la placa (y la del remolque) antes de timbrar, y cuando Finkok rechaza por esquema se muestra el detalle del SAT en español en vez del mensaje genérico.

## 2026-12-14 — Error CP184 (remolque en C2/C3)

- El SAT no admite remolque en camión unitario (C2, C3) y lo exige en C2R2, T3S2 y similares (columna «Remolque» de c_ConfigAutotransporte).
- La revisión de datos del camión ahora lo avisa antes de timbrar.
- En el formulario del camión, «Sin remolque» ya borra el remolque guardado; con C2/C3 se oculta la sección y se quita al guardar.

## 2026-12-14 — Error CP109 al generar

- El CFDI de traslado (T) llevaba un solo concepto con la clave 78101800 (servicio de flete), que el SAT solo acepta en CFDI de ingreso (I); por eso respondía CP109.
- Ahora los conceptos son las mismas mercancías del viaje (clave SAT del producto, cantidad, `H87`, valor 0).

## 2026-12-10 — Error CFDI40107 al generar

Ninguna carta porte se podía timbrar: el PAC respondía *CFDI40107: SubTotal excede la cantidad de decimales que soporta la moneda*. El traslado va con `Moneda="XXX"`, que no admite decimales, y el XML mandaba `SubTotal="0.00"` y `Total="0.00"`. Ahora van como `"0"`. Prueba en `utils/carta-porte-xml.util.spec.ts`.

## 2026-10-28 — Chofer y camión en el viaje

En Nuevo viaje, en el envío de una transferencia y en un viaje ya creado, junto a **Editar** hay una palomita si el chofer o el camión ya pueden carta porte, o un aviso si falta algo. El detalle sale al pasar el cursor. **Editar** abre su ficha. En un viaje creado o en ruta se puede cambiar el chofer y el camión, salvo que la carta porte ya esté timbrada en producción. Si solo había una de demo, al cambiarlos se quita para volver a generarla.

`PATCH /api/tenant/shippings/:id/crew` con `{ "driver_id", "truck_id" }`.

## 2026-10-28 — Timbrar en demo

En la pestaña Carta porte del envío se elige **Demo** o **Producción** antes de generar. Demo usa las credenciales Finkok de demo y el PDF dice que no tiene validez fiscal. Esa timbrada se puede repetir o reemplazar con producción. Una de producción no se vuelve a timbrar.

`POST /api/tenant/shippings/:id/carta-porte` acepta `environment`: `demo` | `production`. Si no viene, usa el ambiente activo de Finkok. La respuesta incluye `carta_porte_environment`.

## 2026-10-16 — Catálogos de la unidad

En el camión, **Carta porte** es un tab. Permiso SCT, configuración vehicular y subtipo de remolque son claves SAT (`c_TipoPermiso`, `c_ConfigAutotransporte`, `c_SubTipoRem`). Finkok timbra la clave. Número de permiso, aseguradora, póliza, peso en toneladas y placa del remolque van en texto. El botón **Cómo llenarlo** explica cada campo.

## 2026-10-16

En Flota y Choferes la columna Carta porte solo muestra **Completo** o **No completo**. Lo que falta se ve al abrir la unidad, en el tab Carta porte. Un viaje de transferencia, o mixto con órdenes, timbra la carta porte en el envío: las mercancías salen de las órdenes y de las líneas de la transferencia, y el destino usa la dirección del almacén o de la sucursal que recibe.

## 2026-10-09

CFDI de traslado (`TipoDeComprobante` T) con complemento Carta Porte 3.1. Finkok lo sella y timbra con `sign_stamp` (el mismo servicio de facturación). No hay un endpoint distinto de carta porte en Finkok.

### Chofer

En la ficha de usuario, **Es chofer**.

| Campo | Obligatorio si es chofer | Uso |
|-------|--------------------------|-----|
| Nombre y apellido | Sí | `NombreFigura` |
| `driver_license_number` | Sí | `NumLicencia` |
| `driver_rfc` | Sí, 12 o 13 | `RFCFigura` |

`carta_porte_ready` es true solo si esos datos están completos.

### Unidad

En el camión, tab **Carta porte**.

| Campo | Obligatorio para timbrar |
|-------|--------------------------|
| Placa | Sí |
| Año (4 dígitos) | Sí |
| Permiso SCT y número | Sí |
| Configuración vehicular (`tipo_auto_transporte`) | Sí |
| Peso bruto vehicular, en toneladas | Sí |
| Aseguradora y póliza RC | Sí |
| Remolque | Solo si se captura subtipo o placa |

### Viaje

Dentro del envío:

1. Si faltan datos de chofer, unidad, sucursal, dirección, RFC del cliente, clave SAT del producto o kilómetros, el timbrado no se envía y la respuesta lista lo que falta.
2. **Generar carta porte** pide el peso bruto de la carga en kg y lo reparte entre los productos.
3. Si Finkok acepta, se guardan UUID, IdCCP y XML. **Descargar PDF** arma el comprobante de ese timbre.

`POST /api/tenant/shippings/:id/carta-porte` con `{ "peso_bruto_kg": number, "environment": "demo" | "production" }`  
`GET /api/tenant/shippings/:id/carta-porte/pdf`
