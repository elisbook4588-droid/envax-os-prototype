# Aceptación v1.0 RC1 — resultado por puerta y escenario

Fecha de ejecución: 2026-12-28 (TZ Colombia). Versión: `1.0.0-rc.1` (rama `codex/pos-v1-stabilization`).
Evidencia reproducible en `evidencia/logs/` y `evidencia/e2e-*/`; estado detallado en [`MATRIZ-FUNCIONALIDADES-v1.0.md`](./MATRIZ-FUNCIONALIDADES-v1.0.md), defectos en [`DEFECTOS-v1.0.md`](./DEFECTOS-v1.0.md) y limitaciones en [`AUDITORIA-BASELINE-v1.0.md`](./AUDITORIA-BASELINE-v1.0.md).

Leyenda: **PASS** = verificado con prueba automatizada ejecutada (motor o navegador) · **PASS (simulado)** = verificado localmente pero la contraparte externa es simulada (no es integración real) · **PARCIAL** = parte verificada, parte no cubierta · **BLOQUEADA** = depende de un sistema externo inexistente · **PENDIENTE** = no verificado en esta entrega.

## 1. Comandos ejecutados en la verificación final

| Comando | Resultado | Log |
|---|---|---|
| `npm ci` | exit 0 (22 paquetes) | `evidencia/logs/npm-ci.log` |
| `npm audit` | exit 0 — `found 0 vulnerabilities` (Vite 6.4.6) | `evidencia/logs/npm-audit.log` |
| `npx tsc --noEmit` | exit 0, sin salida | `evidencia/logs/tsc.log` |
| `npm test` | exit 0 — `Engine parity OK` + 55 archivos de prueba (`test.js` y 54 suites `*-test.js`) | `evidencia/logs/npm-test.log` |
| `npm run build` | exit 0 — `dist/index.html`, CSS 12.31 kB, JS 324.01 kB | `evidencia/logs/build.log` |
| `python tests/e2e-rc2.py --url http://127.0.0.1:4173/ --check-offline` | exit 0 — `PASS E2E RC2: All 14 checks passed` | `evidencia/logs/e2e-rc2.log` |
| `python tests/e2e-v1.py --url http://127.0.0.1:4173/ --check-offline` | exit 0 — `PASS E2E v1.0: All 15 checks passed` | `evidencia/logs/e2e-v1.log` |

Ambas suites E2E terminaron con 0 errores de consola, 0 errores de página, 0 diálogos nativos (`alert/confirm/prompt`) y 0 peticiones HTTP fallidas.

## 2. Puertas de aceptación (`ACCEPTANCE-RC.md`)

