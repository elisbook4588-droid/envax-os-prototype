# Matriz de funcionalidades — ENVAX POS tradicional v1.0 RC1

Estados: **Planificada** · **Implementada** (código y UI) · **Probada** (prueba automatizada ejecutada y en verde) · **Bloqueada** (depende de un sistema externo inexistente) · **Pendiente** (trabajo futuro identificado).
Columnas de verificación separadas: **Simulación** (motor/UI local), **Integración real** (banco, DIAN, backend, sincronización) y **Prueba física** (impresora, lector, dispositivos).
Evidencia: `npm test` (paridad de motores + 55 archivos de prueba: `test.js` y 54 suites `*-test.js`), E2E RC2 (`tests/e2e-rc2.py`, 14 controles), E2E v1.0 ampliado (`tests/e2e-v1.py`, 15 etapas). Logs y capturas en `evidencia/`.

## 1. POS y ventas

| Funcionalidad | Estado | Simulación | Integración real | Prueba física | Evidencia |
|---|---|---|---|---|---|
| Búsqueda por nombre/código/marca/atributos, atajos F2/F8 | Probada | PASS | N/A | Pendiente (lector de código de barras físico) | E2E RC2; `catalog-desk`, `core` |
| Catálogo CRUD, atributos, presentaciones compartidas, listas de precios, escalas, acuerdos, promociones, variantes/complementos | Probada (motor + E2E de presentación/lista/kit) | PASS | N/A | N/A | Suites `presentation-history-test`, `presentation-test`, `promotion-test`, `tier-pricing-test`, `variant-test`, `list-pricing-test`, `customer-pricing-test`, `quote-integrity-test`; E2E RC2 paso 4 |
| Carrito, cantidades, precio congelado al cotizar, cobro rápido | Probada | PASS | N/A | N/A | E2E RC2 pasos 5–7; `checkout-integrity`, `quote-integrity-test` |
| Carrito suspendido y recuperación sin diálogos nativos | Probada | PASS | N/A | N/A | E2E RC2 paso 6 (modal accesible, Escape) |
| Cobro en efectivo con cambio | Probada | PASS | N/A | N/A | E2E RC2 paso 5; E2E v1 pasos 6, 10 |
| Pagos mixtos (efectivo + transferencia simulada + crédito) | Probada (motor); UI probada con efectivo + Nequi | PASS | Bloqueada (sin banco) | N/A | `payments-test`, `checkout-boundaries-test`; E2E RC2 paso 7 |
| Nequi, Daviplata, Bancolombia, QR/llave, tarjeta débito/crédito | Implementada · Probada en motor (simulada) | PASS | **Bloqueada**: sin pasarela/verificación bancaria real | N/A | `payments-test`, `pos-certification-test` |
| Referencia bancaria única; foto NO acredita pago | Probada | PASS | Bloqueada | N/A | `checkout-integrity-test`; E2E RC2 paso 7; E2E v1 paso 11 (duplicado entre pestañas) |
| Crédito ENVAX solo con cliente y autorización de propietario | Probada (POS y pedidos) | PASS | Bloqueada (identidad local demo) | N/A | `pos-certification-test`, `checkout-integrity-test`; E2E RC2 paso 8; E2E v1 paso 7 (cajero rechazado / propietario aprobado) |
| Reintento/doble clic sin duplicar la venta (clave de idempotencia) | Probada | PASS | N/A | N/A | `idempotency-test`; E2E v1 paso 8 |
| Venta con caja cerrada rechazada sin mutar estado | Probada | PASS | N/A | N/A | `pos-certification-test` |

## 2. Caja, tesorería y arqueo

| Funcionalidad | Estado | Simulación | Integración real | Prueba física | Evidencia |
|---|---|---|---|---|---|
| Apertura con base inmutable y operador identificado | Probada | PASS | N/A | N/A | E2E RC2 paso 2; E2E v1 paso 1; `pos-full-shift-test` |
| Multicaja (Caja 1, Caja 2, Caja externa) con stock compartido y atribución por sesión | Probada | PASS | N/A | N/A | `sessions-test`, `pos-full-shift-test`; E2E v1 paso 10 |
| Relevo con conteo exacto y bloqueo sin conteo | Probada | PASS | N/A | N/A | `sessions-test`, `pos-hardening-test`; E2E v1 paso 10 (Ana → Luis) |
| Gastos/ingresos clasificados con motivo, soporte y referencia única | Probada | PASS | N/A | N/A | `cash-movement-integrity-test`, `cash-reconcile-corruption-test`; E2E RC2 paso 10 |
| Traslado de efectivo entre cajas abiertas con motivo | Probada | PASS | N/A | N/A | `cash-pro-integrity-test`; E2E v1 paso 10 (Caja 2 → Caja 1) |
| Arqueo por denominaciones, diferencia física separada y justificada, Informe X/Z | Probada | PASS | N/A | N/A | `pos-full-day-test`, `cash-reconcile-close-test`; E2E v1 paso 10 (cierre Z, faltante 100 justificado) |
| Conciliación contable por sesión (ventas, devoluciones, cancelaciones, movimientos, traslados) | Probada | PASS | N/A | N/A | `cash-reconcile-*`; E2E RC2 paso 10 (“Conciliada”); E2E v1 pasos 5, 10 |
| Límites de enteros seguros/overflow en importes y conteos | Probada | PASS | N/A | N/A | `cash-arithmetic-test`, `cash-pro-integrity-test`, `pos-cash-overflow-test` |

