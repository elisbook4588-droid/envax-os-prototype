# ENVAX OS v0.7 local
Abra index.html. Datos ficticios, sin servidor ni despliegue. Productos e inventario: maestro, altas, ubicaciones, traslados, conteos y aprobación simulada. Los saldos iniciales se asignan al punto de venta; ventas descuentan primero allí y luego en otras ubicaciones, devoluciones ingresan al punto de venta. Esta regla es provisional. No hay permisos reales, variantes estructuradas, reservas, compras ni sincronización multiusuario. Pruebas Node: node inventory-test.js y demás *test.js. No se han ejecutado pruebas de navegador. HTML/JS temporal.

v0.8: proveedores ficticios, órdenes multilínea, recepción parcial por ubicación, factura tras recepción completa, cuentas por pagar y abonos en efectivo. Autorización de exceso de cupo simulada. No incluye evaluación, impuestos, facturas parciales, vencimientos calculados ni pagos bancarios. Pruebas Node de lógica; no pruebas visuales. Sin despliegue.

## v0.9
Pedidos multiproducto, importación de cotizaciones CRM, reserva provisional descontada del disponible, acuerdo parcial, autorización simulada contraentrega/crédito, preparación, despacho, entrega y datos de transporte. No genera venta, factura, cobro ni asiento; reserva no separa stock físico y disponible. Cancelación previa a preparación. Pruebas Node: node orders-test.js.

## v0.10
Libro diario derivado, balance de comprobación parcial y documentos fiscales simulados. No incluye saldos iniciales, movimientos generales de caja, impuestos, costo de ventas, cierre de períodos ni DIAN. No es contabilidad oficial.

## v0.11
Comercio local, catálogo B2B con los mismos precios de tienda, carrito y creación de pedidos web pendientes (sin pago ni reserva automática), promociones de 1–50% provisionales, campañas borrador, catálogo sin precios y biblioteca local de imágenes/PDF (1 MB por archivo, sin validación de contenido). Sin publicación ni integraciones reales. No usar datos privados. HTML/JS; no pruebas visuales. 

## v0.12 — POS operativo
Nuevo catálogo visual, filtros por categoría y código, cantidades editables, cobro modal efectivo/transferencia/mixto/crédito, vueltas y consulta de tickets. Se conserva el motor anterior. Los nueve archivos de pruebas Node pasan; comprobación de sintaxis completa. Prueba Chromium bloqueada por política del entorno (ERR_BLOCKED_BY_ADMINISTRATOR), no se declara validación visual. No hay despliegue. HTML/JS local, sin autenticación ni cobros reales. Iconos de producto provisionales. El botón de devoluciones lleva a Finanzas. Pendientes descuentos autorizados, impresión, QR/tarjeta y sincronización.

## v0.13
Pago combinado de nueve medios, referencias simuladas únicas, crédito parcial y asiento de venta balanceado. No integra bancos reales. Devoluciones mixtas, conciliación de pedidos, persistencia robusta y concurrencia siguen pendientes. Pruebas Node, no navegador.

## v0.14 — Caja integral inicial
Caja externa, movimientos clasificados con referencia de soporte, traslados entre cajas abiertas, arqueo por denominaciones, justificación obligatoria de diferencias e informe por sesión. Pruebas Node: cash-pro-test.js y regresión. Sin pruebas visuales. Persistencia localStorage heredada: no garantiza concurrencia ni recuperación ante fallo de almacenamiento. Los movimientos nuevos no se integran aún al libro contable. Soporte es referencia textual, no archivo. No desplegado.

## v0.15
Liquidación de pedidos reservados con motor de pagos, referencia única y vínculo venta-pedido. UI de un medio; motor admite mixtos. Transporte con cobro bloqueado hasta liquidación separada. Reserva sigue usando stock disponible. Sin pruebas de navegador.