| # | Puerta | Resultado | Evidencia principal | Limitación / separación |
|---|---|---|---|---|
| 1 | Abrir caja, base inmutable, relevo contado, cierre por denominaciones, diferencia justificada, informe X/Z | **PASS (local)** | E2E RC2 #2; E2E v1 #1, #10 (apertura, relevo Ana→Luis con conteo 46.500, cierre Z con faltante 100 justificado); `pos-full-shift-test`, `sessions-test`, `cash-reconcile-close-test`, `cash-reconcile-test`, `pos-hardening-test` | Informe X se muestra con la caja abierta (`CashPro.report` → `type:'X'`) y Z tras el cierre (asertado en E2E v1 #10). Local; sin firma de segundo autorizador ni servidor (D-15) |
| 2 | Búsqueda por código/marca/atributos; variantes y presentaciones comparten inventario; precio por volumen; acuerdo > lista > general; promoción; carrito suspendido y recuperación | **PASS (motor + E2E parcial)** | Motor: `catalog-test`, `core-safe-money-test`, `presentation-test`, `presentation-history-test`, `variant-test`, `list-pricing-test`, `tier-pricing-test`, `customer-pricing-test`, `promotion-test`, `quote-integrity-test`. E2E RC2 #4 (presentación compartida, lista, kit) y #6 (suspender/recuperar “Mesa 4” en modal, sin diálogo nativo) | Precios por volumen/promociones y búsqueda por atributos verificados en motor; E2E cubre presentación, lista y suspensión |
| 3 | Cliente empresa/persona, datos fiscales, crédito autorizado por propietario, abonos y devolución parcial | **PASS (local; abonos en motor)** | E2E RC2 #3 (cliente empresa con NIT), #8 (cajero rechazado / propietario aprueba); E2E v1 #5 (devolución parcial), #7 (crédito en pedido); Motor: `customer-master-test`, `payments-test`, `pos-complete-test`, `finance-test`, `authorization-test` | Datos fiscales solo informativos (sin DIAN). Abonos de cartera verificados en motor, no en E2E |
| 4 | Efectivo con cambio, tarjeta, QR, llave, Nequi, Daviplata, Bancolombia, mixto; referencia duplicada rechazada; foto no acredita; falla de cobro no pierde carrito | **PASS (simulado)** | E2E RC2 #5 (efectivo 10.000 → cambio 5.500), #7 (mixto efectivo+Nequi; referencia duplicada rechazada conservando el carrito); E2E v1 #11 (referencia duplicada entre pestañas); Motor: `payments-test`, `checkout-integrity-test`, `checkout-boundaries-test`, `transaction-test`, `pos-cash-overflow-test` | Tarjeta/QR/llave/Daviplata/Bancolombia y acreditación son **simulados**; sin banco real (D-10) |
| 5 | Pedido 20 con 8 disponibles: parcial autorizado, reserva, cobro, preparación, despacho, entrega; cancelación antes/después de pago; no doble descuento; encargo con plazo; domicilio separado | **PASS (local)** | Motor: `orders-test`, `order-settlement-test`, `pos-integrated-test`, `paid-cancel-test` (escenario 20/8). E2E RC2 #9 (25/19 parcial, domicilio cargo 5.000/costo 7.000); E2E v1 #3 (kit 25→20 parcial; sin autorización rechaza sin descontar), #4 (liquidación 360.000, Preparando→Entregado), #6 (cancelación pagada con reembolso 12.000), #7b (encargo exige ETA; anticipo ≤ costo real) | Reposición automática del faltante: pendiente (D-14) |
| 6 | Kit y componente individual compiten por stock; snapshot histórico; costo y devolución; recepción duplicada rechazada; costo desconocido no se inventa | **PASS (local)** | E2E v1 #2 (valoración inicial 80.000/60.000, kit 18.000), #3 (reserva kit 20, componentes y kit agotados), #4 (costo histórico 140.000), #5 (devolución 2 kits: reembolso 36.000, costo restaurado 14.000, stock 4/2/2), #12b (recepción valorada +10 y duplicado rechazado); Motor: `kit-test`, `kit-order-test`, `cost-initial-test`, `costs-test`, `presentation-history-test` | Todo local |
| 7 | Gastos con soporte, proveedor no es gasto duplicado, traslado entre cajas, conciliación por sesión y diferencia física separada | **PASS (local)** | E2E RC2 #10 (gasto 5.000 con soporte “Recibo #901” → “Conciliada”); E2E v1 #5 (conciliación tras devolución), #10 (traslado Caja 2→Caja 1 10.000; cierre Z con diferencia física −100 separada de la conciliación contable); Motor: `cash-movement-integrity-test`, `cash-pro-integrity-test`, `cash-pro-test`, `cash-reconcile-corruption-test`, `cash-arithmetic-test` | Gasto duplicado de proveedor verificado en motor; E2E cubre referencia única de movimiento |
| 8 | Comprobante y remisión internos idempotentes; formato 80 mm/carta; cola y reintentos; solicitud fiscal no equivale a factura DIAN; rechazo y contingencia no falsifican aceptación | **PASS (simulado) / BLOQUEADA (DIAN)** | E2E RC2 #11 (comprobante, vista previa, encolar, simular fallo `failed`, marcar enviado `submitted`); E2E v1 #4 (ticket “no válido como factura fiscal DIAN”); Motor: `documents-test`, `checkout-document-test`, `fiscal-print-test` | Impresión solo HTML/vista previa; cola y solicitud fiscal **simuladas**. DIAN real **BLOQUEADA** (D-11); impresora física **PENDIENTE** (D-12) |
| 9 | Restaurar respaldo con confirmación; corrupción no borra datos; conflicto de pestañas; recarga; offline tras instalación; sin duplicar ventas al reintentar | **PASS (local) / PARCIAL (pestañas)** | E2E v1 #8 (doble clic en “Confirmar venta” → una sola venta #5), #9 (exportar, corrupción `cash.base=-1` rechazada, vista previa y restauración completa), #11 (dos pestañas: referencia duplicada rechazada y estado compartido), #12 (recarga conserva 7 ventas), #13 (offline PASS); E2E RC2 #12, #14; Motor: `idempotency-test`, `pos-safety-test`, `recovery-test`, `pos-certification-test` | **Conflicto de pestañas**: no hay bloqueo atómico; el error optimista “Los datos cambiaron en otra sesión” no se pudo reproducir por UI. Se verificó rechazo de referencia duplicada entre pestañas. Sin sincronización multidispositivo (D-09, D-13) |
| 10 | PC/tableta/móvil sin desbordes; modales con foco y Escape; teclado; lector de pantalla básico; sin errores de consola | **PASS (navegador headless) / PENDIENTE (lector de pantalla y dispositivos físicos)** | E2E RC2 #5 (Escape conserva carrito), #13 (1440/768/390 sin desborde horizontal, capturas), #14; E2E v1 #12; sin errores de consola en ambas suites | Verificado en Chromium headless; atributos ARIA y skip link presentes, pero **no** se probó con lector de pantalla real ni dispositivos físicos |
| 11 | Verificar cada escenario con PASS/FAIL, evidencia y limitación; separar pruebas locales de producción | **PASS** | Este documento, `MATRIZ-FUNCIONALIDADES-v1.0.md`, `DEFECTOS-v1.0.md`, `evidencia/` | Las integraciones reales se declaran explícitamente como bloqueadas |

