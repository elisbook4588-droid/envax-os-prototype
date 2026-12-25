# Procedimiento de Recuperación y Rollback

## Respaldos disponibles

- **Tag `v0.15`** y **rama `backup/v0.15`**: apuntan al commit `e23f730` (prototipo HTML/JS original previo a la integración de `v0.26`).
- **Directorio histórico local**: `D:\envax-os-prototype` se conserva intacto en `v0.15`.
- **Paquete maestro original**: `D:\ENVAX-ANTIGRAVITY\ENVAX_ANTIGRAVITY`.

## Opción 1 — Revertir un cambio publicado en `main` (recomendado, sin `force push`)

```bash
git checkout main && git pull origin main
git log --oneline -n 10
# Si es un commit normal:
git revert <SHA>
# Si es un merge commit:
git revert -m 1 <MERGE_SHA>
git push origin main
```
Al hacer push a `main`, `.github/workflows/pages.yml` valida y republica automáticamente la versión revertida en GitHub Pages.

## Opción 2 — Volver temporalmente a `v0.15` en GitHub Pages

1. **Vía rama de rollback** (preservando historial):
   ```bash
   git checkout main && git pull origin main
   git checkout -b rollback/to-v015 backup/v0.15
   # Abrir PR hacia main o volver a configurar Pages temporalmente si fuera una emergencia.
   ```
2. **Vía UI de GitHub** (emergencia de disponibilidad): Settings → Pages → Source → *Deploy from a branch* → seleccionar `backup/v0.15` / `(root)`. Luego restaurar Source → *GitHub Actions* al corregir el problema.

## Opción 3 — Recuperación de datos locales corruptos en navegador

Si `PosSafety.validate` detecta datos corruptos en `localStorage` (`envax-lab-v02`), la app **no los borra**:
1. Muestra una pantalla de recuperación con el botón **Exportar datos para recuperación** (`envax-recuperacion.txt`).
2. Descargar y resguardar ese archivo antes de limpiar `localStorage` en DevTools → Application → Local Storage.
3. Si se requiere volver a la versión anterior del caché PWA, DevTools → Application → Service Workers → *Unregister* y borrar cachés `envax-*`.
