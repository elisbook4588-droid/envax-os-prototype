# Estado Actual Verificado — ENVAX OS v0.26.0

Última actualización: `2026-12-25`

## Resumen operativo

| Elemento | Estado verificado |
| --- | --- |
| Versión en `main` | `v0.26.0` (merge `db5789ee7865f309d83a8210f6ad9d57b210b618`, tag `v0.26.0`) |
| Respaldo histórico `v0.15` | Tag `v0.15` y rama remota `backup/v0.15` en `e23f73079a209c30736814830364bc97dfaadd5b` |
| Carpeta local histórica | `D:\envax-os-prototype` intacta en `v0.15` |
| Dependencias y lockfile | `package-lock.json` generado; `npm ci` exit 0 |
| TypeScript (`tsc --noEmit`) | Exit 0 (strict mode, sin errores) |
| Regresión + paridad (`npm test`) | Exit 0 (20 suites + `check-engine.cjs`) |
| Build producción (`npm run build`) | Exit 0 (`dist/index.html` 0.46 kB, CSS 4.09 kB, JS 223.68 kB, `legacy/` 53 archivos, `sw.js`, `manifest.webmanifest`) |
| CI en PR #1 | Run `51832722595` — `build` PASS en 11s, `deploy` omitido correctamente |
| Deploy automático `main` | Run `51832923656` — `build` PASS en 14s, `deploy` PASS en 11s |
| GitHub Pages (`build_type`) | `workflow` (HTTPS forzado) |
| URL pública | https://elisbook4588-droid.github.io/envax-os-prototype/ (`HTTP 200 OK`, `Content-Length: 458`) |
| E2E local (`vite`/`http.server`) | `tests/e2e-verify.py --check-offline` exit 0 (10/10 + offline PASS) |
| E2E producción (GitHub Pages) | `tests/e2e-verify.py --check-offline` exit 0 (10/10 + offline PASS, 0 errores consola/red) |

## Correcciones aplicadas en la estabilización

- `index.html`: título actualizado de `ENVAX OS · 0.18` a `ENVAX OS · v0.26`.
- `package-lock.json`: generado y validado con `npm ci`.
- `.github/workflows/pages.yml`: migrado de `npm install` a `npm ci` con caché `npm`.
- `.gitignore`: ampliado para excluir `*.zip`, `*.log`, `coverage/`, `.vite/`, `__pycache__/`, `*.pyc`, `.DS_Store`, `Thumbs.db`.
- `tests/e2e-verify.py`: suite Playwright multiplataforma (sin rutas Linux hardcodeadas).
- GitHub Pages cambiado de `legacy` a `workflow` para proteger `main` con gates de pruebas.

## Pendientes priorizados (sin bloquear P0)

- **P1**: migrar `src/storage.ts` de `localStorage` síncrono a IndexedDB con versionado y manejo multi-pestaña.
- **P1**: agregar UI segura de importación/restauración de respaldos JSON (el motor `PosSafety.restore` ya valida).
- **P1**: migrar gradualmente módulos heredados de `public/legacy/` (`CRM`, `Compras`, `Proveedores`, `Contabilidad`, `Commerce`) a React unificando estado.
- **P1**: incorporar `actions/checkout@v5` / `actions/setup-node@v5` cuando corresponda (anotación informativa sobre deprecación de runtime Node 20 en actions v4).
- **P2**: añadir iconos PNG en `public/manifest.webmanifest` para instalación PWA completa y sumar job E2E Playwright en GitHub Actions.
- **Externo**: autenticación real, roles en servidor, DIAN, bancos reales y sincronización multidispositivo (requieren backend Laravel/PostgreSQL).
