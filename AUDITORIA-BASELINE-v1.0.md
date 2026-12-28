# Auditoría y línea base — ENVAX POS tradicional v1.0 RC1

Fecha: 2026-12-28 (TZ Colombia, UTC-5).
Repositorio de trabajo: `D:\ENVAX-OS\ENVAX_RC050`.
Rama: `codex/pos-v1-stabilization` (creada desde `main` en `c665916`, `v0.51.0-rc.2`).
Commit de partida de la rama: `7515e01` (recuperación del trabajo RC071: 5 motores endurecidos + espejos `src/engine/*`, 12 pruebas, matriz comparativa).
La rama `main` no se modificó y no se desplegó nada.

## 1. Entorno de verificación

| Componente | Versión / resultado |
|---|---|
| SO | Windows, PowerShell |
| Node / npm | v24.18.0 / 11.9.0 |
| Python / Playwright | 3.13.3, Chromium headless (instalado y operativo en este entorno) |
| Stack app | React 19, TypeScript 5.7 strict, Vite 6, PWA (Service Worker + manifest) |

## 2. Línea base reproducible (antes de los cambios de v1.0)

Ejecutada sobre `7515e01`:

| Comando | Resultado |
|---|---|
| `npm ci` | PASS — 22 paquetes instalados desde `package-lock.json` |
| `npx tsc --noEmit` | PASS (exit 0) |
| `npm test` | PASS (exit 0) — paridad de motores OK + 51 suites (incluidas las 12 portadas de RC071) |
| `npm run build` | PASS (exit 0) — `dist/index.html`, `assets/index-*.css` ~12.3 kB, `assets/index-*.js` ~315.5 kB |
| `python tests/e2e-rc2.py --url http://127.0.0.1:4173/ --check-offline --out-dir evidencia/e2e-baseline` | PASS 14/14, recarga offline PASS, 0 errores de consola, 0 diálogos nativos, 0 peticiones fallidas |

Capturas de la línea base en `evidencia/e2e-baseline/` (7 PNG: escritorio, catálogo, tesorería, control, PC 1440, tableta 768, móvil 390).

## 3. Hallazgos de auditoría de código (Iteración A)

Se revisó el código fuente completo de la app React (`src/main.tsx`, `src/order-desk.tsx`, `src/cash-desk.tsx`, `src/control-desk.tsx`, `src/safety-desk.tsx`, `src/catalog-desk.tsx`, `src/storage.ts`) y de los motores canónicos (`public/legacy/*.js`). Las brechas reales encontradas y su tratamiento están en [`DEFECTOS-v1.0.md`](./DEFECTOS-v1.0.md). Las cinco de mayor impacto:

1. **Kits bloqueados en pedidos y sin valoración de costo**: `PosIntegrated.create` rechazaba kits con `Kit en pedido aún no habilitado`; `PosCosts.capture` no valoraba líneas de kit; la proyección de inventario no reservaba componentes de pedidos con kit.
2. **Crédito en pedidos sin autorización del motor**: `OrderDesk` pasaba un booleano plano `approved` a `PosIntegrated.settle`, saltándose `PosAuthorization`.
3. **Inventario inicial sin costo bloqueaba recepciones sin salida en UI**: `PosCosts.receive` exige valoración previa cuando hay stock inicial, pero no existía forma de declarar esa valoración.
4. **Checkout no idempotente**: reintentos o doble clic podían duplicar la venta; no había clave de operación.
5. **Validación de respaldo débil**: `PosSafety.validate` aceptaba `cash`, `registers`, `cart` y colecciones con estructuras inválidas.

## 4. Auditoría de repositorios complementarios (solo referencia, sin mezcla)

Se inspeccionaron los repositorios complementarios del ecosistema ENVAX únicamente para buscar contratos, patrones o código reutilizable con procedencia. **No se copió ni mezcló código de ninguno**; no se creó un segundo motor de reglas.

