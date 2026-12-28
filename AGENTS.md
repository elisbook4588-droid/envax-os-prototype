# ENVAX OS POS — Reglas permanentes del checkout

## Fuente y alcance
- Fuente oficial inicial: este repositorio, `main` en `c665916` (`0.51.0-rc.2`). El trabajo de consolidación RC071 se hace en `integration/rc071-audit`.
- RC071 es referencia ZIP de solo lectura. No reemplazar el árbol completo ni mezclar Minicrm, ERP Bridge o el prototipo Python/SQLite sin decisión explícita.
- Es un prototipo público de datos ficticios: no hay backend, autenticación de servidor, banco ni DIAN. No usar datos, credenciales ni dinero reales; no presentar simulaciones como integraciones.

## Arquitectura
- Stack: React 19, TypeScript 5.7 strict, Vite 6. Backend objetivo futuro: Laravel/PostgreSQL; no añadir servicios externos sin aprobación.
- Fuente canónica de motores: `public/legacy/*.js`. No editar `src/engine/*.js` directamente; después de cambiar motor, correr `node scripts/sync-engine.cjs` y comprobar paridad con `npm test`.
- El estado actual es local (`localStorage`) y no es seguro para concurrencia multiusuario. La identidad/autorización del navegador es de demostración.
- No borrar ni sustituir flujos existentes sin comparar comportamiento y pruebas.

## Verificación y publicación
- `package-lock.json` ya existe. Para instalación reproducible usar `npm ci`.
- Antes de integrar cambios: `npm test`, `npx tsc --noEmit`, `npm run build`; para UI, rutas o PWA, ejecutar `python tests/e2e-rc2.py --url <URL> --check-offline` cuando Playwright esté disponible. Registrar los bloqueos literalmente y no declarar un E2E aprobado si no corrió.
- No publicar, hacer push, abrir PR ni desplegar sin autorización explícita. No hacer force-push ni modificar `main` durante esta consolidación.
- Documentar versión/commit, comandos, resultados, limitaciones y evidencia. No incluir attribution de IA en commits.

## Documentación vigente de este checkout
- `README.md`
- `ACCEPTANCE-RC.md`
- `ARQUITECTURA-v025.md` (referencia histórica)
- `AVANCES-v026.md` (referencia histórica)
- `MIGRACION.md` (historial; no describe por sí sola el RC actual)
- `RC071-COMPARATIVE-AUDIT.md` (matriz y decisiones de consolidación)
