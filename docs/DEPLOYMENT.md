# Despliegue Automático — GitHub Actions y Pages

## Arquitectura de publicación

- **Repositorio**: `https://github.com/elisbook4588-droid/envax-os-prototype`
- **URL pública**: `https://elisbook4588-droid.github.io/envax-os-prototype/`
- **Fuente de Pages**: **GitHub Actions** (`build_type: workflow`), **no** `legacy` por rama.
- **Workflow**: [`.github/workflows/pages.yml`](../.github/workflows/pages.yml)

## Etapas del pipeline

| Etapa | Disparador | Qué ejecuta |
| --- | --- | --- |
| Checkout | Push / PR a `main`, manual | `actions/checkout@v4` |
| Node.js | Push / PR a `main`, manual | `actions/setup-node@v4` (Node 22 + cache npm) |
| Dependencias | Push / PR a `main`, manual | `npm ci` (reproducible con `package-lock.json`) |
| TypeScript | Push / PR a `main`, manual | `npx tsc --noEmit` (modo estricto) |
| Regresión + paridad | Push / PR a `main`, manual | `npm test` (20 suites + `check-engine.cjs`) |
| Build producción | Push / PR a `main`, manual | `npm run build` (`sync-engine` + `tsc` + `vite build`) |
| Artifact Pages | Solo push a `main` / manual | `actions/configure-pages@v5` + `upload-pages-artifact@v3` (`dist`) |
| Deploy Pages | Solo push a `main` / manual | `actions/deploy-pages@v4` (environment `github-pages`) |

## Garantía de estabilidad

Si falla `npm ci`, `tsc --noEmit`, `npm test` o `npm run build`, el job `build` se detiene y el job `deploy` **no se ejecuta**: la última versión estable publicada en GitHub Pages permanece intacta.

## Rutas y `base` en Vite

`vite.config.ts` usa `base: './'`. Esto garantiza que:
- En `https://elisbook4588-droid.github.io/envax-os-prototype/` los assets (`./assets/...`), `manifest.webmanifest`, `sw.js` y el iframe `./legacy/index.html` resuelvan correctamente bajo el subpath `/envax-os-prototype/`.
- El mismo `dist/` funcione también en `vite preview` local (`http://127.0.0.1:4173/`) sin reconstruir.

## Permisos requeridos en el workflow

```yaml
permissions:
  contents: read
  pages: write
  id-token: write
```

## Verificación de publicación vía CLI

```bash
gh api repos/elisbook4588-droid/envax-os-prototype/pages
gh run list -R elisbook4588-droid/envax-os-prototype --workflow=pages.yml --limit 5
curl -sI https://elisbook4588-droid.github.io/envax-os-prototype/
```
