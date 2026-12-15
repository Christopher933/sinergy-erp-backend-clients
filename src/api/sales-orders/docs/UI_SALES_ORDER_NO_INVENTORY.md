# Vender sin inventario (submódulo `pos_no_inventory`)

## 2026-12-15 — Creación

- Submódulo hijo de Punto de venta (migración `1799160000000`). Prendido solo en La Góndola de la Venecia; las demás organizaciones lo tienen apagado y se prende en Synergy ERP Admin.
- Prendido, las ventas no apartan ni descuentan lotes: `SalesOrderService.filterGoodsDetails` devuelve vacío (como si todo fuera servicio), `fulfillOrderLines` marca la orden surtida sin exigir líneas de inventario y `SalesOrderFulfillmentService.allocateFifo` no toca lotes.
- Por qué: el cliente solo usa el punto de venta; no lleva existencias ni almacén. Antes se cargaron 1000 piezas por producto para poder vender.
- Límite: el catálogo del punto de venta sale de los lotes; un producto nuevo necesita al menos un lote (carga inicial) para aparecer.
