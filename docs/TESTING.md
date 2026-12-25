# Pruebas Automatizadas y Verificación — ENVAX OS v0.26

## 1. Suite de regresión de motores y paridad (`npm test`)

Ejecuta `node scripts/check-engine.cjs && node scripts/regression.cjs`:

- **Paridad de motores** (`scripts/check-engine.cjs`): valida igualdad byte a byte entre `src/engine/*.js` y `public/legacy/*.js` para los 8 motores canónicos (`core`, `sessions`, `cash-pro`, `payments`, `transaction`, `pos-complete`, `pos-integrated`, `pos-safety`).
- **20 suites Node** en `public/legacy/`:
  - `cash-pro-test.js`, `commerce-test.js`, `crm-test.js`, `finance-test.js`, `inventory-test.js`
  - `jornada-test.js`, `ledger-test.js`, `order-settlement-test.js`, `orders-test.js`, `paid-cancel-test.js`
  - `payments-test.js`, `pos-complete-test.js`, `pos-hardening-test.js`, `pos-integrated-test.js`, `pos-safety-test.js`
  - `sessions-test.js`, `supply-test.js`, `test.js`, `transaction-test.js`

## 2. Verificación estática de tipos

```bash
npx tsc --noEmit
```
Compila `src` y `vite.config.ts` en modo estricto (`strict: true`).

## 3. Suite E2E en navegador real (`tests/e2e-verify.py`)

Usa **Playwright (Python)** de forma multiplataforma (sin rutas hardcodeadas de Chromium). Cubre:

1. Carga inicial, HTTP 200, título `ENVAX OS · v0.26`, cero errores de consola/página.
2. Apertura de caja (`Caja 1`, `Ana`, base `$10.000`).
3. Venta POS en efectivo con cálculo exacto de vueltas (`$4.500`, recibido `$10.000`, cambio `$5.500`).
4. Persistencia real tras `page.reload()`.
5. Carrito suspendido (`Suspender carrito` + `Recuperar`).
6. Pago mixto (`Efectivo` + `Nequi` con referencia y acreditación simulada).
7. Reserva de pedido (`WhatsApp`).
8. Informe X en Tesorería, proyección de inventario (`Disponible` / `Reservado` / `Físico estimado`) y carga del `iframe` de módulos anteriores.
9. Responsive sin desbordamiento horizontal y capturas en PC (`1440×900`), tableta (`768×1024`) y móvil (`390×844`).
10. (`--check-offline`) Verificación de Service Worker activo y recarga sin red.

### Ejecución local

```bash
npm run build
npx vite preview --port 4173 --strictPort --host 127.0.0.1
python tests/e2e-verify.py --url http://127.0.0.1:4173/ --out-dir ./test-results/local --check-offline
```

### Ejecución contra producción (GitHub Pages)

```bash
python tests/e2e-verify.py --url https://elisbook4588-droid.github.io/envax-os-prototype/ --out-dir ./test-results/pages --check-offline
```

## 4. Pruebas pendientes de incorporar (roadmap P1)

- Migrar/complementar con Vitest + Testing Library para pruebas de componentes React aislados.
- Job opcional de Playwright en GitHub Actions para bloquear regresiones visuales en PRs.
- Pruebas reales de importación/restauración de respaldo desde UI (hoy existe solo exportación + validación en motor).
