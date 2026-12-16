"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SYSTEM_VERSION_RELEASES = void 0;
exports.SYSTEM_VERSION_RELEASES = [
    {
        "releaseKey": "frontend:0.0.311:0.0.311-1796688778908",
        "version": "0.0.311",
        "buildId": "0.0.311-1796688778908",
        "channel": "frontend",
        "title": "Versión 0.0.311",
        "changes": [
            {
                "scope": "frontend",
                "message": "Impresoras: corrige error 'sendData is not a function' en PCs lentas; el instalador encuentra QZ Tray en cualquier carpeta",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-08T00:12:58.908Z"
    },
    {
        "releaseKey": "backend:0.0.282:0.0.282-backend-1796688816681",
        "version": "0.0.282",
        "buildId": "0.0.282-backend-1796688816681",
        "channel": "backend",
        "title": "Versión 0.0.282",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-08T00:13:36.681Z"
    },
    {
        "releaseKey": "frontend:0.0.312:0.0.312-1796770242465",
        "version": "0.0.312",
        "buildId": "0.0.312-1796770242465",
        "channel": "frontend",
        "title": "Versión 0.0.312",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de precio: en el engrane Listas ya se cambia nombre y margen de cada lista y se agregan listas (existentes o nuevas) al borrador.",
                "module": "products",
                "moduleLabel": "Productos"
            },
            {
                "scope": "frontend",
                "message": "Casilla Sobre pedido, descripción en factura y buscador/validación de clave SAT con el catálogo oficial del SAT.",
                "module": "products",
                "moduleLabel": "Productos"
            },
            {
                "scope": "frontend",
                "message": "Cotizaciones y órdenes de venta: si la lista del cliente no tiene precio se toma la siguiente lista (Precio de L3); los productos Sobre pedido se marcan y avisan a Compras, con la lista en Órdenes de Compra.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            }
        ],
        "releasedAt": "2026-12-08T22:50:42.465Z"
    },
    {
        "releaseKey": "backend:0.0.283:0.0.283-backend-1796770280411",
        "version": "0.0.283",
        "buildId": "0.0.283-backend-1796770280411",
        "channel": "backend",
        "title": "Versión 0.0.283",
        "changes": [
            {
                "scope": "backend",
                "message": "docs(public-leads): orígenes de ejemplo con el dominio vexiag.com"
            },
            {
                "scope": "backend",
                "message": "Cambios en contabilidad"
            },
            {
                "scope": "backend",
                "message": "Cambios en catálogos"
            },
            {
                "scope": "backend",
                "message": "Cambios en clientes"
            },
            {
                "scope": "backend",
                "message": "Cambios en inventario"
            },
            {
                "scope": "backend",
                "message": "Cambios en price updates"
            },
            {
                "scope": "backend",
                "message": "Cambios en productos"
            },
            {
                "scope": "backend",
                "message": "Cambios en compras"
            },
            {
                "scope": "backend",
                "message": "Cambios en cotizaciones"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            },
            {
                "scope": "backend",
                "message": "Cambios en autofactura"
            }
        ],
        "releasedAt": "2026-12-08T22:51:20.411Z"
    },
    {
        "releaseKey": "frontend:0.0.313:0.0.313-1796793233650",
        "version": "0.0.313",
        "buildId": "0.0.313-1796793233650",
        "channel": "frontend",
        "title": "Versión 0.0.313",
        "changes": [
            {
                "scope": "frontend",
                "message": "El SKU se bloquea si el producto ya tiene movimientos (con opción Duplicar con otro SKU); se corrigió el alta, edición y borrado de unidades de medida; nueva pestaña Análisis con margen objetivo vs costo promedio y precio recomen",
                "module": "products",
                "moduleLabel": "Productos"
            },
            {
                "scope": "frontend",
                "message": "Cotizaciones, órdenes de venta y compras: notas por producto también en cotizaciones (pasan a la orden) y clonar abre el formulario con todo editable (cliente/proveedor, razón social, productos).",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "frontend",
                "message": "Recepción de compras con merma por lote y motivo de faltante; pestaña Recepciones en la orden de compra; nuevo módulo Mermas con seguimiento al proveedor y reporte por producto.",
                "module": "inventory",
                "moduleLabel": "Inventario"
            },
            {
                "scope": "frontend",
                "message": "Logística: portal del chofer (Mis entregas) con evidencia, módulo Retorno de unidad para aprobar entregas, regresar mercancía y liberar el camión; avance de entregas por ruta y por sucursal.",
                "module": "inventory",
                "moduleLabel": "Inventario"
            },
            {
                "scope": "frontend",
                "message": "Sección Consumo estimado por producto (promedio semanal/mensual, frecuencia y próximo pedido) con permiso nuevo de reporte.",
                "module": "customers",
                "moduleLabel": "Clientes"
            }
        ],
        "releasedAt": "2026-12-09T05:13:53.650Z"
    },
    {
        "releaseKey": "frontend:0.0.314:0.0.314-1796793349218",
        "version": "0.0.314",
        "buildId": "0.0.314-1796793349218",
        "channel": "frontend",
        "title": "Versión 0.0.314",
        "changes": [
            {
                "scope": "frontend",
                "message": "El SKU se bloquea si el producto ya tiene movimientos (con opción Duplicar con otro SKU); se corrigió el alta, edición y borrado de unidades de medida; nueva pestaña Análisis con margen objetivo vs costo promedio y precio recomen",
                "module": "products",
                "moduleLabel": "Productos"
            },
            {
                "scope": "frontend",
                "message": "Cotizaciones, órdenes de venta y compras: notas por producto también en cotizaciones (pasan a la orden) y clonar abre el formulario con todo editable (cliente/proveedor, razón social, productos).",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "frontend",
                "message": "Recepción de compras con merma por lote y motivo de faltante; pestaña Recepciones en la orden de compra; nuevo módulo Mermas con seguimiento al proveedor y reporte por producto.",
                "module": "inventory",
                "moduleLabel": "Inventario"
            },
            {
                "scope": "frontend",
                "message": "Logística: portal del chofer (Mis entregas) con evidencia, módulo Retorno de unidad para aprobar entregas, regresar mercancía y liberar el camión; avance de entregas por ruta y por sucursal.",
                "module": "inventory",
                "moduleLabel": "Inventario"
            },
            {
                "scope": "frontend",
                "message": "Sección Consumo estimado por producto (promedio semanal/mensual, frecuencia y próximo pedido) con permiso nuevo de reporte.",
                "module": "customers",
                "moduleLabel": "Clientes"
            }
        ],
        "releasedAt": "2026-12-09T05:15:49.218Z"
    },
    {
        "releaseKey": "frontend:0.0.315:0.0.315-1796793558989",
        "version": "0.0.315",
        "buildId": "0.0.315-1796793558989",
        "channel": "frontend",
        "title": "Versión 0.0.315",
        "changes": [
            {
                "scope": "frontend",
                "message": "El SKU se bloquea si el producto ya tiene movimientos (con opción Duplicar con otro SKU); se corrigió el alta, edición y borrado de unidades de medida; nueva pestaña Análisis con margen objetivo vs costo promedio y precio recomen",
                "module": "products",
                "moduleLabel": "Productos"
            },
            {
                "scope": "frontend",
                "message": "Cotizaciones, órdenes de venta y compras: notas por producto también en cotizaciones (pasan a la orden) y clonar abre el formulario con todo editable (cliente/proveedor, razón social, productos).",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "frontend",
                "message": "Recepción de compras con merma por lote y motivo de faltante; pestaña Recepciones en la orden de compra; nuevo módulo Mermas con seguimiento al proveedor y reporte por producto.",
                "module": "inventory",
                "moduleLabel": "Inventario"
            },
            {
                "scope": "frontend",
                "message": "Logística: portal del chofer (Mis entregas) con evidencia, módulo Retorno de unidad para aprobar entregas, regresar mercancía y liberar el camión; avance de entregas por ruta y por sucursal.",
                "module": "inventory",
                "moduleLabel": "Inventario"
            },
            {
                "scope": "frontend",
                "message": "Sección Consumo estimado por producto (promedio semanal/mensual, frecuencia y próximo pedido) con permiso nuevo de reporte.",
                "module": "customers",
                "moduleLabel": "Clientes"
            },
            {
                "scope": "frontend",
                "message": "El campo Clave SAT se ve como input normal y muestra «clave: descripción»; al editarlo queda solo la clave para buscar.",
                "module": "products",
                "moduleLabel": "Productos"
            }
        ],
        "releasedAt": "2026-12-09T05:19:18.989Z"
    },
    {
        "releaseKey": "backend:0.0.284:0.0.284-backend-1796793596596",
        "version": "0.0.284",
        "buildId": "0.0.284-backend-1796793596596",
        "channel": "backend",
        "title": "Versión 0.0.284",
        "changes": [
            {
                "scope": "backend",
                "message": "feat(contracts): corte mensual de cuotas HOA (GET tenant/contracts/hoa-monthly)"
            },
            {
                "scope": "backend",
                "message": "Cambios en clientes"
            },
            {
                "scope": "backend",
                "message": "Cambios en inventario"
            },
            {
                "scope": "backend",
                "message": "Cambios en productos"
            },
            {
                "scope": "backend",
                "message": "Cambios en compras"
            },
            {
                "scope": "backend",
                "message": "Cambios en cotizaciones"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            },
            {
                "scope": "backend",
                "message": "Cambios en logística"
            },
            {
                "scope": "backend",
                "message": "Cambios en driver portal"
            },
            {
                "scope": "backend",
                "message": "Cambios en unit returns"
            },
            {
                "scope": "backend",
                "message": "Cambios en waste"
            }
        ],
        "releasedAt": "2026-12-09T05:19:56.596Z"
    },
    {
        "releaseKey": "frontend:0.0.316:0.0.316-1796794792493",
        "version": "0.0.316",
        "buildId": "0.0.316-1796794792493",
        "channel": "frontend",
        "title": "Versión 0.0.316",
        "changes": [
            {
                "scope": "frontend",
                "message": "Sobre pedido ahora es un módulo que se prende por organización (solo Verdulería por ahora); en las demás no aparece la casilla, la etiqueta ni los avisos.",
                "module": "products",
                "moduleLabel": "Productos"
            },
            {
                "scope": "frontend",
                "message": "La pestaña Fotos se rediseñó (arrastrar y soltar, ver/cambiar foto y recomendaciones).",
                "module": "products",
                "moduleLabel": "Productos"
            },
            {
                "scope": "frontend",
                "message": "Submódulos: una función puede ser hija de un módulo (ej. Sobre pedido dentro de Productos) y se prende por organización sin crear permisos nuevos.",
                "module": "platform",
                "moduleLabel": "Plataforma"
            }
        ],
        "releasedAt": "2026-12-09T05:39:52.493Z"
    },
    {
        "releaseKey": "backend:0.0.285:0.0.285-backend-1796794833580",
        "version": "0.0.285",
        "buildId": "0.0.285-backend-1796794833580",
        "channel": "backend",
        "title": "Versión 0.0.285",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en accesos y permisos"
            },
            {
                "scope": "backend",
                "message": "Cambios en productos"
            },
            {
                "scope": "backend",
                "message": "Cambios en compras"
            },
            {
                "scope": "backend",
                "message": "Cambios en cotizaciones"
            }
        ],
        "releasedAt": "2026-12-09T05:40:33.580Z"
    },
    {
        "releaseKey": "frontend:0.0.317:0.0.317-1796795569013",
        "version": "0.0.317",
        "buildId": "0.0.317-1796795569013",
        "channel": "frontend",
        "title": "Versión 0.0.317",
        "changes": [
            {
                "scope": "frontend",
                "message": "La pestaña Tamaños ahora es un submódulo; solo aparece en organizaciones que venden por tamaño (Madereria).",
                "module": "products",
                "moduleLabel": "Productos"
            }
        ],
        "releasedAt": "2026-12-09T05:52:49.013Z"
    },
    {
        "releaseKey": "backend:0.0.286:0.0.286-backend-1796795605903",
        "version": "0.0.286",
        "buildId": "0.0.286-backend-1796795605903",
        "channel": "backend",
        "title": "Versión 0.0.286",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en productos"
            },
            {
                "scope": "backend",
                "message": "Cambios en accesos y permisos"
            }
        ],
        "releasedAt": "2026-12-09T05:53:25.903Z"
    },
    {
        "releaseKey": "frontend:0.0.318:0.0.318-1796796079767",
        "version": "0.0.318",
        "buildId": "0.0.318-1796796079767",
        "channel": "frontend",
        "title": "Versión 0.0.318",
        "changes": [
            {
                "scope": "frontend",
                "message": "Sobre pedido ahora es un interruptor compacto debajo de Categoría y Subcategoría.",
                "module": "products",
                "moduleLabel": "Productos"
            }
        ],
        "releasedAt": "2026-12-09T06:01:19.767Z"
    },
    {
        "releaseKey": "backend:0.0.287:0.0.287-backend-1796796115481",
        "version": "0.0.287",
        "buildId": "0.0.287-backend-1796796115481",
        "channel": "backend",
        "title": "Versión 0.0.287",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-09T06:01:55.481Z"
    },
    {
        "releaseKey": "frontend:0.0.319:0.0.319-1796798264002",
        "version": "0.0.319",
        "buildId": "0.0.319-1796798264002",
        "channel": "frontend",
        "title": "Versión 0.0.319",
        "changes": [
            {
                "scope": "frontend",
                "message": "Nuevo flujo Creada → Reservada → En Selección → Armada; Entregadas queda en 0 hasta entregar y se quitó Faltantes del detalle.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "frontend",
                "message": "El lote tiene pestaña Retenido con las órdenes que apartan cantidad (físico, retenido y disponible); Mesa de Control muestra a cada almacén la lista para palomear por tarima.",
                "module": "inventory",
                "moduleLabel": "Inventario"
            }
        ],
        "releasedAt": "2026-12-09T06:37:44.002Z"
    },
    {
        "releaseKey": "backend:0.0.288:0.0.288-backend-1796798302836",
        "version": "0.0.288",
        "buildId": "0.0.288-backend-1796798302836",
        "channel": "backend",
        "title": "Versión 0.0.288",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en inventario"
            },
            {
                "scope": "backend",
                "message": "Cambios en planner"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            },
            {
                "scope": "backend",
                "message": "Cambios en logística"
            }
        ],
        "releasedAt": "2026-12-09T06:38:22.836Z"
    },
    {
        "releaseKey": "frontend:0.0.320:0.0.320-1796798627959",
        "version": "0.0.320",
        "buildId": "0.0.320-1796798627959",
        "channel": "frontend",
        "title": "Versión 0.0.320",
        "changes": [
            {
                "scope": "frontend",
                "message": "Mesa de Control: Configurar posiciones con header nuevo, botón Nueva posición junto a la sucursal y modal para crear y editar.",
                "module": "inventory",
                "moduleLabel": "Inventario"
            }
        ],
        "releasedAt": "2026-12-09T06:43:47.959Z"
    },
    {
        "releaseKey": "backend:0.0.289:0.0.289-backend-1796798665429",
        "version": "0.0.289",
        "buildId": "0.0.289-backend-1796798665429",
        "channel": "backend",
        "title": "Versión 0.0.289",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-09T06:44:25.429Z"
    },
    {
        "releaseKey": "frontend:0.0.321:0.0.321-1796798877945",
        "version": "0.0.321",
        "buildId": "0.0.321-1796798877945",
        "channel": "frontend",
        "title": "Versión 0.0.321",
        "changes": [
            {
                "scope": "frontend",
                "message": "Mesa de Control: las posiciones se acomodan arrastrándolas en la vista previa; ya no se piden fila, columna ni orden.",
                "module": "inventory",
                "moduleLabel": "Inventario"
            }
        ],
        "releasedAt": "2026-12-09T06:47:57.945Z"
    },
    {
        "releaseKey": "backend:0.0.290:0.0.290-backend-1796798914741",
        "version": "0.0.290",
        "buildId": "0.0.290-backend-1796798914741",
        "channel": "backend",
        "title": "Versión 0.0.290",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-09T06:48:34.741Z"
    },
    {
        "releaseKey": "frontend:0.0.322:0.0.322-1796799755616",
        "version": "0.0.322",
        "buildId": "0.0.322-1796799755616",
        "channel": "frontend",
        "title": "Versión 0.0.322",
        "changes": [
            {
                "scope": "frontend",
                "message": "Logística: Flota tiene botón Importar de 3D Tracking que da de alta las unidades del GPS; los viajes ahora tienen folio legible como NOV926-LUN-1.",
                "module": "inventory",
                "moduleLabel": "Inventario"
            }
        ],
        "releasedAt": "2026-12-09T07:02:35.616Z"
    },
    {
        "releaseKey": "backend:0.0.291:0.0.291-backend-1796799793172",
        "version": "0.0.291",
        "buildId": "0.0.291-backend-1796799793172",
        "channel": "backend",
        "title": "Versión 0.0.291",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en logística"
            }
        ],
        "releasedAt": "2026-12-09T07:03:13.172Z"
    },
    {
        "releaseKey": "frontend:0.0.323:0.0.323-1796800077308",
        "version": "0.0.323",
        "buildId": "0.0.323-1796800077308",
        "channel": "frontend",
        "title": "Versión 0.0.323",
        "changes": [
            {
                "scope": "frontend",
                "message": "Logística: al importar de 3D Tracking se pueden enlazar los camiones existentes por nombre o placa para ver su ubicación en tiempo real; la lista de Rastreo GPS ya no corta la fila ni los tips de los botones.",
                "module": "inventory",
                "moduleLabel": "Inventario"
            }
        ],
        "releasedAt": "2026-12-09T07:07:57.308Z"
    },
    {
        "releaseKey": "backend:0.0.292:0.0.292-backend-1796800116900",
        "version": "0.0.292",
        "buildId": "0.0.292-backend-1796800116900",
        "channel": "backend",
        "title": "Versión 0.0.292",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en logística"
            }
        ],
        "releasedAt": "2026-12-09T07:08:36.900Z"
    },
    {
        "releaseKey": "frontend:0.0.324:0.0.324-1796801172536",
        "version": "0.0.324",
        "buildId": "0.0.324-1796801172536",
        "channel": "frontend",
        "title": "Versión 0.0.324",
        "changes": [
            {
                "scope": "frontend",
                "message": "Inventario abre con la razón social predeterminada (respetando las sucursales asignadas a cada empleado) y los lotes demo ahora tienen código corto como VTI-TIJ-SECO-00001.",
                "module": "inventory",
                "moduleLabel": "Inventario"
            },
            {
                "scope": "frontend",
                "message": "Detalle de orden: la pestaña Lotes va después de Productos y el código de lote tiene su propia columna.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "frontend",
                "message": "Proveedores: el botón Cargar constancia SAT ya no se aplasta; razón social predeterminada configurable.",
                "module": "settings",
                "moduleLabel": "Configuración"
            },
            {
                "scope": "frontend",
                "message": "Logística: mapa del viaje más limpio con pines chicos y camión encima; globo de la entrega con contacto del cliente y acceso a su ficha.",
                "module": "inventory",
                "moduleLabel": "Inventario"
            }
        ],
        "releasedAt": "2026-12-09T07:26:12.536Z"
    },
    {
        "releaseKey": "backend:0.0.293:0.0.293-backend-1796801211438",
        "version": "0.0.293",
        "buildId": "0.0.293-backend-1796801211438",
        "channel": "backend",
        "title": "Versión 0.0.293",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en facturación"
            },
            {
                "scope": "backend",
                "message": "Cambios en inventario"
            }
        ],
        "releasedAt": "2026-12-09T07:26:51.438Z"
    },
    {
        "releaseKey": "frontend:0.0.325:0.0.325-1796801790362",
        "version": "0.0.325",
        "buildId": "0.0.325-1796801790362",
        "channel": "frontend",
        "title": "Versión 0.0.325",
        "changes": [
            {
                "scope": "frontend",
                "message": "Producto: General en tarjetas, Sobre pedido con su propia sección y atributos en su propia pestaña con explicación.",
                "module": "products",
                "moduleLabel": "Productos"
            },
            {
                "scope": "frontend",
                "message": "Logística: el folio de la venta en un viaje abre la orden encima, sin salir del viaje.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            }
        ],
        "releasedAt": "2026-12-09T07:36:30.362Z"
    },
    {
        "releaseKey": "backend:0.0.294:0.0.294-backend-1796801827169",
        "version": "0.0.294",
        "buildId": "0.0.294-backend-1796801827169",
        "channel": "backend",
        "title": "Versión 0.0.294",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-09T07:37:07.169Z"
    },
    {
        "releaseKey": "frontend:0.0.326:0.0.326-1796803865438",
        "version": "0.0.326",
        "buildId": "0.0.326-1796803865438",
        "channel": "frontend",
        "title": "Versión 0.0.326",
        "changes": [
            {
                "scope": "frontend",
                "message": "Razón social: la pestaña Impuestos ahora se llama Configuraciones (impuestos, transferencias y predeterminada).",
                "module": "settings",
                "moduleLabel": "Configuración"
            },
            {
                "scope": "frontend",
                "message": "El estado Armada ahora es Lista para envío y el filtro sigue el flujo (Creada, Reservada, En selección, Lista para envío, En camino, Cancelada). Cancelar un viaje suelta sus órdenes.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "frontend",
                "message": "Menú lateral reorganizado en grupos que se expanden (Ventas, Compras, Punto de venta, Inventario, Almacén, Logística, Catálogo, Contabilidad, Reportes) con buscador Ctrl K.",
                "module": "platform",
                "moduleLabel": "Plataforma"
            },
            {
                "scope": "frontend",
                "message": "Pestaña Pagos y diálogo Registrar pago rediseñados: mosaicos de saldo, pagos en tarjetas, método con íconos y botón Saldo completo.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "frontend",
                "message": "Logística: Viajes abre en calendario e Instrucciones explica cada pestaña y los estados de la orden.",
                "module": "inventory",
                "moduleLabel": "Inventario"
            },
            {
                "scope": "frontend",
                "message": "Producto: el aviso de SKU bloqueado ahora es un ícono con tooltip; clic para ver la explicación y duplicar.",
                "module": "products",
                "moduleLabel": "Productos"
            }
        ],
        "releasedAt": "2026-12-09T08:11:05.438Z"
    },
    {
        "releaseKey": "backend:0.0.295:0.0.295-backend-1796803916199",
        "version": "0.0.295",
        "buildId": "0.0.295-backend-1796803916199",
        "channel": "backend",
        "title": "Versión 0.0.295",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en inventario"
            },
            {
                "scope": "backend",
                "message": "Cambios en planner"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            },
            {
                "scope": "backend",
                "message": "Cambios en logística"
            }
        ],
        "releasedAt": "2026-12-09T08:11:56.199Z"
    },
    {
        "releaseKey": "frontend:0.0.327:0.0.327-1796804872791",
        "version": "0.0.327",
        "buildId": "0.0.327-1796804872791",
        "channel": "frontend",
        "title": "Versión 0.0.327",
        "changes": [
            {
                "scope": "frontend",
                "message": "Menú: Almacén agrupa Existencias, Mermas y Mesa de Control; Planificador pasa a Logística.",
                "module": "platform",
                "moduleLabel": "Plataforma"
            },
            {
                "scope": "frontend",
                "message": "Logística: Retorno de unidad ya va pegada arriba como Viajes.",
                "module": "inventory",
                "moduleLabel": "Inventario"
            },
            {
                "scope": "frontend",
                "message": "Menú: en Almacén la opción se llama Inventario y se agrega Transferencias.",
                "module": "platform",
                "moduleLabel": "Plataforma"
            },
            {
                "scope": "frontend",
                "message": "Menú: título Pólux más chico y botón de fijar más limpio.",
                "module": "platform",
                "moduleLabel": "Plataforma"
            },
            {
                "scope": "frontend",
                "message": "Menú: Logística muestra solo Viajes, Planificador y Retorno de unidad; el resto va en sus pestañas.",
                "module": "platform",
                "moduleLabel": "Plataforma"
            }
        ],
        "releasedAt": "2026-12-09T08:27:52.791Z"
    },
    {
        "releaseKey": "backend:0.0.296:0.0.296-backend-1796804908540",
        "version": "0.0.296",
        "buildId": "0.0.296-backend-1796804908540",
        "channel": "backend",
        "title": "Versión 0.0.296",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-09T08:28:28.540Z"
    },
    {
        "releaseKey": "frontend:0.0.328:0.0.328-1796839235197",
        "version": "0.0.328",
        "buildId": "0.0.328-1796839235197",
        "channel": "frontend",
        "title": "Versión 0.0.328",
        "changes": [
            {
                "scope": "frontend",
                "message": "Planificador: el envío con unidad y chofer crea el viaje en Viajes con sus órdenes; columnas de día con ancho ajustable. Una unidad o chofer puede tener varios viajes Creado; solo uno En ruta.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "frontend",
                "message": "Actualización de precio: clic en el producto abre su configuración; las celdas sin precio muestran el precio actual del catálogo.",
                "module": "products",
                "moduleLabel": "Productos"
            }
        ],
        "releasedAt": "2026-12-09T18:00:35.197Z"
    },
    {
        "releaseKey": "backend:0.0.297:0.0.297-backend-1796839271061",
        "version": "0.0.297",
        "buildId": "0.0.297-backend-1796839271061",
        "channel": "backend",
        "title": "Versión 0.0.297",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en planner"
            },
            {
                "scope": "backend",
                "message": "Cambios en price updates"
            },
            {
                "scope": "backend",
                "message": "Cambios en logística"
            },
            {
                "scope": "backend",
                "message": "Cambios en inventario"
            }
        ],
        "releasedAt": "2026-12-09T18:01:11.061Z"
    },
    {
        "releaseKey": "frontend:0.0.329:0.0.329-1796840991406",
        "version": "0.0.329",
        "buildId": "0.0.329-1796840991406",
        "channel": "frontend",
        "title": "Versión 0.0.329",
        "changes": [
            {
                "scope": "frontend",
                "message": "Logística: Planificador como pestaña a la derecha de Viajes y Rastreo GPS con los mismos márgenes que Viajes.",
                "module": "platform",
                "moduleLabel": "Plataforma"
            },
            {
                "scope": "frontend",
                "message": "Producto › Precios: 'Usar en márgenes' pasa a la columna de acciones, ya no junto al nombre de la lista.",
                "module": "products",
                "moduleLabel": "Productos"
            }
        ],
        "releasedAt": "2026-12-09T18:29:51.406Z"
    },
    {
        "releaseKey": "backend:0.0.298:0.0.298-backend-1796841032236",
        "version": "0.0.298",
        "buildId": "0.0.298-backend-1796841032236",
        "channel": "backend",
        "title": "Versión 0.0.298",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-09T18:30:32.236Z"
    },
    {
        "releaseKey": "frontend:0.0.330:0.0.330-1796842349737",
        "version": "0.0.330",
        "buildId": "0.0.330-1796842349737",
        "channel": "frontend",
        "title": "Versión 0.0.330",
        "changes": [
            {
                "scope": "frontend",
                "message": "Mesa de Control: órdenes en cola compactas y agrupadas por envío (unidad y chofer), filtro por unidad y envío/camión en la tarima del mapa.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "backend",
                "message": "Viajes planeados: al cambiar de día el viaje toma el folio del día nuevo.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            }
        ],
        "releasedAt": "2026-12-09T18:52:29.737Z"
    },
    {
        "releaseKey": "backend:0.0.299:0.0.299-backend-1796842383370",
        "version": "0.0.299",
        "buildId": "0.0.299-backend-1796842383370",
        "channel": "backend",
        "title": "Versión 0.0.299",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en logística"
            }
        ],
        "releasedAt": "2026-12-09T18:53:03.370Z"
    },
    {
        "releaseKey": "frontend:0.0.331:0.0.331-1796842564895",
        "version": "0.0.331",
        "buildId": "0.0.331-1796842564895",
        "channel": "frontend",
        "title": "Versión 0.0.331",
        "changes": [
            {
                "scope": "frontend",
                "message": "Planificador: cada envío con su color para separar sus órdenes.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            }
        ],
        "releasedAt": "2026-12-09T18:56:04.895Z"
    },
    {
        "releaseKey": "backend:0.0.300:0.0.300-backend-1796842598396",
        "version": "0.0.300",
        "buildId": "0.0.300-backend-1796842598396",
        "channel": "backend",
        "title": "Versión 0.0.300",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-09T18:56:38.396Z"
    },
    {
        "releaseKey": "frontend:0.0.332:0.0.332-1796843379669",
        "version": "0.0.332",
        "buildId": "0.0.332-1796843379669",
        "channel": "frontend",
        "title": "Versión 0.0.332",
        "changes": [
            {
                "scope": "frontend",
                "message": "Mesa de Control: vista del almacén Frío/Seco rediseñada (tarima destino en grande, checklist y un botón) y Almacenes muestra el prefijo (FRIO/SECO).",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            }
        ],
        "releasedAt": "2026-12-09T19:09:39.669Z"
    },
    {
        "releaseKey": "backend:0.0.301:0.0.301-backend-1796843413387",
        "version": "0.0.301",
        "buildId": "0.0.301-backend-1796843413387",
        "channel": "backend",
        "title": "Versión 0.0.301",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en inventario"
            }
        ],
        "releasedAt": "2026-12-09T19:10:13.387Z"
    },
    {
        "releaseKey": "frontend:0.0.333:0.0.333-1796844537117",
        "version": "0.0.333",
        "buildId": "0.0.333-1796844537117",
        "channel": "frontend",
        "title": "Versión 0.0.333",
        "changes": [
            {
                "scope": "frontend",
                "message": "Mesa de Control: el almacén Frío/Seco ve solo tarjetas por tarima con lo que va (checklist y Listo); sin filtros ni mapa.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            }
        ],
        "releasedAt": "2026-12-09T19:28:57.117Z"
    },
    {
        "releaseKey": "backend:0.0.302:0.0.302-backend-1796844570402",
        "version": "0.0.302",
        "buildId": "0.0.302-backend-1796844570402",
        "channel": "backend",
        "title": "Versión 0.0.302",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-09T19:29:30.402Z"
    },
    {
        "releaseKey": "frontend:0.0.334:0.0.334-1796859768754",
        "version": "0.0.334",
        "buildId": "0.0.334-1796859768754",
        "channel": "frontend",
        "title": "Versión 0.0.334",
        "changes": [
            {
                "scope": "frontend",
                "message": "POS Caja: barra de arriba en una fila y panel de cobro más angosto en monitores de 1024–1440px.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            },
            {
                "scope": "frontend",
                "message": "POS: báscula conectada con QZ Tray (Rhino BAR-8RS y genéricas). Producto por kilo abre Pesar al agregarlo y las líneas por kilo traen botón Pesar.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            },
            {
                "scope": "frontend",
                "message": "POS: todo producto por kilo abre Pesar al agregarlo; sin báscula se capturan los kilos a mano.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            },
            {
                "scope": "frontend",
                "message": "Báscula solo para organizaciones con el submódulo (La Verdulería) y productos marcados 'Se pesa en el punto de venta' (nueva pestaña Punto de venta del producto).",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-09T23:42:48.754Z"
    },
    {
        "releaseKey": "backend:0.0.303:0.0.303-backend-1796859803356",
        "version": "0.0.303",
        "buildId": "0.0.303-backend-1796859803356",
        "channel": "backend",
        "title": "Versión 0.0.303",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en inventario"
            },
            {
                "scope": "backend",
                "message": "Cambios en productos"
            },
            {
                "scope": "backend",
                "message": "Cambios en accesos y permisos"
            }
        ],
        "releasedAt": "2026-12-09T23:43:23.356Z"
    },
    {
        "releaseKey": "frontend:0.0.335:0.0.335-1796860806947",
        "version": "0.0.335",
        "buildId": "0.0.335-1796860806947",
        "channel": "frontend",
        "title": "Versión 0.0.335",
        "changes": [
            {
                "scope": "frontend",
                "message": "Configuración › Punto de venta: 'Pesar productos' por organización (prendido en La Verdulería). Producto: 'Se puede pesar'. Órdenes de venta y cotizaciones nunca piden peso.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            },
            {
                "scope": "frontend",
                "message": "Catálogo: columna Báscula con switch rápido 'Se pesa' y filtro (Se pesan / En kilo sin pesar), solo con Pesar productos prendido. Huevo blanco ya no se pesa.",
                "module": "products",
                "moduleLabel": "Productos"
            }
        ],
        "releasedAt": "2026-12-10T00:00:06.947Z"
    },
    {
        "releaseKey": "backend:0.0.304:0.0.304-backend-1796860844424",
        "version": "0.0.304",
        "buildId": "0.0.304-backend-1796860844424",
        "channel": "backend",
        "title": "Versión 0.0.304",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en productos"
            },
            {
                "scope": "backend",
                "message": "Cambios en accesos y permisos"
            },
            {
                "scope": "backend",
                "message": "Cambios en pos configuration"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-10T00:00:44.424Z"
    },
    {
        "releaseKey": "frontend:0.0.336:0.0.336-1796861310881",
        "version": "0.0.336",
        "buildId": "0.0.336-1796861310881",
        "channel": "frontend",
        "title": "Versión 0.0.336",
        "changes": [
            {
                "scope": "frontend",
                "message": "Báscula: la búsqueda de puertos ya no se queda dando vueltas (límite de 15 s con aviso) y se puede escribir el puerto a mano (COM3).",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-10T00:08:30.881Z"
    },
    {
        "releaseKey": "backend:0.0.305:0.0.305-backend-1796861344824",
        "version": "0.0.305",
        "buildId": "0.0.305-backend-1796861344824",
        "channel": "backend",
        "title": "Versión 0.0.305",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-10T00:09:04.824Z"
    },
    {
        "releaseKey": "frontend:0.0.337:0.0.337-1796862266257",
        "version": "0.0.337",
        "buildId": "0.0.337-1796862266257",
        "channel": "frontend",
        "title": "Versión 0.0.337",
        "changes": [
            {
                "scope": "frontend",
                "message": "Impresora y báscula: el programa de QZ se carga desde Pólux (no del CDN), con reintentos para PCs lentas y el error real en pantalla.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-10T00:24:26.257Z"
    },
    {
        "releaseKey": "backend:0.0.306:0.0.306-backend-1796862300114",
        "version": "0.0.306",
        "buildId": "0.0.306-backend-1796862300114",
        "channel": "backend",
        "title": "Versión 0.0.306",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-10T00:25:00.114Z"
    },
    {
        "releaseKey": "frontend:0.0.338:0.0.338-1796862919680",
        "version": "0.0.338",
        "buildId": "0.0.338-1796862919680",
        "channel": "frontend",
        "title": "Versión 0.0.338",
        "changes": [
            {
                "scope": "frontend",
                "message": "Báscula: botón Detectar automáticamente que prueba velocidades y tipos de lectura hasta recibir el peso.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            },
            {
                "scope": "frontend",
                "message": "Báscula: QZ ya entrega los datos tal cual (antes los descartaba si la báscula no manda el carácter de inicio); la Rhino debe leer el peso.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-10T00:35:19.680Z"
    },
    {
        "releaseKey": "backend:0.0.307:0.0.307-backend-1796862956150",
        "version": "0.0.307",
        "buildId": "0.0.307-backend-1796862956150",
        "channel": "backend",
        "title": "Versión 0.0.307",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-10T00:35:56.150Z"
    },
    {
        "releaseKey": "frontend:0.0.339:0.0.339-1796863653227",
        "version": "0.0.339",
        "buildId": "0.0.339-1796863653227",
        "channel": "frontend",
        "title": "Versión 0.0.339",
        "changes": [
            {
                "scope": "frontend",
                "message": "Báscula: Detectar automáticamente prueba más formas de pedir el peso (tipo CAS y otras) y muestra el avance.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-10T00:47:33.227Z"
    },
    {
        "releaseKey": "backend:0.0.308:0.0.308-backend-1796863686727",
        "version": "0.0.308",
        "buildId": "0.0.308-backend-1796863686727",
        "channel": "backend",
        "title": "Versión 0.0.308",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-10T00:48:06.727Z"
    },
    {
        "releaseKey": "frontend:0.0.340:0.0.340-1796864061670",
        "version": "0.0.340",
        "buildId": "0.0.340-1796864061670",
        "channel": "frontend",
        "title": "Versión 0.0.340",
        "changes": [
            {
                "scope": "frontend",
                "message": "Báscula: conexión directa en Chrome (sin QZ Tray) para leer el puerto de la báscula.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-10T00:54:21.670Z"
    },
    {
        "releaseKey": "backend:0.0.309:0.0.309-backend-1796864095158",
        "version": "0.0.309",
        "buildId": "0.0.309-backend-1796864095158",
        "channel": "backend",
        "title": "Versión 0.0.309",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-10T00:54:55.158Z"
    },
    {
        "releaseKey": "frontend:0.0.341:0.0.341-1796869379012",
        "version": "0.0.341",
        "buildId": "0.0.341-1796869379012",
        "channel": "frontend",
        "title": "Versión 0.0.341",
        "changes": [
            {
                "scope": "frontend",
                "message": "Configurar impresora: íconos centrados con su texto.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-10T02:22:59.012Z"
    },
    {
        "releaseKey": "backend:0.0.310:0.0.310-backend-1796869428465",
        "version": "0.0.310",
        "buildId": "0.0.310-backend-1796869428465",
        "channel": "backend",
        "title": "Versión 0.0.310",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-10T02:23:48.465Z"
    },
    {
        "releaseKey": "frontend:0.0.343:0.0.343-1796932433881",
        "version": "0.0.343",
        "buildId": "0.0.343-1796932433881",
        "channel": "frontend",
        "title": "Versión 0.0.343",
        "changes": [
            {
                "scope": "frontend",
                "message": "Mesa de Control: el almacén captura el peso real de lo que va en kilos, y nuevo paso Verificar tarima que la deja lista o la regresa a frío/seco.",
                "module": "inventory",
                "moduleLabel": "Inventario"
            }
        ],
        "releasedAt": "2026-12-10T19:53:53.881Z"
    },
    {
        "releaseKey": "backend:0.0.311:0.0.311-backend-1796932470894",
        "version": "0.0.311",
        "buildId": "0.0.311-backend-1796932470894",
        "channel": "backend",
        "title": "Versión 0.0.311",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en inventario"
            }
        ],
        "releasedAt": "2026-12-10T19:54:30.894Z"
    },
    {
        "releaseKey": "frontend:0.0.344:0.0.344-1796934295921",
        "version": "0.0.344",
        "buildId": "0.0.344-1796934295921",
        "channel": "frontend",
        "title": "Versión 0.0.344",
        "changes": [
            {
                "scope": "frontend",
                "message": "Sobreventa: lo que no hay en inventario se separa en otra orden marcada Sobreventa y Compras recibe aviso con número en el menú y la lista para comprar.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "frontend",
                "message": "El total de la orden se ajusta al peso real que entregó el almacén (se cobra y factura lo entregado; se ve lo que pidió).",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            }
        ],
        "releasedAt": "2026-12-10T20:24:55.921Z"
    },
    {
        "releaseKey": "backend:0.0.312:0.0.312-backend-1796934337563",
        "version": "0.0.312",
        "buildId": "0.0.312-backend-1796934337563",
        "channel": "backend",
        "title": "Versión 0.0.312",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en accesos y permisos"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            },
            {
                "scope": "backend",
                "message": "Cambios en inventario"
            }
        ],
        "releasedAt": "2026-12-10T20:25:37.563Z"
    },
    {
        "releaseKey": "frontend:0.0.345:0.0.345-1796935909657",
        "version": "0.0.345",
        "buildId": "0.0.345-1796935909657",
        "channel": "frontend",
        "title": "Versión 0.0.345",
        "changes": [
            {
                "scope": "frontend",
                "message": "Recepción de compras: los productos que se pesan piden los kilos de la báscula y entran al inventario en kilos reales (10 cajas → 187.4 kg).",
                "module": "purchase-orders",
                "moduleLabel": "Órdenes de compra"
            }
        ],
        "releasedAt": "2026-12-10T20:51:49.657Z"
    },
    {
        "releaseKey": "backend:0.0.313:0.0.313-backend-1796935952186",
        "version": "0.0.313",
        "buildId": "0.0.313-backend-1796935952186",
        "channel": "backend",
        "title": "Versión 0.0.313",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en compras"
            }
        ],
        "releasedAt": "2026-12-10T20:52:32.186Z"
    },
    {
        "releaseKey": "frontend:0.0.346:0.0.346-1796938551029",
        "version": "0.0.346",
        "buildId": "0.0.346-1796938551029",
        "channel": "frontend",
        "title": "Versión 0.0.346",
        "changes": [
            {
                "scope": "frontend",
                "message": "Corrección: se quitó Sobreventa. Los productos Sobre pedido se separan en otra orden marcada Sobre pedido y Compras las ve en el botón Sobre pedido.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "frontend",
                "message": "Recibo de compra ordenado en una fila por producto; en iPad la lista de productos se cierra al elegir y Ver producto abre en otra pestaña.",
                "module": "purchase-orders",
                "moduleLabel": "Órdenes de compra"
            }
        ],
        "releasedAt": "2026-12-10T21:35:51.029Z"
    },
    {
        "releaseKey": "backend:0.0.314:0.0.314-backend-1796938593412",
        "version": "0.0.314",
        "buildId": "0.0.314-backend-1796938593412",
        "channel": "backend",
        "title": "Versión 0.0.314",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en accesos y permisos"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-10T21:36:33.412Z"
    },
    {
        "releaseKey": "frontend:0.0.347:0.0.347-1796938638813",
        "version": "0.0.347",
        "buildId": "0.0.347-1796938638813",
        "channel": "frontend",
        "title": "Versión 0.0.347",
        "changes": [
            {
                "scope": "frontend",
                "message": "Cambios en compras"
            }
        ],
        "releasedAt": "2026-12-10T21:37:18.813Z"
    },
    {
        "releaseKey": "backend:0.0.315:0.0.315-backend-1796938677437",
        "version": "0.0.315",
        "buildId": "0.0.315-backend-1796938677437",
        "channel": "backend",
        "title": "Versión 0.0.315",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-10T21:37:57.437Z"
    },
    {
        "releaseKey": "frontend:0.0.348:0.0.348-1796945654225",
        "version": "0.0.348",
        "buildId": "0.0.348-1796945654225",
        "channel": "frontend",
        "title": "Versión 0.0.348",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-10T23:34:14.225Z"
    },
    {
        "releaseKey": "backend:0.0.316:0.0.316-backend-1796945695873",
        "version": "0.0.316",
        "buildId": "0.0.316-backend-1796945695873",
        "channel": "backend",
        "title": "Versión 0.0.316",
        "changes": [
            {
                "scope": "backend",
                "message": "fix(carta-porte): SubTotal y Total sin decimales con moneda XXX (CFDI40107)"
            }
        ],
        "releasedAt": "2026-12-10T23:34:55.873Z"
    },
    {
        "releaseKey": "frontend:0.0.351:0.0.351-1796971216801",
        "version": "0.0.351",
        "buildId": "0.0.351-1796971216801",
        "channel": "frontend",
        "title": "Versión 0.0.351",
        "changes": [
            {
                "scope": "frontend",
                "message": "Crear orden de compra: sin almacén (se elige por producto al recibir), razón social y sucursal por defecto, y pestaña Productos como en órdenes de venta",
                "module": "purchase-orders",
                "moduleLabel": "Órdenes de compra"
            },
            {
                "scope": "frontend",
                "message": "Planificador: clic en el día lo abre a pantalla completa con los envíos en columnas (unidad y chofer), flechita para cerrar cada envío, «F» en pedidos facturados con detalle, encabezados con solo unidad y chofer, y sin selección de texto en",
                "module": "logistics",
                "moduleLabel": "Logística"
            }
        ],
        "releasedAt": "2026-12-11T06:40:16.801Z"
    },
    {
        "releaseKey": "backend:0.0.317:0.0.317-backend-1796971256458",
        "version": "0.0.317",
        "buildId": "0.0.317-backend-1796971256458",
        "channel": "backend",
        "title": "Versión 0.0.317",
        "changes": [
            {
                "scope": "backend",
                "message": "feat(precios): precio de venta en USD que se cobra en pesos con el T.C. del día"
            },
            {
                "scope": "backend",
                "message": "Cambios en planner"
            },
            {
                "scope": "backend",
                "message": "Cambios en compras"
            }
        ],
        "releasedAt": "2026-12-11T06:40:56.458Z"
    },
    {
        "releaseKey": "frontend:0.0.352:0.0.352-1796972407878",
        "version": "0.0.352",
        "buildId": "0.0.352-1796972407878",
        "channel": "frontend",
        "title": "Versión 0.0.352",
        "changes": [
            {
                "scope": "frontend",
                "message": "Planificador: la vista del día a pantalla completa ahora usa el estilo del sistema, compacta, con folio, estado, F de facturada y abre la orden al tocarla",
                "module": "logistics",
                "moduleLabel": "Logística"
            }
        ],
        "releasedAt": "2026-12-11T07:00:07.878Z"
    },
    {
        "releaseKey": "backend:0.0.318:0.0.318-backend-1796972449337",
        "version": "0.0.318",
        "buildId": "0.0.318-backend-1796972449337",
        "channel": "backend",
        "title": "Versión 0.0.318",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-11T07:00:49.337Z"
    },
    {
        "releaseKey": "frontend:0.0.353:0.0.353-1796972620170",
        "version": "0.0.353",
        "buildId": "0.0.353-1796972620170",
        "channel": "frontend",
        "title": "Versión 0.0.353",
        "changes": [
            {
                "scope": "frontend",
                "message": "Planificador: vuelve el arrastrar en la vista del día a pantalla completa y las tarjetas muestran solo folio y estado a la derecha (sin ruta ni fecha)",
                "module": "logistics",
                "moduleLabel": "Logística"
            }
        ],
        "releasedAt": "2026-12-11T07:03:40.170Z"
    },
    {
        "releaseKey": "backend:0.0.319:0.0.319-backend-1796972655440",
        "version": "0.0.319",
        "buildId": "0.0.319-backend-1796972655440",
        "channel": "backend",
        "title": "Versión 0.0.319",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-11T07:04:15.440Z"
    },
    {
        "releaseKey": "frontend:0.0.354:0.0.354-1796972952963",
        "version": "0.0.354",
        "buildId": "0.0.354-1796972952963",
        "channel": "frontend",
        "title": "Versión 0.0.354",
        "changes": [
            {
                "scope": "frontend",
                "message": "Planificador: en la vista del día los envíos se acomodan como notas, uno debajo de otro en la columna que quieras, y se guarda el acomodo",
                "module": "logistics",
                "moduleLabel": "Logística"
            }
        ],
        "releasedAt": "2026-12-11T07:09:12.963Z"
    },
    {
        "releaseKey": "backend:0.0.320:0.0.320-backend-1796972986701",
        "version": "0.0.320",
        "buildId": "0.0.320-backend-1796972986701",
        "channel": "backend",
        "title": "Versión 0.0.320",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-11T07:09:46.701Z"
    },
    {
        "releaseKey": "frontend:0.0.355:0.0.355-1796974881306",
        "version": "0.0.355",
        "buildId": "0.0.355-1796974881306",
        "channel": "frontend",
        "title": "Versión 0.0.355",
        "changes": [
            {
                "scope": "frontend",
                "message": "Hora de entrega en la venta y en cada tarjeta del planificador; órdenes sin inventario (Creada) fuera de los envíos con aviso «Sin inventario»; en Viajes, valor de la mercancía por viaje y en el detalle la barra de entregadas.",
                "module": "logistics",
                "moduleLabel": "Logística"
            }
        ],
        "releasedAt": "2026-12-11T07:41:21.306Z"
    },
    {
        "releaseKey": "backend:0.0.321:0.0.321-backend-1796974917850",
        "version": "0.0.321",
        "buildId": "0.0.321-backend-1796974917850",
        "channel": "backend",
        "title": "Versión 0.0.321",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en planner"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-11T07:41:57.850Z"
    },
    {
        "releaseKey": "frontend:0.0.356:0.0.356-1796978282608",
        "version": "0.0.356",
        "buildId": "0.0.356-1796978282608",
        "channel": "frontend",
        "title": "Versión 0.0.356",
        "changes": [
            {
                "scope": "frontend",
                "message": "Faltante al verificar en Mesa de Control: lo que no había pasa a una orden nueva relacionada (Creada) con su fecha de entrega; se aparta sola al recibir mercancía o con «Reservar ahora»; aviso en Órdenes de venta. Interruptor por organizaci",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            }
        ],
        "releasedAt": "2026-12-11T08:38:02.608Z"
    },
    {
        "releaseKey": "backend:0.0.322:0.0.322-backend-1796978319207",
        "version": "0.0.322",
        "buildId": "0.0.322-backend-1796978319207",
        "channel": "backend",
        "title": "Versión 0.0.322",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en compras"
            },
            {
                "scope": "backend",
                "message": "Cambios en realtime"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            },
            {
                "scope": "backend",
                "message": "Cambios en inventario"
            }
        ],
        "releasedAt": "2026-12-11T08:38:39.207Z"
    },
    {
        "releaseKey": "frontend:0.0.357:0.0.357-1797014474839",
        "version": "0.0.357",
        "buildId": "0.0.357-1797014474839",
        "channel": "frontend",
        "title": "Versión 0.0.357",
        "changes": [
            {
                "scope": "frontend",
                "message": "Faltante en Mesa de Control: la orden nueva ya no lleva fecha (la pone Ventas); aviso a Ventas, número en el menú y poner la fecha desde la orden. Solo con Faltantes en otra orden (Verdulería)",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            }
        ],
        "releasedAt": "2026-12-11T18:41:14.839Z"
    },
    {
        "releaseKey": "backend:0.0.323:0.0.323-backend-1797014510843",
        "version": "0.0.323",
        "buildId": "0.0.323-backend-1797014510843",
        "channel": "backend",
        "title": "Versión 0.0.323",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            },
            {
                "scope": "backend",
                "message": "Cambios en inventario"
            }
        ],
        "releasedAt": "2026-12-11T18:41:50.843Z"
    },
    {
        "releaseKey": "frontend:0.0.358:0.0.358-1797015641986",
        "version": "0.0.358",
        "buildId": "0.0.358-1797015641986",
        "channel": "frontend",
        "title": "Versión 0.0.358",
        "changes": [
            {
                "scope": "frontend",
                "message": "Órdenes manuales a caja por razón social (Configuración → Órdenes de venta): apagado, las órdenes del administrador no salen en Contabilidad · punto de venta ni ofrecen «Enviar a caja». Verdulería Tijuana apagada; Central encendida.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            }
        ],
        "releasedAt": "2026-12-11T19:00:41.986Z"
    },
    {
        "releaseKey": "backend:0.0.324:0.0.324-backend-1797015673149",
        "version": "0.0.324",
        "buildId": "0.0.324-backend-1797015673149",
        "channel": "backend",
        "title": "Versión 0.0.324",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en contabilidad"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            },
            {
                "scope": "backend",
                "message": "Cambios en facturación"
            }
        ],
        "releasedAt": "2026-12-11T19:01:13.149Z"
    },
    {
        "releaseKey": "frontend:0.0.359:0.0.359-1797018310198",
        "version": "0.0.359",
        "buildId": "0.0.359-1797018310198",
        "channel": "frontend",
        "title": "Versión 0.0.359",
        "changes": [
            {
                "scope": "frontend",
                "message": "Cortes de caja: el fondo inicial va aparte (no cuenta en el saldo), pesos y dólares con total en pesos al tipo de cambio, cada corte parcial muestra sus órdenes, nueva Salida de dinero (Gasto o Vale con comentario) y en Contabilidad > Caja",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-11T19:45:10.198Z"
    },
    {
        "releaseKey": "backend:0.0.325:0.0.325-backend-1797018347445",
        "version": "0.0.325",
        "buildId": "0.0.325-backend-1797018347445",
        "channel": "backend",
        "title": "Versión 0.0.325",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-11T19:45:47.445Z"
    },
    {
        "releaseKey": "frontend:0.0.360:0.0.360-1797020758246",
        "version": "0.0.360",
        "buildId": "0.0.360-1797020758246",
        "channel": "frontend",
        "title": "Versión 0.0.360",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualizador de precios: al editar un precio sale un asistente con varios precios sugeridos, un slider para ajustar el precio y una fórmula (C1, C2, promedio, precio anterior o actual + margen y redondeo).",
                "module": "products",
                "moduleLabel": "Productos"
            }
        ],
        "releasedAt": "2026-12-11T20:25:58.246Z"
    },
    {
        "releaseKey": "backend:0.0.326:0.0.326-backend-1797020790217",
        "version": "0.0.326",
        "buildId": "0.0.326-backend-1797020790217",
        "channel": "backend",
        "title": "Versión 0.0.326",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-11T20:26:30.217Z"
    },
    {
        "releaseKey": "frontend:0.0.361:0.0.361-1797031316013",
        "version": "0.0.361",
        "buildId": "0.0.361-1797031316013",
        "channel": "frontend",
        "title": "Versión 0.0.361",
        "changes": [
            {
                "scope": "frontend",
                "message": "Mesa de Control · Almacén: tarjetas compactas para celular y botón «Falta» por producto (nada o parcial); el verificador ve el faltante que reportó el almacén.",
                "module": "inventory",
                "moduleLabel": "Inventario"
            }
        ],
        "releasedAt": "2026-12-11T23:21:56.013Z"
    },
    {
        "releaseKey": "backend:0.0.327:0.0.327-backend-1797031356460",
        "version": "0.0.327",
        "buildId": "0.0.327-backend-1797031356460",
        "channel": "backend",
        "title": "Versión 0.0.327",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-11T23:22:36.460Z"
    },
    {
        "releaseKey": "frontend:0.0.362:0.0.362-1797031471458",
        "version": "0.0.362",
        "buildId": "0.0.362-1797031471458",
        "channel": "frontend",
        "title": "Versión 0.0.362",
        "changes": [
            {
                "scope": "frontend",
                "message": "Mesa de Control · Almacén en celular: título con el nombre del almacén, día en la misma fila y campo de peso en kg más claro.",
                "module": "inventory",
                "moduleLabel": "Inventario"
            }
        ],
        "releasedAt": "2026-12-11T23:24:31.458Z"
    },
    {
        "releaseKey": "backend:0.0.328:0.0.328-backend-1797031511556",
        "version": "0.0.328",
        "buildId": "0.0.328-backend-1797031511556",
        "channel": "backend",
        "title": "Versión 0.0.328",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-11T23:25:11.556Z"
    },
    {
        "releaseKey": "frontend:0.0.363:0.0.363-1797031952634",
        "version": "0.0.363",
        "buildId": "0.0.363-1797031952634",
        "channel": "frontend",
        "title": "Versión 0.0.363",
        "changes": [
            {
                "scope": "frontend",
                "message": "Mesa de Control · Almacén: el campo de peso (kg) y el de «Hay» ya no toman el estilo global de formulario en celular.",
                "module": "inventory",
                "moduleLabel": "Inventario"
            }
        ],
        "releasedAt": "2026-12-11T23:32:32.634Z"
    },
    {
        "releaseKey": "backend:0.0.329:0.0.329-backend-1797031992102",
        "version": "0.0.329",
        "buildId": "0.0.329-backend-1797031992102",
        "channel": "backend",
        "title": "Versión 0.0.329",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-11T23:33:12.102Z"
    },
    {
        "releaseKey": "frontend:0.0.364:0.0.364-1797032106268",
        "version": "0.0.364",
        "buildId": "0.0.364-1797032106268",
        "channel": "frontend",
        "title": "Versión 0.0.364",
        "changes": [
            {
                "scope": "frontend",
                "message": "Mesa de Control · Almacén: tocar la tarima la abre en pantalla completa en el celular para trabajar solo esa (iOS y Android).",
                "module": "inventory",
                "moduleLabel": "Inventario"
            }
        ],
        "releasedAt": "2026-12-11T23:35:06.268Z"
    },
    {
        "releaseKey": "backend:0.0.330:0.0.330-backend-1797032145424",
        "version": "0.0.330",
        "buildId": "0.0.330-backend-1797032145424",
        "channel": "backend",
        "title": "Versión 0.0.330",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-11T23:35:45.424Z"
    },
    {
        "releaseKey": "frontend:0.0.365:0.0.365-1797032583131",
        "version": "0.0.365",
        "buildId": "0.0.365-1797032583131",
        "channel": "frontend",
        "title": "Versión 0.0.365",
        "changes": [
            {
                "scope": "frontend",
                "message": "Mesa de Control · Almacén: «N por surtir» junto al nombre del almacén, menos espacio arriba.",
                "module": "inventory",
                "moduleLabel": "Inventario"
            }
        ],
        "releasedAt": "2026-12-11T23:43:03.131Z"
    },
    {
        "releaseKey": "backend:0.0.331:0.0.331-backend-1797032622464",
        "version": "0.0.331",
        "buildId": "0.0.331-backend-1797032622464",
        "channel": "backend",
        "title": "Versión 0.0.331",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-11T23:43:42.464Z"
    },
    {
        "releaseKey": "frontend:0.0.366:0.0.366-1797033351155",
        "version": "0.0.366",
        "buildId": "0.0.366-1797033351155",
        "channel": "frontend",
        "title": "Versión 0.0.366",
        "changes": [
            {
                "scope": "frontend",
                "message": "Proveedores · Cuentas: rediseño por moneda (adeudado, a favor, pagado) y lista de todos los pagos al proveedor con fecha, OC, método, monto y moneda.",
                "module": "vendors",
                "moduleLabel": "Proveedores"
            }
        ],
        "releasedAt": "2026-12-11T23:55:51.155Z"
    },
    {
        "releaseKey": "backend:0.0.332:0.0.332-backend-1797033391444",
        "version": "0.0.332",
        "buildId": "0.0.332-backend-1797033391444",
        "channel": "backend",
        "title": "Versión 0.0.332",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en proveedores"
            }
        ],
        "releasedAt": "2026-12-11T23:56:31.444Z"
    },
    {
        "releaseKey": "frontend:0.0.367:0.0.367-1797033538513",
        "version": "0.0.367",
        "buildId": "0.0.367-1797033538513",
        "channel": "frontend",
        "title": "Versión 0.0.367",
        "changes": [
            {
                "scope": "frontend",
                "message": "Mesa de Control: vista del verificador para celular con el avance de cada almacén por tarima y botón «Verificar tarima» cuando todos terminan.",
                "module": "inventory",
                "moduleLabel": "Inventario"
            }
        ],
        "releasedAt": "2026-12-11T23:58:58.513Z"
    },
    {
        "releaseKey": "backend:0.0.333:0.0.333-backend-1797033578221",
        "version": "0.0.333",
        "buildId": "0.0.333-backend-1797033578221",
        "channel": "backend",
        "title": "Versión 0.0.333",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-11T23:59:38.221Z"
    },
    {
        "releaseKey": "frontend:0.0.368:0.0.368-1797034022600",
        "version": "0.0.368",
        "buildId": "0.0.368-1797034022600",
        "channel": "frontend",
        "title": "Versión 0.0.368",
        "changes": [
            {
                "scope": "frontend",
                "message": "Proveedores · Cuentas: OC pendientes, a favor y pagado en renglones legibles (sin textos cortados).",
                "module": "vendors",
                "moduleLabel": "Proveedores"
            }
        ],
        "releasedAt": "2026-12-12T00:07:02.600Z"
    },
    {
        "releaseKey": "backend:0.0.334:0.0.334-backend-1797034061698",
        "version": "0.0.334",
        "buildId": "0.0.334-backend-1797034061698",
        "channel": "backend",
        "title": "Versión 0.0.334",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-12T00:07:41.698Z"
    },
    {
        "releaseKey": "frontend:0.0.369:0.0.369-1797040368725",
        "version": "0.0.369",
        "buildId": "0.0.369-1797040368725",
        "channel": "frontend",
        "title": "Versión 0.0.369",
        "changes": [
            {
                "scope": "frontend",
                "message": "Mesa de Control: el verificador indica cuánto falta o sobra (el almacén ve «Agrega/Retira»), sin filtro por unidad; «Subir a la unidad» solo Logística, Mesa de Control lo ve apagado y guarda en resguardo.",
                "module": "inventory",
                "moduleLabel": "Inventario"
            }
        ],
        "releasedAt": "2026-12-12T01:52:48.725Z"
    },
    {
        "releaseKey": "backend:0.0.335:0.0.335-backend-1797040410144",
        "version": "0.0.335",
        "buildId": "0.0.335-backend-1797040410144",
        "channel": "backend",
        "title": "Versión 0.0.335",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en inventario"
            }
        ],
        "releasedAt": "2026-12-12T01:53:30.144Z"
    },
    {
        "releaseKey": "frontend:0.0.370:0.0.370-1797041823560",
        "version": "0.0.370",
        "buildId": "0.0.370-1797041823560",
        "channel": "frontend",
        "title": "Versión 0.0.370",
        "changes": [
            {
                "scope": "frontend",
                "message": "Alta de orden de venta: Mesa de control y Requiere envío nacen con el valor de cada razón social (configurable), switches compactos, atajos F2 buscar cliente, F4 nuevo cliente, Alt+1/Alt+2 pestañas; el cliente recién creado queda selecciona",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "frontend",
                "message": "Crear cliente: botón Cargar constancia SAT en Información Fiscal que llena RFC, razón social y domicilio",
                "module": "customers",
                "moduleLabel": "Clientes"
            }
        ],
        "releasedAt": "2026-12-12T02:17:03.560Z"
    },
    {
        "releaseKey": "backend:0.0.336:0.0.336-backend-1797041858846",
        "version": "0.0.336",
        "buildId": "0.0.336-backend-1797041858846",
        "channel": "backend",
        "title": "Versión 0.0.336",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en clientes"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            },
            {
                "scope": "backend",
                "message": "Cambios en facturación"
            }
        ],
        "releasedAt": "2026-12-12T02:17:38.846Z"
    },
    {
        "releaseKey": "frontend:0.0.371:0.0.371-1797042021021",
        "version": "0.0.371",
        "buildId": "0.0.371-1797042021021",
        "channel": "frontend",
        "title": "Versión 0.0.371",
        "changes": [
            {
                "scope": "frontend",
                "message": "Almacén y verificador en celular con estilo de app: lista de tarimas, pestañas, tarima en pantalla completa con avance y botón fijo «Listo».",
                "module": "inventory",
                "moduleLabel": "Inventario"
            },
            {
                "scope": "frontend",
                "message": "Celular: «Pólux» a la izquierda y menú a la derecha (abre desde la derecha).",
                "module": "platform",
                "moduleLabel": "Plataforma"
            }
        ],
        "releasedAt": "2026-12-12T02:20:21.021Z"
    },
    {
        "releaseKey": "backend:0.0.337:0.0.337-backend-1797042057720",
        "version": "0.0.337",
        "buildId": "0.0.337-backend-1797042057720",
        "channel": "backend",
        "title": "Versión 0.0.337",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-12T02:20:57.720Z"
    },
    {
        "releaseKey": "frontend:0.0.372:0.0.372-1797042375094",
        "version": "0.0.372",
        "buildId": "0.0.372-1797042375094",
        "channel": "frontend",
        "title": "Versión 0.0.372",
        "changes": [
            {
                "scope": "frontend",
                "message": "Almacén en celular: cada tarima muestra solo folio y cliente, sin unidad ni ruta.",
                "module": "inventory",
                "moduleLabel": "Inventario"
            }
        ],
        "releasedAt": "2026-12-12T02:26:15.094Z"
    },
    {
        "releaseKey": "backend:0.0.338:0.0.338-backend-1797042416823",
        "version": "0.0.338",
        "buildId": "0.0.338-backend-1797042416823",
        "channel": "backend",
        "title": "Versión 0.0.338",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-12T02:26:56.823Z"
    },
    {
        "releaseKey": "frontend:0.0.373:0.0.373-1797042584374",
        "version": "0.0.373",
        "buildId": "0.0.373-1797042584374",
        "channel": "frontend",
        "title": "Versión 0.0.373",
        "changes": [
            {
                "scope": "frontend",
                "message": "Alta de orden de venta: atajos con Ctrl (Ctrl+B buscar cliente, Ctrl+I nuevo cliente, Ctrl+1/Ctrl+2 pestañas); se quitan F2/F4 que en algunas laptops abren funciones de Windows",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            }
        ],
        "releasedAt": "2026-12-12T02:29:44.374Z"
    },
    {
        "releaseKey": "backend:0.0.339:0.0.339-backend-1797042627512",
        "version": "0.0.339",
        "buildId": "0.0.339-backend-1797042627512",
        "channel": "backend",
        "title": "Versión 0.0.339",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-12T02:30:27.512Z"
    },
    {
        "releaseKey": "frontend:0.0.374:0.0.374-1797113279558",
        "version": "0.0.374",
        "buildId": "0.0.374-1797113279558",
        "channel": "frontend",
        "title": "Versión 0.0.374",
        "changes": [
            {
                "scope": "backend",
                "message": "Transferencias: solo se reciben con el viaje en ruta; cancelar un viaje ya no se atora si alguna transferencia ya se recibió",
                "module": "inventory",
                "moduleLabel": "Inventario"
            }
        ],
        "releasedAt": "2026-12-12T22:07:59.558Z"
    },
    {
        "releaseKey": "backend:0.0.340:0.0.340-backend-1797113320908",
        "version": "0.0.340",
        "buildId": "0.0.340-backend-1797113320908",
        "channel": "backend",
        "title": "Versión 0.0.340",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en inventario"
            }
        ],
        "releasedAt": "2026-12-12T22:08:40.908Z"
    },
    {
        "releaseKey": "frontend:0.0.375:0.0.375-1797113696059",
        "version": "0.0.375",
        "buildId": "0.0.375-1797113696059",
        "channel": "frontend",
        "title": "Versión 0.0.375",
        "changes": [
            {
                "scope": "frontend",
                "message": "Recibir transferencia: si el viaje no ha iniciado, pregunta «¿Iniciar el viaje ahora y recibir?» y lo hace en un paso",
                "module": "inventory",
                "moduleLabel": "Inventario"
            },
            {
                "scope": "backend",
                "message": "Iniciar ruta: el aviso de chofer o unidad ya en ruta dice la sucursal y la fecha del otro viaje",
                "module": "logistics",
                "moduleLabel": "Logística"
            }
        ],
        "releasedAt": "2026-12-12T22:14:56.059Z"
    },
    {
        "releaseKey": "backend:0.0.341:0.0.341-backend-1797113732911",
        "version": "0.0.341",
        "buildId": "0.0.341-backend-1797113732911",
        "channel": "backend",
        "title": "Versión 0.0.341",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en inventario"
            },
            {
                "scope": "backend",
                "message": "Cambios en logística"
            }
        ],
        "releasedAt": "2026-12-12T22:15:32.911Z"
    },
    {
        "releaseKey": "frontend:0.0.376:0.0.376-1797114147053",
        "version": "0.0.376",
        "buildId": "0.0.376-1797114147053",
        "channel": "frontend",
        "title": "Versión 0.0.376",
        "changes": [
            {
                "scope": "frontend",
                "message": "Viajes: selector de sucursal con «Todas las sucursales» para administradores y usuarios con varias sucursales; cada viaje muestra el código de su sucursal",
                "module": "logistics",
                "moduleLabel": "Logística"
            }
        ],
        "releasedAt": "2026-12-12T22:22:27.053Z"
    },
    {
        "releaseKey": "backend:0.0.342:0.0.342-backend-1797114185607",
        "version": "0.0.342",
        "buildId": "0.0.342-backend-1797114185607",
        "channel": "backend",
        "title": "Versión 0.0.342",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en logística"
            }
        ],
        "releasedAt": "2026-12-12T22:23:05.607Z"
    },
    {
        "releaseKey": "frontend:0.0.377:0.0.377-1797115020994",
        "version": "0.0.377",
        "buildId": "0.0.377-1797115020994",
        "channel": "frontend",
        "title": "Versión 0.0.377",
        "changes": [
            {
                "scope": "frontend",
                "message": "Auditorías: desde un lote se audita solo ese lote; la diferencia neta solo cuenta lotes contados; botón para quitar los lotes sin contar",
                "module": "inventory",
                "moduleLabel": "Inventario"
            }
        ],
        "releasedAt": "2026-12-12T22:37:00.994Z"
    },
    {
        "releaseKey": "backend:0.0.343:0.0.343-backend-1797115064570",
        "version": "0.0.343",
        "buildId": "0.0.343-backend-1797115064570",
        "channel": "backend",
        "title": "Versión 0.0.343",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en inventario"
            }
        ],
        "releasedAt": "2026-12-12T22:37:44.570Z"
    },
    {
        "releaseKey": "frontend:0.0.378:0.0.378-1797115119175",
        "version": "0.0.378",
        "buildId": "0.0.378-1797115119175",
        "channel": "frontend",
        "title": "Versión 0.0.378",
        "changes": [
            {
                "scope": "frontend",
                "message": "Calendario de viajes: lista del día en columnas (unidad con sucursal y folio, chofer y destino, estatus) con borde de color",
                "module": "logistics",
                "moduleLabel": "Logística"
            }
        ],
        "releasedAt": "2026-12-12T22:38:39.175Z"
    },
    {
        "releaseKey": "backend:0.0.344:0.0.344-backend-1797115159079",
        "version": "0.0.344",
        "buildId": "0.0.344-backend-1797115159079",
        "channel": "backend",
        "title": "Versión 0.0.344",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-12T22:39:19.079Z"
    },
    {
        "releaseKey": "frontend:0.0.379:0.0.379-1797115668291",
        "version": "0.0.379",
        "buildId": "0.0.379-1797115668291",
        "channel": "frontend",
        "title": "Versión 0.0.379",
        "changes": [
            {
                "scope": "frontend",
                "message": "Auditorías: el inventario se refresca al cerrar una auditoría aplicada; el folio sale en la pestaña del lote; se quita el id interno del almacén en el listado",
                "module": "inventory",
                "moduleLabel": "Inventario"
            }
        ],
        "releasedAt": "2026-12-12T22:47:48.291Z"
    },
    {
        "releaseKey": "backend:0.0.345:0.0.345-backend-1797115706446",
        "version": "0.0.345",
        "buildId": "0.0.345-backend-1797115706446",
        "channel": "backend",
        "title": "Versión 0.0.345",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-12T22:48:26.446Z"
    },
    {
        "releaseKey": "frontend:0.0.380:0.0.380-1797122720415",
        "version": "0.0.380",
        "buildId": "0.0.380-1797122720415",
        "channel": "frontend",
        "title": "Versión 0.0.380",
        "changes": [
            {
                "scope": "frontend",
                "message": "Cortes: la vista del corte es más clara (cuenta entró − salidas − parciales = debe haber, saldo por movimiento, abonos al final) y los abonos a crédito ya no suman al corte",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-13T00:45:20.415Z"
    },
    {
        "releaseKey": "backend:0.0.346:0.0.346-backend-1797122756311",
        "version": "0.0.346",
        "buildId": "0.0.346-backend-1797122756311",
        "channel": "backend",
        "title": "Versión 0.0.346",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-13T00:45:56.311Z"
    },
    {
        "releaseKey": "frontend:0.0.381:0.0.381-1797123099364",
        "version": "0.0.381",
        "buildId": "0.0.381-1797123099364",
        "channel": "frontend",
        "title": "Versión 0.0.381",
        "changes": [
            {
                "scope": "frontend",
                "message": "Caja: corte parcial y cierre con contador nuevo (monedas, centavos, total en pesos), tabla pesos/dólares en Caja esperada y cierre, salida de dinero arreglada y botones más claros",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-13T00:51:39.364Z"
    },
    {
        "releaseKey": "backend:0.0.347:0.0.347-backend-1797123140116",
        "version": "0.0.347",
        "buildId": "0.0.347-backend-1797123140116",
        "channel": "backend",
        "title": "Versión 0.0.347",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-13T00:52:20.116Z"
    },
    {
        "releaseKey": "frontend:0.0.382:0.0.382-1797123266204",
        "version": "0.0.382",
        "buildId": "0.0.382-1797123266204",
        "channel": "frontend",
        "title": "Versión 0.0.382",
        "changes": [
            {
                "scope": "frontend",
                "message": "Cuentas por cobrar y por pagar: columnas de montos alineadas y sin subrayado de ayuda",
                "module": "accounting",
                "moduleLabel": "Contabilidad"
            }
        ],
        "releasedAt": "2026-12-13T00:54:26.204Z"
    },
    {
        "releaseKey": "backend:0.0.348:0.0.348-backend-1797123306772",
        "version": "0.0.348",
        "buildId": "0.0.348-backend-1797123306772",
        "channel": "backend",
        "title": "Versión 0.0.348",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-13T00:55:06.772Z"
    },
    {
        "releaseKey": "frontend:0.0.383:0.0.383-1797123505302",
        "version": "0.0.383",
        "buildId": "0.0.383-1797123505302",
        "channel": "frontend",
        "title": "Versión 0.0.383",
        "changes": [
            {
                "scope": "frontend",
                "message": "Factura público en general: checks, ticket y PDF por orden y paginación; ojo de ticket en tablas con órdenes; paginador compacto en español",
                "module": "accounting",
                "moduleLabel": "Contabilidad"
            },
            {
                "scope": "frontend",
                "message": "Ojo de ticket junto al folio en el listado y botón Editar notas arreglado",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            }
        ],
        "releasedAt": "2026-12-13T00:58:25.302Z"
    },
    {
        "releaseKey": "backend:0.0.349:0.0.349-backend-1797123545289",
        "version": "0.0.349",
        "buildId": "0.0.349-backend-1797123545289",
        "channel": "backend",
        "title": "Versión 0.0.349",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-13T00:59:05.289Z"
    },
    {
        "releaseKey": "frontend:0.0.384:0.0.384-1797125386800",
        "version": "0.0.384",
        "buildId": "0.0.384-1797125386800",
        "channel": "frontend",
        "title": "Versión 0.0.384",
        "changes": [
            {
                "scope": "frontend",
                "message": "Cuentas por pagar: opción Año en el periodo",
                "module": "accounting",
                "moduleLabel": "Contabilidad"
            }
        ],
        "releasedAt": "2026-12-13T01:29:46.800Z"
    },
    {
        "releaseKey": "backend:0.0.350:0.0.350-backend-1797125427909",
        "version": "0.0.350",
        "buildId": "0.0.350-backend-1797125427909",
        "channel": "backend",
        "title": "Versión 0.0.350",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-13T01:30:27.909Z"
    },
    {
        "releaseKey": "frontend:0.0.385:0.0.385-1797125470449",
        "version": "0.0.385",
        "buildId": "0.0.385-1797125470449",
        "channel": "frontend",
        "title": "Versión 0.0.385",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-13T01:31:10.449Z"
    },
    {
        "releaseKey": "backend:0.0.351:0.0.351-backend-1797125508213",
        "version": "0.0.351",
        "buildId": "0.0.351-backend-1797125508213",
        "channel": "backend",
        "title": "Versión 0.0.351",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-13T01:31:48.213Z"
    },
    {
        "releaseKey": "frontend:0.0.386:0.0.386-1797126630109",
        "version": "0.0.386",
        "buildId": "0.0.386-1797126630109",
        "channel": "frontend",
        "title": "Versión 0.0.386",
        "changes": [
            {
                "scope": "frontend",
                "message": "Detalle del corte: los pesos llevan MXN igual que los dólares llevan USD",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-13T01:50:30.109Z"
    },
    {
        "releaseKey": "backend:0.0.352:0.0.352-backend-1797126669513",
        "version": "0.0.352",
        "buildId": "0.0.352-backend-1797126669513",
        "channel": "backend",
        "title": "Versión 0.0.352",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-13T01:51:09.513Z"
    },
    {
        "releaseKey": "frontend:0.0.387:0.0.387-1797127255935",
        "version": "0.0.387",
        "buildId": "0.0.387-1797127255935",
        "channel": "frontend",
        "title": "Versión 0.0.387",
        "changes": [
            {
                "scope": "frontend",
                "message": "Caja del día: Total, Anticipo y Pendiente centrados con su encabezado",
                "module": "accounting",
                "moduleLabel": "Contabilidad"
            },
            {
                "scope": "frontend",
                "message": "Detalle del corte: ojito para ver el ticket junto al folio",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-13T02:00:55.935Z"
    },
    {
        "releaseKey": "backend:0.0.353:0.0.353-backend-1797127296071",
        "version": "0.0.353",
        "buildId": "0.0.353-backend-1797127296071",
        "channel": "backend",
        "title": "Versión 0.0.353",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-13T02:01:36.071Z"
    },
    {
        "releaseKey": "frontend:0.0.388:0.0.388-1797127861501",
        "version": "0.0.388",
        "buildId": "0.0.388-1797127861501",
        "channel": "frontend",
        "title": "Versión 0.0.388",
        "changes": [
            {
                "scope": "frontend",
                "message": "Caja del día: la tabla de órdenes muestra la hora del cobro (igual que movimientos) y la hora de la venta abajo si es distinta",
                "module": "accounting",
                "moduleLabel": "Contabilidad"
            }
        ],
        "releasedAt": "2026-12-13T02:11:01.501Z"
    },
    {
        "releaseKey": "backend:0.0.354:0.0.354-backend-1797127901922",
        "version": "0.0.354",
        "buildId": "0.0.354-backend-1797127901922",
        "channel": "backend",
        "title": "Versión 0.0.354",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en contabilidad"
            }
        ],
        "releasedAt": "2026-12-13T02:11:41.922Z"
    },
    {
        "releaseKey": "frontend:0.0.389:0.0.389-1797204363007",
        "version": "0.0.389",
        "buildId": "0.0.389-1797204363007",
        "channel": "frontend",
        "title": "Versión 0.0.389",
        "changes": [
            {
                "scope": "frontend",
                "message": "Impresoras Star TSP100 (TSP143IIIBI/U/LAN): se detectan solas y el ticket sale como imagen; las demás siguen en ESC/POS",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-13T23:26:03.007Z"
    },
    {
        "releaseKey": "backend:0.0.355:0.0.355-backend-1797204403413",
        "version": "0.0.355",
        "buildId": "0.0.355-backend-1797204403413",
        "channel": "backend",
        "title": "Versión 0.0.355",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-13T23:26:43.413Z"
    },
    {
        "releaseKey": "frontend:0.0.390:0.0.390-1797204763499",
        "version": "0.0.390",
        "buildId": "0.0.390-1797204763499",
        "channel": "frontend",
        "title": "Versión 0.0.390",
        "changes": [
            {
                "scope": "frontend",
                "message": "POS: el vendedor y cajero con código se olvidan al cerrar sesión o cambiar de organización (error «Vendedor no válido para venta POS»)",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-13T23:32:43.499Z"
    },
    {
        "releaseKey": "backend:0.0.356:0.0.356-backend-1797204803621",
        "version": "0.0.356",
        "buildId": "0.0.356-backend-1797204803621",
        "channel": "backend",
        "title": "Versión 0.0.356",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-13T23:33:23.621Z"
    },
    {
        "releaseKey": "frontend:0.0.391:0.0.391-1797205146419",
        "version": "0.0.391",
        "buildId": "0.0.391-1797205146419",
        "channel": "frontend",
        "title": "Versión 0.0.391",
        "changes": [
            {
                "scope": "frontend",
                "message": "Impresoras: instalador para Mac (QZ Tray + certificado de Pólux) en la ventana de impresoras",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-13T23:39:06.419Z"
    },
    {
        "releaseKey": "backend:0.0.357:0.0.357-backend-1797205185256",
        "version": "0.0.357",
        "buildId": "0.0.357-backend-1797205185256",
        "channel": "backend",
        "title": "Versión 0.0.357",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-13T23:39:45.256Z"
    },
    {
        "releaseKey": "frontend:0.0.392:0.0.392-1797205598485",
        "version": "0.0.392",
        "buildId": "0.0.392-1797205598485",
        "channel": "frontend",
        "title": "Versión 0.0.392",
        "changes": [
            {
                "scope": "frontend",
                "message": "Instalador Mac: cierra QZ por completo, verifica que el certificado quedó copiado y explica el permiso «Gestión de apps» si macOS lo bloquea",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-13T23:46:38.485Z"
    },
    {
        "releaseKey": "backend:0.0.358:0.0.358-backend-1797205637654",
        "version": "0.0.358",
        "buildId": "0.0.358-backend-1797205637654",
        "channel": "backend",
        "title": "Versión 0.0.358",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-13T23:47:17.654Z"
    },
    {
        "releaseKey": "frontend:0.0.393:0.0.393-1797205999778",
        "version": "0.0.393",
        "buildId": "0.0.393-1797205999778",
        "channel": "frontend",
        "title": "Versión 0.0.393",
        "changes": [
            {
                "scope": "frontend",
                "message": "Star TSP100 en Mac: se detecta también con el nombre de CUPS (Star_TSP143IIIBI) para imprimir como imagen",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-13T23:53:19.778Z"
    },
    {
        "releaseKey": "backend:0.0.359:0.0.359-backend-1797206039850",
        "version": "0.0.359",
        "buildId": "0.0.359-backend-1797206039850",
        "channel": "backend",
        "title": "Versión 0.0.359",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-13T23:53:59.850Z"
    },
    {
        "releaseKey": "frontend:0.0.394:0.0.394-1797210109714",
        "version": "0.0.394",
        "buildId": "0.0.394-1797210109714",
        "channel": "frontend",
        "title": "Versión 0.0.394",
        "changes": [
            {
                "scope": "frontend",
                "message": "Impresión en Android/iPad con Star PassPRNT: el ticket se manda a la app de Star por Bluetooth, sin QZ Tray",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-14T01:01:49.714Z"
    },
    {
        "releaseKey": "backend:0.0.360:0.0.360-backend-1797210152264",
        "version": "0.0.360",
        "buildId": "0.0.360-backend-1797210152264",
        "channel": "backend",
        "title": "Versión 0.0.360",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-14T01:02:32.264Z"
    },
    {
        "releaseKey": "frontend:0.0.395:0.0.395-1797222473299",
        "version": "0.0.395",
        "buildId": "0.0.395-1797222473299",
        "channel": "frontend",
        "title": "Versión 0.0.395",
        "changes": [
            {
                "scope": "frontend",
                "message": "Se quitó el contador «N productos» junto a Filtros",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-14T04:27:53.299Z"
    },
    {
        "releaseKey": "backend:0.0.361:0.0.361-backend-1797222516248",
        "version": "0.0.361",
        "buildId": "0.0.361-backend-1797222516248",
        "channel": "backend",
        "title": "Versión 0.0.361",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-14T04:28:36.248Z"
    },
    {
        "releaseKey": "frontend:0.0.396:0.0.396-1797277433610",
        "version": "0.0.396",
        "buildId": "0.0.396-1797277433610",
        "channel": "frontend",
        "title": "Versión 0.0.396",
        "changes": [
            {
                "scope": "frontend",
                "message": "Carta porte: corrige el error CP109 al generar; los conceptos del traslado ahora son las mercancías del viaje.",
                "module": "logistics",
                "moduleLabel": "Logística"
            }
        ],
        "releasedAt": "2026-12-14T19:43:53.610Z"
    },
    {
        "releaseKey": "backend:0.0.362:0.0.362-backend-1797277475426",
        "version": "0.0.362",
        "buildId": "0.0.362-backend-1797277475426",
        "channel": "backend",
        "title": "Versión 0.0.362",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en logística"
            }
        ],
        "releasedAt": "2026-12-14T19:44:35.426Z"
    },
    {
        "releaseKey": "frontend:0.0.397:0.0.397-1797279880152",
        "version": "0.0.397",
        "buildId": "0.0.397-1797279880152",
        "channel": "frontend",
        "title": "Versión 0.0.397",
        "changes": [
            {
                "scope": "frontend",
                "message": "Carta porte: avisa y evita el error CP184 (C2/C3 sin remolque); «Sin remolque» ya borra el remolque del camión.",
                "module": "logistics",
                "moduleLabel": "Logística"
            }
        ],
        "releasedAt": "2026-12-14T20:24:40.152Z"
    },
    {
        "releaseKey": "backend:0.0.363:0.0.363-backend-1797279924132",
        "version": "0.0.363",
        "buildId": "0.0.363-backend-1797279924132",
        "channel": "backend",
        "title": "Versión 0.0.363",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en logística"
            }
        ],
        "releasedAt": "2026-12-14T20:25:24.132Z"
    },
    {
        "releaseKey": "frontend:0.0.398:0.0.398-1797280592578",
        "version": "0.0.398",
        "buildId": "0.0.398-1797280592578",
        "channel": "frontend",
        "title": "Versión 0.0.398",
        "changes": [
            {
                "scope": "backend",
                "message": "Carta porte: valida placa de 5 a 7 caracteres y muestra el detalle del rechazo del SAT",
                "module": "logistics",
                "moduleLabel": "Logística"
            }
        ],
        "releasedAt": "2026-12-14T20:36:32.578Z"
    },
    {
        "releaseKey": "backend:0.0.364:0.0.364-backend-1797280625220",
        "version": "0.0.364",
        "buildId": "0.0.364-backend-1797280625220",
        "channel": "backend",
        "title": "Versión 0.0.364",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en facturación electrónica"
            },
            {
                "scope": "backend",
                "message": "Cambios en logística"
            }
        ],
        "releasedAt": "2026-12-14T20:37:05.220Z"
    },
    {
        "releaseKey": "frontend:0.0.399:0.0.399-1797280844155",
        "version": "0.0.399",
        "buildId": "0.0.399-1797280844155",
        "channel": "frontend",
        "title": "Versión 0.0.399",
        "changes": [
            {
                "scope": "backend",
                "message": "Carta porte: el año del vehículo se manda como AnioModeloVM (CP 3.1); antes daba XML mal formado",
                "module": "logistics",
                "moduleLabel": "Logística"
            }
        ],
        "releasedAt": "2026-12-14T20:40:44.155Z"
    },
    {
        "releaseKey": "backend:0.0.365:0.0.365-backend-1797280888028",
        "version": "0.0.365",
        "buildId": "0.0.365-backend-1797280888028",
        "channel": "backend",
        "title": "Versión 0.0.365",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en logística"
            }
        ],
        "releasedAt": "2026-12-14T20:41:28.028Z"
    },
    {
        "releaseKey": "frontend:0.0.400:0.0.400-1797281503546",
        "version": "0.0.400",
        "buildId": "0.0.400-1797281503546",
        "channel": "frontend",
        "title": "Versión 0.0.400",
        "changes": [
            {
                "scope": "backend",
                "message": "Carta porte: corrige el error 401 «fecha fuera de rango»; la fecha del CFDI usa la hora de Tijuana.",
                "module": "logistics",
                "moduleLabel": "Logística"
            }
        ],
        "releasedAt": "2026-12-14T20:51:43.546Z"
    },
    {
        "releaseKey": "backend:0.0.366:0.0.366-backend-1797281541990",
        "version": "0.0.366",
        "buildId": "0.0.366-backend-1797281541990",
        "channel": "backend",
        "title": "Versión 0.0.366",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en logística"
            }
        ],
        "releasedAt": "2026-12-14T20:52:21.991Z"
    },
    {
        "releaseKey": "frontend:0.0.401:0.0.401-1797308409067",
        "version": "0.0.401",
        "buildId": "0.0.401-1797308409067",
        "channel": "frontend",
        "title": "Versión 0.0.401",
        "changes": [
            {
                "scope": "frontend",
                "message": "Nueva pestaña Checadas en Empleados: el reloj checador ZKTeco manda las checadas al sistema y se ligan al empleado por su número. Ves entrada, salida y horas por día, y das de alta los relojes.",
                "module": "employees",
                "moduleLabel": "Empleados"
            }
        ],
        "releasedAt": "2026-12-15T04:20:09.067Z"
    },
    {
        "releaseKey": "backend:0.0.367:0.0.367-backend-1797308451515",
        "version": "0.0.367",
        "buildId": "0.0.367-backend-1797308451515",
        "channel": "backend",
        "title": "Versión 0.0.367",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en attendance"
            }
        ],
        "releasedAt": "2026-12-15T04:20:51.515Z"
    },
    {
        "releaseKey": "frontend:0.0.402:0.0.402-1797312080000",
        "version": "0.0.402",
        "buildId": "0.0.402-1797312080000",
        "channel": "frontend",
        "title": "Versión 0.0.402",
        "changes": [
            {
                "scope": "frontend",
                "message": "Número de empleado: ahora solo acepta números sin 0 al inicio (ej. 101), igual que el ID del reloj checador. El horario laboral en Editar usuario se ve más compacto.",
                "module": "employees",
                "moduleLabel": "Empleados"
            }
        ],
        "releasedAt": "2026-12-15T05:21:20.000Z"
    },
    {
        "releaseKey": "backend:0.0.368:0.0.368-backend-1797312121900",
        "version": "0.0.368",
        "buildId": "0.0.368-backend-1797312121900",
        "channel": "backend",
        "title": "Versión 0.0.368",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en attendance"
            }
        ],
        "releasedAt": "2026-12-15T05:22:01.900Z"
    },
    {
        "releaseKey": "frontend:0.0.403:0.0.403-1797312601757",
        "version": "0.0.403",
        "buildId": "0.0.403-1797312601757",
        "channel": "frontend",
        "title": "Versión 0.0.403",
        "changes": [
            {
                "scope": "frontend",
                "message": "Editar usuario desde la ficha del empleado ya trae nombre, correo y teléfono guardados. POS, Gerente, Sucursales y Es chofer ahora se prenden por empresa; en inmobiliarias no aparecen.",
                "module": "settings",
                "moduleLabel": "Configuración"
            }
        ],
        "releasedAt": "2026-12-15T05:30:01.757Z"
    },
    {
        "releaseKey": "backend:0.0.369:0.0.369-backend-1797312635082",
        "version": "0.0.369",
        "buildId": "0.0.369-backend-1797312635082",
        "channel": "backend",
        "title": "Versión 0.0.369",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-15T05:30:35.082Z"
    },
    {
        "releaseKey": "frontend:0.0.404:0.0.404-1797314153625",
        "version": "0.0.404",
        "buildId": "0.0.404-1797314153625",
        "channel": "frontend",
        "title": "Versión 0.0.404",
        "changes": [
            {
                "scope": "frontend",
                "message": "Checadas: se corrigió la lista de relojes que no aparecía después de registrar uno, y la ayuda ahora indica configurar el reloj con IP 3.13.89.156 y puerto 80.",
                "module": "employees",
                "moduleLabel": "Empleados"
            }
        ],
        "releasedAt": "2026-12-15T05:55:53.625Z"
    },
    {
        "releaseKey": "backend:0.0.370:0.0.370-backend-1797314192370",
        "version": "0.0.370",
        "buildId": "0.0.370-backend-1797314192370",
        "channel": "backend",
        "title": "Versión 0.0.370",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en attendance"
            }
        ],
        "releasedAt": "2026-12-15T05:56:32.370Z"
    },
    {
        "releaseKey": "frontend:0.0.405:0.0.405-1797314376588",
        "version": "0.0.405",
        "buildId": "0.0.405-1797314376588",
        "channel": "frontend",
        "title": "Versión 0.0.405",
        "changes": [
            {
                "scope": "frontend",
                "message": "Cada empleado ve sus últimas checadas en su ficha y en su portal (fecha, entrada, salida y horas). Las horas de checadas ahora se muestran en formato de 12 horas (a. m. / p. m.).",
                "module": "employees",
                "moduleLabel": "Empleados"
            }
        ],
        "releasedAt": "2026-12-15T05:59:36.588Z"
    },
    {
        "releaseKey": "backend:0.0.371:0.0.371-backend-1797314409457",
        "version": "0.0.371",
        "buildId": "0.0.371-backend-1797314409457",
        "channel": "backend",
        "title": "Versión 0.0.371",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en attendance"
            },
            {
                "scope": "backend",
                "message": "Cambios en empleados"
            }
        ],
        "releasedAt": "2026-12-15T06:00:09.457Z"
    },
    {
        "releaseKey": "frontend:0.0.406:0.0.406-1797317627844",
        "version": "0.0.406",
        "buildId": "0.0.406-1797317627844",
        "channel": "frontend",
        "title": "Versión 0.0.406",
        "changes": [
            {
                "scope": "frontend",
                "message": "Relojes checadores: ahora cada reloj tiene su zona horaria (Tijuana, Sonora, Centro, etc.) y el cambio de horario de verano se aplica solo. No cambia la zona horaria del resto del sistema.",
                "module": "employees",
                "moduleLabel": "Empleados"
            }
        ],
        "releasedAt": "2026-12-15T06:53:47.844Z"
    },
    {
        "releaseKey": "backend:0.0.372:0.0.372-backend-1797317666429",
        "version": "0.0.372",
        "buildId": "0.0.372-backend-1797317666429",
        "channel": "backend",
        "title": "Versión 0.0.372",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en attendance"
            }
        ],
        "releasedAt": "2026-12-15T06:54:26.429Z"
    },
    {
        "releaseKey": "frontend:0.0.407:0.0.407-1797361899810",
        "version": "0.0.407",
        "buildId": "0.0.407-1797361899810",
        "channel": "frontend",
        "title": "Versión 0.0.407",
        "changes": [
            {
                "scope": "frontend",
                "message": "Nueva opción Vender sin inventario: el punto de venta vende sin revisar ni descontar existencias y el menú oculta Almacén. Activada para La Góndola de la Venecia.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-15T19:11:39.810Z"
    },
    {
        "releaseKey": "backend:0.0.373:0.0.373-backend-1797361932640",
        "version": "0.0.373",
        "buildId": "0.0.373-backend-1797361932640",
        "channel": "backend",
        "title": "Versión 0.0.373",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en accesos y permisos"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            },
            {
                "scope": "backend",
                "message": "Cambios en inventario"
            }
        ],
        "releasedAt": "2026-12-15T19:12:12.640Z"
    },
    {
        "releaseKey": "frontend:0.0.408:0.0.408-1797362909893",
        "version": "0.0.408",
        "buildId": "0.0.408-1797362909893",
        "channel": "frontend",
        "title": "Versión 0.0.408",
        "changes": [
            {
                "scope": "frontend",
                "message": "Nueva configuración del ticket en Configuración POS › Ticket: se elige qué lleva (nombre, fecha, dirección, productos, pagos, QR, mensaje) por organización, razón social o sucursal, con vista previa. La Góndola de la Venecia queda con ticke",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            },
            {
                "scope": "frontend",
                "message": "Ticket: los nombres largos ya no rompen el ticket (el nombre se acomoda a la izquierda y el precio queda alineado a la derecha) y se puede elegir letra en negrita o alta. En impresoras Star la letra sale más gruesa.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-15T19:28:29.893Z"
    },
    {
        "releaseKey": "backend:0.0.374:0.0.374-backend-1797362946732",
        "version": "0.0.374",
        "buildId": "0.0.374-backend-1797362946732",
        "channel": "backend",
        "title": "Versión 0.0.374",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en pos configuration"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-15T19:29:06.732Z"
    },
    {
        "releaseKey": "frontend:0.0.409:0.0.409-1797376894956",
        "version": "0.0.409",
        "buildId": "0.0.409-1797376894956",
        "channel": "frontend",
        "title": "Versión 0.0.409",
        "changes": [
            {
                "scope": "frontend",
                "message": "Logística › Choferes: nuevo botón Agregar chofer. Crea al chofer solo con acceso a su portal (sin administrador) y pide licencia y RFC para la carta porte. Los choferes que no tenían rol ya pueden entrar a su portal.",
                "module": "logistics",
                "moduleLabel": "Logística"
            },
            {
                "scope": "frontend",
                "message": "Punto de venta en tableta (iPad, Samsung, Android): botones y letra más grandes, carrito más cómodo y la sucursal/vendedor en un solo botón arriba. En computadora se ve igual.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            },
            {
                "scope": "frontend",
                "message": "Anticipos ahora es un submódulo que se prende por organización (además de la casilla en cada razón social). Solo Madería lo tiene prendido; a nadie le cambia nada.",
                "module": "quotations",
                "moduleLabel": "Cotizaciones"
            }
        ],
        "releasedAt": "2026-12-15T23:21:34.956Z"
    },
    {
        "releaseKey": "backend:0.0.375:0.0.375-backend-1797376931841",
        "version": "0.0.375",
        "buildId": "0.0.375-backend-1797376931841",
        "channel": "backend",
        "title": "Versión 0.0.375",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en cotizaciones"
            },
            {
                "scope": "backend",
                "message": "Cambios en accesos y permisos"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            },
            {
                "scope": "backend",
                "message": "Cambios en logística"
            }
        ],
        "releasedAt": "2026-12-15T23:22:11.841Z"
    },
    {
        "releaseKey": "frontend:0.0.410:0.0.410-1797378415900",
        "version": "0.0.410",
        "buildId": "0.0.410-1797378415900",
        "channel": "frontend",
        "title": "Versión 0.0.410",
        "changes": [
            {
                "scope": "frontend",
                "message": "POS en tableta: el menú de sucursal y vendedor se ve ordenado (etiqueta arriba, valor abajo, botón Cambiar) y vuelve a mostrar la terminal.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            },
            {
                "scope": "frontend",
                "message": "POS en tableta: se quitó el botón + de las tarjetas; se agrega el producto tocando la tarjeta.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            },
            {
                "scope": "frontend",
                "message": "Venta directa sin caja (configurable por organización): Registrar venta la cobra en efectivo e imprime el ticket; sin cortes ni caja. También se puede configurar si el POS abre en cuadrícula o en lista. Activado para La Góndola de la Veneci",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            },
            {
                "scope": "frontend",
                "message": "POS: botones de categoría arriba de los productos (configurable por organización), el texto ya no se selecciona y en el carrito se puede deslizar a la izquierda para quitar un producto. La Góndola ya tiene sus bebidas por categoría y se qui",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-15T23:46:55.900Z"
    },
    {
        "releaseKey": "backend:0.0.376:0.0.376-backend-1797378455329",
        "version": "0.0.376",
        "buildId": "0.0.376-backend-1797378455329",
        "channel": "backend",
        "title": "Versión 0.0.376",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en inventario"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            },
            {
                "scope": "backend",
                "message": "Cambios en accesos y permisos"
            }
        ],
        "releasedAt": "2026-12-15T23:47:35.329Z"
    },
    {
        "releaseKey": "frontend:0.0.411:0.0.411-1797378713471",
        "version": "0.0.411",
        "buildId": "0.0.411-1797378713471",
        "channel": "frontend",
        "title": "Versión 0.0.411",
        "changes": [
            {
                "scope": "frontend",
                "message": "Corrección: la app se quedaba en blanco al abrir después de la actualización.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-15T23:51:53.471Z"
    },
    {
        "releaseKey": "backend:0.0.377:0.0.377-backend-1797378751567",
        "version": "0.0.377",
        "buildId": "0.0.377-backend-1797378751567",
        "channel": "backend",
        "title": "Versión 0.0.377",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-15T23:52:31.567Z"
    },
    {
        "releaseKey": "frontend:0.0.412:0.0.412-1797379366098",
        "version": "0.0.412",
        "buildId": "0.0.412-1797379366098",
        "channel": "frontend",
        "title": "Versión 0.0.412",
        "changes": [
            {
                "scope": "frontend",
                "message": "La Góndola: IVA 0% en el punto de venta (cobra el precio de lista). Venta directa ya no pide el código de vendedor después de imprimir ni avisa del corte; el menú entra directo a Ventas. Tickets en Android con precios en un solo renglón.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-16T00:02:46.098Z"
    },
    {
        "releaseKey": "backend:0.0.378:0.0.378-backend-1797379406644",
        "version": "0.0.378",
        "buildId": "0.0.378-backend-1797379406644",
        "channel": "backend",
        "title": "Versión 0.0.378",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-16T00:03:26.644Z"
    },
    {
        "releaseKey": "frontend:0.0.413:0.0.413-1797379852989",
        "version": "0.0.413",
        "buildId": "0.0.413-1797379852989",
        "channel": "frontend",
        "title": "Versión 0.0.413",
        "changes": [
            {
                "scope": "frontend",
                "message": "Tableta: el botón de sesión del POS muestra solo la sucursal; el vendedor sigue en el menú.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            },
            {
                "scope": "frontend",
                "message": "Tickets: hora de 12 h (am/pm) y, en tableta, el precio de cada producto en un solo renglón. La Góndola: encabezado «La Góndola de Venecia».",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-16T00:10:52.989Z"
    },
    {
        "releaseKey": "backend:0.0.379:0.0.379-backend-1797379891518",
        "version": "0.0.379",
        "buildId": "0.0.379-backend-1797379891518",
        "channel": "backend",
        "title": "Versión 0.0.379",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-16T00:11:31.518Z"
    },
    {
        "releaseKey": "frontend:0.0.414:0.0.414-1797380143468",
        "version": "0.0.414",
        "buildId": "0.0.414-1797380143468",
        "channel": "frontend",
        "title": "Versión 0.0.414",
        "changes": [
            {
                "scope": "frontend",
                "message": "POS: ya no sale «Ocurrió un error en el POS» por cargas que se cortan al volver de imprimir; si una venta falla, el aviso dice el código.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-16T00:15:43.468Z"
    },
    {
        "releaseKey": "backend:0.0.380:0.0.380-backend-1797380184770",
        "version": "0.0.380",
        "buildId": "0.0.380-backend-1797380184770",
        "channel": "backend",
        "title": "Versión 0.0.380",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-16T00:16:24.770Z"
    }
];
//# sourceMappingURL=releases.generated.js.map