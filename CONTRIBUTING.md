# CONTRIBUTING — Guía de Contribución y Flujo de Trabajo

## Reglas obligatorias

1. **No eliminar funcionalidades existentes** sin reemplazo equivalente verificado.
2. **No reconstruir desde cero** ni cambiar el stack (React + TypeScript + Vite) sin justificación técnica y aprobación.
3. **No usar `force push`** sobre `main` ni reescribir historial publicado.
4. **No subir secretos**, `.env`, archivos `.zip` ni datos comerciales reales.
5. **No desactivar validaciones** (`strict: true`, `tsc --noEmit`, tests de regresión, paridad de motores) para lograr build verde.
6. **Conventional Commits** (`feat:`, `fix:`, `docs:`, `ci:`, `test:`, `chore:`). Sin líneas de atribución automática.

## Configuración local

Requisitos: Node.js LTS (22+ recomendado; probado con v24.18.0 y CI con Node 22), npm 10+, Git y Python 3 + Playwright (opcional para E2E).

```bash
git clone https://github.com/elisbook4588-droid/envax-os-prototype.git
cd envax-os-prototype
npm ci
```

## Ciclo diario de desarrollo

1. Partir siempre de `main` actualizado:
   ```bash
   git checkout main && git pull origin main
   git checkout -b feat/mi-cambio
   ```
2. Recordar: si tocás lógica de negocio compartida, editá `public/legacy/*.js` y corré `node scripts/sync-engine.cjs` (no edites `src/engine/*.js` a mano).
3. Antes de abrir PR o integrar a `main`, ejecutar:
   ```bash
   npx tsc --noEmit
   npm test
   npm run build
   ```
4. Si modificás flujos críticos de UI (POS, Caja, Pedidos, Inventario, SW/PWA), corré la suite E2E:
   ```bash
   npx vite preview --port 4173 --strictPort &
   python tests/e2e-verify.py --url http://127.0.0.1:4173/ --check-offline
   ```
5. Subir la rama y abrir Pull Request hacia `main`. El workflow `.github/workflows/pages.yml` valida `npm ci`, `tsc`, `npm test` y `npm run build` en cada PR.
6. Integrar a `main` solo con checks en verde. GitHub Actions desplegará automáticamente en GitHub Pages.

## Documentación asociada

- [Flujo para entregas de ChatGPT](docs/CHATGPT-WORKFLOW.md)
- [Despliegue y GitHub Pages](docs/DEPLOYMENT.md)
- [Estrategia de pruebas](docs/TESTING.md)
- [Recuperación y rollback](docs/ROLLBACK.md)