## 3. Pedidos y encargos

| Funcionalidad | Estado | Simulación | Integración real | Prueba física | Evidencia |
|---|---|---|---|---|---|
| Reserva multicanal (Mostrador, WhatsApp, Web) | Probada | PASS | N/A | N/A | `orders-test`, `pos-integrated-test`; E2E v1 pasos 3, 6, 7 |
| Faltante con decisión parcial autorizada (pedido 20/8; E2E 25/20) | Probada | PASS | N/A | N/A | `orders-test`, `order-settlement-test`; E2E RC2 paso 9; E2E v1 paso 3 |
| Sin faltante autorizado: rechazo completo sin descontar inventario | Probada | PASS | N/A | N/A | E2E v1 paso 3 (estado intacto) |
| Kits en pedidos: reserva por componentes, competencia con stock individual, snapshot histórico | Probada | PASS | N/A | N/A | `kit-order-test` (nuevo); E2E v1 paso 3 |
| Valoración de costo de kits en pedidos y devolución/cancelación con costo | Probada | PASS | N/A | N/A | `kit-order-test`; E2E v1 pasos 4–5 |
| Liquidación con medios mixtos / crédito autorizado por propietario | Probada | PASS | Bloqueada (medios externos) | N/A | E2E v1 pasos 7, 7b; `pos-certification-test` |
| Preparación → Despachado → Entregado | Probada | PASS | N/A | N/A | E2E RC2 paso 9; E2E v1 paso 4 |
| Cancelación antes de pago (libera stock) | Probada | PASS | N/A | N/A | `pos-integrated-test`, `orders-test` |
| Cancelación después de pago antes de despacho (reembolso, referencias únicas, restaura stock/costo, auditoría) | Probada | PASS | N/A | N/A | `paid-cancel-test`; E2E v1 paso 6 |
| Devolución parcial después de despacho/entrega (efectivo o medio con referencia) | Probada | PASS | Bloqueada (medio externo) | N/A | `order-settlement-test`; E2E v1 paso 5 |
| Encargo con fecha ETA obligatoria; domicilio separado (cargo, costo real, anticipo, responsable) | Probada | PASS | N/A | N/A | E2E v1 paso 7b; E2E RC2 paso 9 (metadatos domicilio) |
| Reposición automática de faltante/encargo | Pendiente | — | Pendiente | — | D-14 |

## 4. Inventario, compras y costos

| Funcionalidad | Estado | Simulación | Integración real | Prueba física | Evidencia |
|---|---|---|---|---|---|
| Stock compartido entre productos, presentaciones y kits; sin sobreventa | Probada | PASS | N/A | N/A | `inventory-test`, `presentation-test`, `kit-test` |
| Movimientos, transferencias, conteos con aprobación y conteos obsoletos | Probada (motor/legado) | PASS | N/A | N/A | `inventory-test` |
| Proyección disponible / reservado / pagado pendiente / físico estimado (incluye kits) | Probada | PASS | N/A | N/A | `presentation-history-test`, `kit-order-test`; E2E v1 pasos 3 y 5 |
| Recepción duplicada rechazada | Probada | PASS | N/A | N/A | `costs-test`, `cost-initial-test` |
| Costo desconocido no se inventa (queda pendiente) | Probada | PASS | N/A | N/A | `kit-test`, `kit-order-test`, `costs-test` |
| Valoración inicial explícita de inventario sin costo | Probada | PASS | N/A | N/A | `cost-initial-test`; E2E v1 paso 2 |
| Costo promedio ponderado por recepción y por componente de kit | Probada | PASS | N/A | N/A | `costs-test`, `kit-order-test`; E2E v1 pasos 4–5 |
| Compras/proveedores (módulo heredado y abastecimiento) | Implementada · Probada en motor heredado | PASS | Pendiente de backend | N/A | `supply-test`, `inventory-test`; contrato de referencia `microapps-pos` no integrado |

## 5. Cartera, documentos y fiscal