## 3. Veinte escenarios de usuario

| # | Escenario | Resultado | Evidencia |
|---|---|---|---|
| 1 | Abrir y cerrar caja | **PASS (simulado local)** | E2E RC2 #2; E2E v1 #1, #10; `pos-full-day-test`, `pos-full-shift-test` |
| 2 | Venta en efectivo con cambio | **PASS** | E2E RC2 #5; E2E v1 #6, #10 (recibido 7.000, cambio 500) |
| 3 | Traslado de efectivo entre cajas | **PASS** | E2E v1 #10; `cash-pro-integrity-test` |
| 4 | Pago mixto | **PASS (simulado)** | E2E RC2 #7 (efectivo + Nequi); `payments-test`, `checkout-boundaries-test` |
| 5 | Crédito autorizado / rechazado | **PASS (roles demo locales)** | E2E RC2 #8 (POS); E2E v1 #7 (pedido: cajero rechazado, propietario aprueba); `authorization-test`, `pos-certification-test` |
| 6 | Carrito suspendido y recuperado | **PASS** | E2E RC2 #6 |
| 7 | Pedido con faltante (20 pedidos / 8 disponibles) | **PASS** | `orders-test`, `order-settlement-test` (20/8); E2E RC2 #9 (25/19); E2E v1 #3 (kit 25/20) |
| 8 | Compra / recepción de mercancía | **PASS (local)** | E2E v1 #12b (recepción valorada + duplicado rechazado); `costs-test`, `cost-initial-test`, `inventory-test` |
| 9 | Movimiento de inventario | **PASS (motor + proyección E2E)** | E2E v1 #3, #5, #12 (disponible/reservado/pagado pendiente/físico); `inventory-test`, `presentation-history-test` |
| 10 | Devolución parcial | **PASS** | E2E v1 #5; `order-settlement-test`, `pos-complete-test` |
| 11 | Cancelación / reverso | **PASS** | E2E v1 #6 (pedido pagado cancelado con reembolso); `paid-cancel-test`, `orders-test` |
| 12 | Pago o referencia duplicada | **PASS** | E2E RC2 #7; E2E v1 #11 (entre pestañas); `checkout-integrity-test` |
| 13 | Recarga de la aplicación | **PASS** | E2E RC2 #12; E2E v1 #12 |
| 14 | Offline / reconexión | **PASS offline cliente / BLOQUEADA reconexión con servidor** | E2E RC2 #14; E2E v1 #13 (Service Worker + recarga sin red). No existe servidor ni cola de sincronización (D-13) |
| 15 | Restaurar respaldo | **PASS** | E2E v1 #9 (exportar → corromper → rechazar → previsualizar → restaurar); `pos-safety-test`, `recovery-test` |
| 16 | Operaciones entre cajas | **PASS** | E2E v1 #10 (Caja 2: venta, traslado a Caja 1, relevo, cierre Z; Caja 1 sigue abierta) |
| 17 | Impresión de comprobante | **PASS (HTML/vista previa/cola simulada) / PENDIENTE (física)** | E2E RC2 #11; E2E v1 #4; `documents-test`, `fiscal-print-test`; sin prueba en POS-90/HP térmica (D-12) |
| 18 | Permisos / autorizaciones | **PASS (locales demo) / BLOQUEADA (servidor)** | E2E RC2 #8; E2E v1 #7; `authorization-test`; `localStorage` editable por el navegador (D-08) |
| 19 | Responsive PC / tableta / móvil | **PASS (headless) / PENDIENTE (dispositivos físicos)** | E2E RC2 #13 (1440/768/390, capturas en `evidencia/e2e-rc2-final/`); E2E v1 #12 |
| 20 | Fallas y reintentos sin duplicar operaciones | **PASS (local) / BLOQUEADA (reintento con servidor)** | E2E v1 #8 (doble clic), #11 (referencia duplicada), RC2 #11 (fallo y reintento de impresión); `idempotency-test`, `paid-cancel-test`. Sin reintento idempotente contra backend porque no existe |

## 4. Resumen

- **PASS local/simulado**: 11 de 11 puertas cubiertas en su parte local; 20 de 20 escenarios con verificación local o de motor.
- **BLOQUEADO por sistemas externos**: backend/autenticación de servidor (D-08), bloqueo atómico y sincronización multidispositivo (D-09), bancos (D-10), DIAN (D-11).
- **PENDIENTE de prueba física**: impresora térmica POS-90/HP (D-12), lector de código de barras, tableta/móvil físico, lector de pantalla real.
- **Recomendación**: candidato apto para **piloto controlado local con datos ficticios**; **no** es apto para producción con dinero, datos personales o obligaciones fiscales reales mientras sigan abiertos D-08 a D-13.