| Repositorio | Observado | Decisión y procedencia |
|---|---|---|
| `pos-comercial` | Frontend React+TS+Vite+PrimeReact con MSW/Storybook; carpeta `contracts/` con OpenAPI v0.3.0 y ejemplos (aprobaciones, sesión de caja, resultado de pago de cliente, conteo de inventario); `docs/architecture`, `docs/business-rules`; backend solo alcance Frappe/ERPNext sin código | **Solo referencia de contratos** para el futuro backend Laravel/PostgreSQL y la futura API de sincronización. No se adoptó su UI ni su stack de componentes. |
| `core-comercial` | “Holamigo Architecture PoC”: Laravel modular + Inventario Cíclico offline-first con sincronización por conflictos + Orders Lite (PHP 8.3, SQLite, Playwright) | **Referencia de patrón** para resolución de conflictos y sincronización futura. No se incorporó código PHP ni el prototipo. |
| `microapps-pos` | “Microapp de Inventario” React+Vite+TS+Tailwind v4+shadcn+TanStack+Zod+PWA/IndexedDB; contrato `CONTRATO_MICROAPPS_INVENTARIO_ABASTECIMIENTO_v1.md`; perfiles Contador/Verificador/Autorizador/Comprador/Receptor; backend pendiente | **Referencia de contrato funcional y roles** para el futuro módulo de inventario/abastecimiento con backend. No se adoptó IndexedDB ni su UI (la app actual usa un único `localStorage`). |
| `microcrm` (clon local `D:\ENVAX-OS\Minicrm`) | ENVAX CRM React+TS+Vite con backend Laravel y WhatsApp Cloud API | **Solo referencia** de arquitectura Laravel/CRM. No se mezcló con el POS. No se leyó ni se usó `backend/.env` ni credenciales. |

Ninguno de estos repositorios se modificó. La decisión se mantiene: el backend real, la autenticación de servidor y la sincronización multi-dispositivo son trabajo futuro y **no** se simulan como si existieran.

## 5. Alcance y restricciones respetadas

- Motores canónicos en `public/legacy/*.js`; copias en `src/engine/*.js` sincronizadas con `node scripts/sync-engine.cjs`; paridad verificada por `npm test`.
- Se conservó la UI, autenticación demo, lockfile y CI de RC050. No se adoptaron `src/main.tsx`, `src/ui/*`, `customer-master.tsx`, `obligations.js` ni el Service Worker de RC071.
- No se modificó `main`, no se hizo force-push y no se desplegó. El push se limitó a la rama de estabilización.
- Todo el pilotaje es con **datos ficticios**; no hay backend, autenticación de servidor, banco, DIAN, impresora física ni sincronización multidispositivo reales.

## 6. Limitaciones reales vigentes (no superadas en v1.0 RC1)

1. **Sin backend ni autenticación reales**: estado en `localStorage` del navegador; usuarios/roles demo viven en el mismo almacén local y pueden editarse desde las herramientas del navegador. No hay Laravel/PostgreSQL ni permisos de servidor.
2. **Sin concurrencia atómica entre pestañas**: `recovery.js` solo compara el valor esperado al guardar (modo optimista). Varias pestañas comparten el mismo `localStorage`; se probó rechazo de referencia duplicada entre pestañas, pero no existe bloqueo atómico ni sincronización multidispositivo.
3. **Pagos externos simulados**: Nequi, Daviplata, Bancolombia, QR/llave, tarjeta y crédito se registran como medios simulados con referencia y marca de acreditación; una foto nunca acredita pago. No hay conciliación bancaria real.
4. **Sin facturación electrónica DIAN**: solo existen comprobantes internos no fiscales y una cola de *solicitudes* fiscales que se marcan como simuladas; nunca se presentan como factura DIAN.
5. **Impresión no física**: se generan plantillas HTML 80 mm/carta, vista previa y cola con reintentos; no se probó impresión en POS-90/HP térmica real ni papel.
6. **Offline limitado al cliente**: el Service Worker sirve la app desde caché y `localStorage` conserva los datos tras recargar; no hay cola de sincronización con servidor ni respaldo automático remoto. Borrar datos del navegador sin exportar respaldo pierde la información.
7. **Encargos**: el pedido con faltante permite reserva parcial autorizada y encargo con fecha ETA obligatoria, pero la reposición futura del faltante no genera automáticamente un pedido pendiente de compra; se documenta como pendiente.
