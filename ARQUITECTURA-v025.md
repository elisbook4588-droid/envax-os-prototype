# ENVAX OS v0.25 — Consolidación

- Fuente canónica actual de motores: public/legacy; src/engine es copia generada. La prueba de paridad impide divergencia inadvertida. No editar las copias.
- Repositorio local tipado en src/storage.ts; conserva clave anterior y rechaza datos inválidos sin reinicializar silenciosamente. IndexedDB aún pendiente.
- La interfaz sigue usando motores globales y un iframe legado; migración gradual, no reescritura.
- GitHub Pages aloja únicamente el frontend de demostración. Producción: API Laravel/PostgreSQL, validaciones del servidor, autenticación, sincronización y auditoría protegida. No cargar datos reales al prototipo público.
- CI existente: npm install, TypeScript, regresión, build, publicación Pages. Falta lockfile generado con dependencias disponibles y pruebas de navegador. Configurar Pages con GitHub Actions y subir el repositorio completo.
- Pruebas: 20 suites de regresión y una comprobación de paridad aprobadas localmente. Build bloqueado por dependencias React ausentes; no se ha publicado.
