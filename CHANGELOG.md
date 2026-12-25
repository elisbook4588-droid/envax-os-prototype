# CHANGELOG

## [0.26.0] — Estabilización, CI/CD y publicación automática (2026-12-25)

### Agregado
- `package-lock.json` generado y verificado con `npm ci`.
- Suite E2E multiplataforma con Playwright (`tests/e2e-verify.py`) cubriendo apertura de caja, POS efectivo/vueltas, persistencia tras recarga, carrito suspendido, pago mixto, pedido reservado, informe X, proyección de inventario, iframe heredado, responsive (1440/768/390) y recarga offline con Service Worker.
- Documentación permanente completa: `ARCHITECTURE.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `docs/DEPLOYMENT.md`, `docs/TESTING.md`, `docs/FEATURE-MATRIX.md`, `docs/ADR.md`, `docs/ROLLBACK.md` y `docs/CHATGPT-WORKFLOW.md`.
- Rama remota de respaldo `backup/v0.15` preservando el commit `e23f730`.

### Corregido
- `index.html`: título actualizado de `ENVAX OS · 0.18` a `ENVAX OS · v0.26`.
- `.github/workflows/pages.yml`: migrado de `npm install --no-audit --no-fund` a `npm ci` con `cache: npm`.
- `.gitignore`: agregados `*.zip`, `*.log`, `coverage/`, `.vite/`, `.DS_Store`, `Thumbs.db`, `__pycache__/`, `*.pyc`.
- GitHub Pages migrado de `build_type: legacy` a `build_type: workflow` (despliegue automático condicionado a pruebas y build en verde).

### Conservado de v0.18–v0.26 (paquete maestro)
- **v0.26**: tokens CSS de marca, foco visible, controles 44 px, skip-link, tabla desplazable, caché PWA `envax-v026`.
- **v0.25**: `public/legacy/` como fuente canónica + `scripts/check-engine.cjs` y `src/storage.ts`.
- **v0.24**: cancelación controlada de pedidos liquidados antes de despacho con reversión de cartera y reembolso mixto.
- **v0.23**: proyección de físico estimado separando pagados pendientes de despacho, rechazo de cantidades fraccionarias en carrito y bloqueo de devoluciones ordinarias de pedidos sin despacho.
- **v0.22**: búsqueda por identificador interno, `manifest.webmanifest`, `public/sw.js` y `jornada-test.js`.
- **v0.21**: proyección de inventario y exportación de respaldo JSON (`pos-safety.js`, `src/safety-desk.tsx`).
- **v0.20**: pedidos POS con reserva, faltantes consentidos, liquidación mixta, suspensión de carrito y comprobante imprimible no fiscal (`pos-integrated.js`, `src/order-desk.tsx`).
- **v0.19**: tesorería, movimientos, traslados, arqueo por denominaciones, informes X/Z, abonos y devoluciones (`pos-complete.js`, `src/cash-desk.tsx`).
- **v0.18**: POS React con 9 medios de pago, `Transaction.checkout`, multicaja y relevos.
- **v0.16–v0.17**: base React/TypeScript/Vite conservando módulos heredados v0.15 en `public/legacy/`.

## [0.15] — Prototipo local HTML/JS (`e23f730`, tag `v0.15`)
- Prototipo evolutivo v0.7–v0.15 en HTML/CSS/JS vanilla: catálogo, inventario por ubicaciones, proveedores/compras, CRM, pedidos, libro diario parcial, comercio local, POS operativo, 9 medios de pago, caja integral inicial y liquidación de pedidos reservados.
