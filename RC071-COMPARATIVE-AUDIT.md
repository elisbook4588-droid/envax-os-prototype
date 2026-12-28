# RC050 ↔ RC071 — auditoría comparativa

Fecha: 2026-12-26. Base congelada: `c665916` (`v0.51.0-rc.2`). Trabajo: `integration/rc071-audit`. Referencia RC071: `D:\ENVAX-OS\ENVAX_POS_RC071_ANTIGRAVITY_ENTREGA.zip` (package `0.60.0-rc.1`, no lockfile/dist/node_modules). El ZIP se mantuvo sin modificar.

## Resultado de comparación

Comparación por SHA-256 de archivos (excluye `.git`, `node_modules` y `dist`): en la foto **antes de integrar cambios**, RC071 tenía 282 archivos frente a 210 en RC050: 169 iguales, 29 distintos, 84 sólo RC071 y 12 sólo RC050. Se conserva un inventario por ruta y decisión en [`RC071-FILE-MATRIX.csv`](./RC071-FILE-MATRIX.csv). Tras portar el bloque de seguridad descrito abajo, la foto de trabajo contiene 190 iguales, 20 distintos, 72 sólo RC071 y 12 sólo RC050; las diferencias restantes siguen clasificadas, no se reemplazaron en bloque.

## Matriz funcional

| Área | RC050 | RC071 | Riesgo/decisión |
|---|---|---|---|
| Caja y aritmética monetaria | Motores integrados; faltaban algunas verificaciones de overflow y de conteo | Añade límites enteros seguros en conteo, cierres, movimientos, transferencias y pagos | **Incorporado** en cinco motores canónicos. Reduce riesgo de saldos inválidos; la operación sigue siendo simulada/local. |
| Integridad de conciliación | Reconstruía importes, pero permitía algunos importes históricos negativos/direcciones inválidas y no marcaba diferencia física como incidencia | Valida pagos, recaudos, devoluciones, cancelaciones, movimientos y transferencias; detecta cierre sin conteo y diferencia física | **Incorporado**; se agregaron casos de datos corruptos y cierre con diferencias. No corrige automáticamente registros. |
| Checkout y crédito | Checkout integrado con `PosAuthorization` local, pagos mixtos, precio congelado y límites de stock | Tiene protecciones de borde y suite de certificación, pero en su `main.tsx` simplifica la autorización a un booleano local (`DEMO_ONLY`) | **Tests de borde incorporados**; se conserva la UI/motor de autorización RC050. No reemplazar `main.tsx` por el de RC071. |
| Maestros de clientes / UI | Cliente y catálogo están en la app React actual | Agrega `customer-master.tsx`, `EntitySelector` y una galería de componentes | **Diferir**: hay solapamiento de UX/modelo; revisar como propuesta, no copiar componentes de forma ciega. |
| Obligaciones a proveedores | No hay módulo dedicado en RC050 | RC071 agrega `obligations.js` y suites de obligaciones de proveedor | **Investigar/diferir**: nuevo dominio, fuente de verdad, pagos y asientos no acordados. |
| UI principal / layout | POS, catálogo, caja, control y seguridad integrados en `main.tsx` y desks | Propone `src/ui/*` y cambia la estructura del shell; varias rutas/flows no coinciden | **Conservar RC050**; revisar piezas aisladas después de E2E. No sustituir pantallas completas. |
| Instalación/CI | Lockfile presente; workflow Pages ejecutó build/test con éxito en el commit base | Falta `package-lock.json`; su release gate marca instalación/build bloqueados | **Conservar RC050** `package.json`, lockfile y Pages workflow. Adaptar gates de evidencia más adelante. |
| Evidencia y release gate | Test de motores; aceptación manual todavía abierta | Añade `validate-evidence`, checks estáticos, UI guard y release gate 2/12 | **Útil como referencia**, pero evidencia JSON no reemplaza E2E/operación real. No portar aún como gate obligatorio. |
| PWA/offline | Service worker y manifest de RC050 | RC071 cambia manifest/service worker, sin prueba offline certificada | **Diferir** hasta browser E2E en la versión consolidada. No asumir sincronización multi-dispositivo. |
| Documentación/logs | RC050 perdió historial técnico en el último commit | RC071 contiene iteraciones/logs (incluidos pass de motor y 2/12 gates) | **Conservar como evidencia histórica**, no como documentación vigente ni prueba de producción. |

## Archivos de motor incorporados desde RC071

Se conservaron las mejoras en `public/legacy/{core,cash-pro,payments,pos-complete,cash-reconcile}.js` y se regeneraron sus copias derivadas en `src/engine/` mediante `node scripts/sync-engine.cjs`.

Se añadieron 12 suites de regresión: `cash-arithmetic-test.js`, `cash-movement-integrity-test.js`, `cash-pro-integrity-test.js`, `cash-reconcile-close-test.js`, `cash-reconcile-corruption-test.js`, `checkout-boundaries-test.js`, `checkout-integrity-test.js`, `core-safe-money-test.js`, `pos-cash-overflow-test.js`, `pos-certification-test.js`, `pos-full-day-test.js`, `pos-full-shift-test.js`.

### Hallazgo TDD

Al añadir primero las pruebas, RC050 falló en `cash-arithmetic-test.js:10`: faltaba la excepción de overflow al contar denominaciones. Luego de portar el bloque de motores, paridad y las suites existentes/nuevas pasan. La prueba de cierre ahora distingue la diferencia de caja física y exige un conteo válido para evaluar una sesión cerrada.

## Cambios de consolidación adicionales

- `AGENTS.md` se reemplazó: el anterior era un handoff RC1 que pedía extraer otro ZIP y generar un lockfile ausente, aunque este checkout ya tiene lockfile.
- No se portaron `src/main.tsx`, `src/ui/*`, el maestro de clientes ni obligaciones; son cambios de arquitectura/alcance, no parches de bajo riesgo.
- No se modificó `main`, no se hizo push ni deploy, y no se tocó el ZIP RC071.

## Verificación tras integrar

- `npm ci`: PASS (22 paquetes instalados desde el lockfile).
- `npm test`: PASS (paridad de motores + 51 suites; incluye 12 suites agregadas).
- `npx tsc --noEmit`: PASS.
- `npm run build`: PASS; Vite transformó 2,279 módulos y generó `dist`. Advertencias no bloqueantes de `use client` en `lucide-react` ignoradas por el bundler.
- Playwright E2E: **pendiente**. El intento previo quedó bloqueado al iniciar su driver Node por `EPERM` bajo `C:\Users\acace`; smoke visual de Pages no es aceptación E2E.
- `release:check` de RC071: no se adoptó; el log del ZIP reporta 2/12 requisitos y falta su lockfile.

## Próximos pasos

1. Ejecutar E2E en un runtime donde Playwright pueda iniciar y cubrir caja, checkout, crédito, devoluciones, pedidos, kits, restauración, responsive y offline.
2. Separar el arreglo de kits en pedidos y la futura fuente de verdad de obligaciones como cambios de producto, con pruebas/spec antes de implementarlos.
3. Mantener RC071 read-only y decidir cada elemento `defer`/`review` en la matriz; no reemplazar archivos de UI ni configuración por similitud de nombres.
