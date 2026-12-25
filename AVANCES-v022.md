# v0.22 — Jornada completa: avance parcial
- Se conserva v0.21 y se agrega búsqueda por identificador interno (no equivale a lector de códigos comerciales).
- Manifest y service worker para caché del shell compilado; no se verificaron en navegador. No garantiza sincronización ni persistencia IndexedDB.
- Nueva prueba integrada: apertura, venta, pedido, pago, despacho, entrega y respaldo.
- npm test: 18 suites aprobadas. npm run build: falla TS2307/TS2875 por React y tipos ausentes; no se verificó el resto de errores de compilación.
- No publicado. Pendientes: validación de interfaz, offline, seguridad, conciliación, impresión, DIAN, logística, inventario físico, sincronización.
