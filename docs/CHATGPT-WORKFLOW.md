# Procedimiento Permanente — Integración de Entregas de ChatGPT

Este flujo evita perder avances, sobrescribir arreglos locales o romper `main` cuando llegan nuevas versiones generadas fuera del repositorio (por ejemplo, paquetes `.zip` desde ChatGPT).

## Principio rector

**Nunca** copies un `.zip` directo sobre `main`. Toda entrega externa entra por una rama de integración, se compara contra `main`, se valida automáticamente y recién después se fusiona.

## Paso a paso

### 1. Respaldar el estado estable actual
```bash
git checkout main && git pull origin main
git branch backup/pre-v0XX main
git push origin backup/pre-v0XX
```

### 2. Extraer el paquete entrante en una carpeta temporal
Descomprimí el `.zip` **fuera** del repositorio (por ejemplo `D:\ENVAX-INCOMING\v0XX`). No guardes el `.zip` dentro del repo (está ignorado por `.gitignore`).

### 3. Crear rama de integración desde `main`
```bash
git checkout -b integrate/v0XX main
```

### 4. Comparar diferencias reales antes de copiar
```bash
# Comparar ignorando CRLF/LF y carpetas generadas
diff -ru --strip-trailing-cr -x .git -x node_modules -x dist . D:/ENVAX-INCOMING/v0XX
```
Revisar especialmente:
- `package.json`: ¿cambiaron versiones o scripts? Preservar `npm ci`, `tsc`, `test`, `prebuild`, `predev`.
- `.github/workflows/pages.yml`: **no** degradar `npm ci` a `npm install` ni quitar gates.
- `vite.config.ts` e `index.html`: conservar `base: './'`, manifest, título actualizado y rutas relativas.
- `public/legacy/*.js`: verificar si hubo cambios de dominio y sincronizar con `node scripts/sync-engine.cjs`.
- `src/engine/*.js`: nunca copiar encima si difieren sin actualizar `public/legacy/*.js`.
- Archivos eliminados: confirmar que no se pierdan pruebas, documentación ni `tests/e2e-verify.py`.

### 5. Incorporar cambios selectivamente y regenerar lockfile si aplica
- Si `package.json` cambió: ejecutar `npm install --no-audit --no-fund` para actualizar `package-lock.json` y luego validar con `npm ci`.
- Si no cambió `package.json`: conservar `package-lock.json` intacto y ejecutar `npm ci`.

### 6. Ejecutar puertas de calidad locales
```bash
npx tsc --noEmit
npm test
npm run build
```
Si tocó UI, rutas o PWA: ejecutar `tests/e2e-verify.py` contra `vite preview`.

### 7. Commit, push y Pull Request
```bash
git status
git add -A
git commit -m "feat: integrate ENVAX OS v0.XX"
git push -u origin integrate/v0XX
```
Esperar que el workflow de CI en el PR pase en verde. Recién ahí hacer merge a `main` (sin `force push`) y etiquetar la versión (`git tag v0.XX && git push origin v0.XX`).

### 8. Verificación posterior al despliegue
Comprobar el run de `ENVAX Pages` en GitHub Actions y validar la URL pública `https://elisbook4588-droid.github.io/envax-os-prototype/` con `tests/e2e-verify.py --check-offline`.
