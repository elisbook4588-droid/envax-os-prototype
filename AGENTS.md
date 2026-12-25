# ENVAX OS — Instrucciones Permanentes para Agentes

Producto evolutivo, prototipo público con datos ficticios.

- **Stack**: React 19 + TypeScript (strict) + Vite 6 (`base: './'`). Backend objetivo futuro: Laravel/PostgreSQL. **No** usar serverless ni servicios de pago.
- **Prioridades**: UX sencilla, velocidad, trazabilidad y continuidad offline.
- **Restricciones**:
  - No borrar funcionalidades existentes ni reescribir desde cero.
  - No sustituir React por HTML ni cambiar el stack sin aprobación.
  - No publicar secretos, `.env`, `.zip` ni datos comerciales reales.
  - No usar `force push` sobre `main`.
  - No desactivar validaciones (`strict`, `tsc`, `npm test`, paridad de motores) para conseguir build verde.
  - No presentar simulaciones (bancos, DIAN, autorizaciones) como integraciones reales.
- **Motores canónicos**: editar siempre `public/legacy/*.js`, nunca `src/engine/*.js` directamente; sincronizar con `node scripts/sync-engine.cjs`.
- **Repositorio**: https://github.com/elisbook4588-droid/envax-os-prototype
- **Rama estable**: `main` (respaldo histórico `backup/v0.15` y tag `v0.15` en `e23f730`).
- **Publicación**: https://elisbook4588-droid.github.io/envax-os-prototype/ vía `.github/workflows/pages.yml` (`build_type: workflow`).
- **Antes de actuar**: leer `ARCHITECTURE.md`, `docs/STATUS.md`, `docs/BLUEPRINT.md`, `docs/ACCEPTANCE.md` y `docs/CHATGPT-WORKFLOW.md`.
- **Verificación obligatoria antes de integrar a `main`**: `npm ci`, `npx tsc --noEmit`, `npm test`, `npm run build` y (si afecta UI/rutas/PWA) `python tests/e2e-verify.py --check-offline`.
- **Registrar siempre**: comandos ejecutados, exit codes, commit publicado, run de Actions, URL verificada y bloqueos reales.
