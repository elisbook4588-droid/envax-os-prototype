# Registro de Decisiones Arquitectónicas (ADR)

## ADR-001: Conservar React 19 + TypeScript + Vite sobre `public/legacy`
- **Estado**: Aceptada (heredada de v0.16–v0.26).
- **Contexto**: El prototipo evoluciona desde HTML/JS vanilla (`v0.15`) hacia un frontend modular React/TS/Vite sin reescribir ni perder reglas de negocio validadas.
- **Decisión**: Mantener los 8 motores canónicos en `public/legacy/` como fuente única, sincronizados automáticamente hacia `src/engine/` (`scripts/sync-engine.cjs`) con verificación de paridad en `npm test`.
- **Consecuencia**: Permite migración incremental módulo por módulo manteniendo 20 suites de regresión en verde.

## ADR-002: `base: './'` en Vite para GitHub Pages y preview local
- **Estado**: Aceptada.
- **Contexto**: GitHub Pages sirve el sitio bajo `/envax-os-prototype/`, mientras que en desarrollo y preview local corre bajo `/`.
- **Decisión**: Mantener `base: './'` en `vite.config.ts` y rutas relativas (`./manifest.webmanifest`, `import.meta.env.BASE_URL`).
- **Consecuencia**: Un único artefacto `dist/` funciona en cualquier ruta base (subpath Pages, root local, mirror estático).

## ADR-003: Despliegue de GitHub Pages exclusivamente vía GitHub Actions (`npm ci`)
- **Estado**: Aceptada.
- **Contexto**: Pages estaba en modo `legacy` publicando `main` directo sin ejecutar compilación ni pruebas.
- **Decisión**: Cambiar Pages a `build_type: workflow` usando `.github/workflows/pages.yml` con `npm ci`, `tsc --noEmit`, `npm test` y `npm run build` como puertas obligatorias antes de desplegar `dist/`.
- **Consecuencia**: Cualquier PR o push que rompa tipos, pruebas o build no afecta la versión estable publicada.

## ADR-004: Conservación de `v0.15` como respaldo inmutable
- **Estado**: Aceptada.
- **Contexto**: Al integrar `v0.26` desde el paquete maestro, es indispensable preservar trazabilidad y capacidad de rollback al estado anterior.
- **Decisión**: Mantener el tag `v0.15` y crear la rama remota `backup/v0.15` apuntando al commit `e23f730`, además de conservar intacta la carpeta histórica local.
- **Consecuencia**: Rollback inmediato sin `force push`.

## ADR-005: Persistencia detrás de adaptador (`src/storage.ts`)
- **Estado**: Aceptada.
- **Contexto**: El prototipo usa `localStorage` síncrono (`envax-lab-v02`), con objetivo futuro de migrar a IndexedDB y finalmente a API Laravel/PostgreSQL.
- **Decisión**: Encapsular lectura/escritura en `createLocalRepository` con validación estricta en ambos sentidos y pantalla de recuperación sin borrado silencioso.
- **Consecuencia**: Cambiar a IndexedDB o API remota no obligará a reescribir la UI de React.