| Funcionalidad | Estado | Simulación | Integración real | Prueba física | Evidencia |
|---|---|---|---|---|---|
| Cuentas por cobrar (crédito), abonos con medio/referencia, devoluciones que compensan saldo | Probada | PASS | Bloqueada (medios externos) | N/A | `payments-test`, `pos-complete-test`, `finance-test` |
| Cuentas por pagar / proveedores / asientos contables (módulos heredados) | Implementada · Probada en motor | PASS | Pendiente | N/A | `ledger-test`, `finance-test`, `supply-test` |
| Comprobante y remisión internos idempotentes; notas internas | Probada | PASS | N/A | N/A | `documents-test`; E2E RC2 paso 11 (generar comprobante) |
| Plantillas de impresión 80 mm/carta, vista previa, cola con fallo y reintento | Probada (navegador, HTML) | PASS | N/A | **Pendiente**: POS-90/HP térmica física | E2E RC2 paso 11 (fallo → reintento → enviado simulado) |
| Solicitud fiscal simulada en cola; nunca se presenta como factura DIAN | Probada como simulación | PASS | **Bloqueada**: sin DIAN/proveedor tecnológico | N/A | `fiscal-print-test`, `documents-test`; E2E RC2 paso 11 |
| Facturación electrónica DIAN real | Bloqueada | — | Bloqueada | — | D-11 |

## 6. Respaldo, offline, seguridad y auditoría

| Funcionalidad | Estado | Simulación | Integración real | Prueba física | Evidencia |
|---|---|---|---|---|---|
| Exportar respaldo JSON | Probada | PASS | N/A | N/A | E2E v1 paso 9 (descarga real) |
| Validar respaldo; corrupción rechazada sin borrar datos | Probada | PASS | N/A | N/A | `idempotency-test`; E2E RC2 paso 12; E2E v1 paso 9 |
| Vista previa con confirmación y restauración; snapshot anterior recuperable | Probada | PASS | N/A | N/A | E2E v1 paso 9 (ida y vuelta completa) |
| Recarga conserva estado (localStorage) | Probada | PASS | N/A | N/A | E2E RC2 paso 12; E2E v1 paso 12 |
| Service Worker + recarga offline | Probada (cliente) | PASS | **Bloqueada**: sin cola de sincronización con servidor | N/A | E2E RC2 paso 14; E2E v1 paso 13 (offline PASS) |
| Dos pestañas comparten estado local; referencia duplicada entre pestañas rechazada | Probada (parcial) | PASS | **Abierto**: sin bloqueo atómico ni sincronización multidispositivo | N/A | E2E v1 paso 11; D-09 |
| Autorizaciones demo de un solo uso (crédito, devolución, gasto, traslado, cierre, precio) | Probada (local) | PASS | **Bloqueada**: identidad/permisos de servidor | N/A | `authorization-test`, `pos-certification-test`; E2E v1 paso 7 |
| Auditoría local de eventos (consulta, filtro, últimas 40) | Probada | PASS | N/A | N/A | E2E RC2 paso 11 (“Íntegra” + tipos); `pos-safety-test` |
| Registro de eventos de domicilio/encargo de pedido | Implementada · Probada por E2E | PASS | N/A | N/A | E2E v1 paso 7b (sin pedido creado); evento en código `pos.order.details` |
| Dependencias y cadena de herramientas (`npm audit`) | Probada | PASS — 0 vulnerabilidades con Vite 6.4.6 | N/A | N/A | `evidencia/logs/npm-audit.log`, `npm-ci.log`, `build.log` (D-17) |

## 7. Experiencia, accesibilidad y dispositivos

| Funcionalidad | Estado | Simulación | Integración real | Prueba física | Evidencia |
|---|---|---|---|---|---|
| Responsive PC 1440 / tableta 768 / móvil 390 sin desbordamiento horizontal | Probada | PASS | N/A | Pendiente (dispositivos reales) | E2E RC2 paso 13; E2E v1 paso 12 |
| Modales accesibles con foco, Escape y botones explícitos; cero diálogos nativos | Probada | PASS | N/A | N/A | E2E RC2 pasos 5–6 (0 diálogos nativos); E2E v1 (0 diálogos) |
| Sin errores de consola ni peticiones HTTP fallidas | Probada | PASS | N/A | N/A | Ambas suites E2E |
| Lector de pantalla / navegación por teclado completa | Implementada · Parcialmente probada | PASS (aria, skip link, Escape, F2/F8) | N/A | **Pendiente**: auditoría con lector de pantalla real | `src/components/ui.tsx`, E2E Escape |
| Instalación PWA / uso en dispositivo físico | Implementada · Probada en Chromium headless | PASS | N/A | **Pendiente**: tableta/móvil físico | E2E Service Worker |
