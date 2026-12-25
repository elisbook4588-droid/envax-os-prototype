# Matriz de Funcionalidades — ENVAX OS v0.26

Clasificación honesta basada en inspección del código y ejecución real de pruebas:

- **Operativa (local)**: lógica implementada, probada y persistida en navegador (`localStorage`).
- **Simulada**: UI/motor funcional con banderas explícitas de demostración (sin integración bancaria/autorización real).
- **Heredada (iframe)**: accesible vía pestaña "Módulos anteriores" (`public/legacy/index.html`), estado separado o compartido según clave `localStorage`.
- **Pendiente / Externa**: requiere implementación adicional o backend real (Laravel/PostgreSQL).

| Funcionalidad | Estado | Ubicación principal | Notas |
| --- | --- | --- | --- |
| Apertura de caja con base y operador | Operativa (local) | `src/main.tsx`, `sessions.js` | Sesión única, base inmutable |
| Multicaja (`Caja 1`, `Caja 2`, `Caja externa`) | Operativa (local) | `sessions.js`, `cash-pro.js` | Cierres independientes |
| Relevo con conteo | Operativa (local) | `sessions.js`, `src/main.tsx` | Exige conteo exacto; si hay diferencia bloquea y pide cierre con arqueo |
| Ventas POS en efectivo y vueltas | Operativa (local) | `src/main.tsx`, `core.js`, `transaction.js` | Enteros seguros, descuento de stock |
| Carritos suspendidos y recuperación | Operativa (local) | `pos-integrated.js`, `src/main.tsx` | Revalida stock al recuperar; usa `window.prompt` |
| Pagos mixtos (9 medios) | Simulada | `payments.js`, `src/main.tsx` | Nequi/Daviplata/Bancolombia/QR/Llave/Tarjetas exigen referencia única y check de acreditación simulada |
| Créditos y autorización | Simulada | `payments.js`, `src/main.tsx` | Checkbox de autorización simulada del propietario |
| Abonos a crédito | Operativa / Simulada | `pos-complete.js`, `src/cash-desk.tsx` | Efectivo afecta caja; otros medios validan referencia única |
| Pedidos (WhatsApp/Mostrador/Web) | Operativa (local) | `pos-integrated.js`, `src/order-desk.tsx` | Reserva y seguimiento de estados |
| Faltantes con acuerdo explícito | Operativa (local) | `pos-integrated.js`, `src/order-desk.tsx` | Bloquea sobreventa sin check de acuerdo |
| Cancelación de reserva sin pagar | Operativa (local) | `pos-integrated.js`, `src/order-desk.tsx` | Libera stock reservado |
| Cancelación de pedido pagado (antes de despacho) | Operativa / Simulada | `pos-integrated.js`, `src/order-desk.tsx` | Reversión de cartera, reembolso mixto, motivo y referencias |
| Devoluciones parciales/totales | Operativa / Simulada | `pos-complete.js`, `src/cash-desk.tsx` | Bloquea devolución ordinaria de pedido pagado sin despacho |
| Gastos, nómina, flete, ingresos y traslados | Operativa (local) | `cash-pro.js`, `src/cash-desk.tsx` | Referencia de soporte textual (sin adjunto archivo) |
| Arqueo por denominaciones y cierre | Operativa (local) | `cash-pro.js`, `src/cash-desk.tsx` | Justificación obligatoria ante diferencias |
| Informes X y Z | Operativa (local) | `cash-pro.js`, `src/cash-desk.tsx` | X con sesión abierta, Z al cerrar |
| Comprobante e impresión no fiscal | Operativa (local) | `src/order-desk.tsx`, `src/style.css` | `@media print` 72 mm, no es factura DIAN |
| Proyección físico/reservado/pagado/disponible | Operativa (local) | `pos-safety.js`, `src/safety-desk.tsx` | Estimación derivada, no conteo físico real |
| Exportación de respaldo JSON | Operativa (local) | `pos-safety.js`, `src/safety-desk.tsx` | Validación de importación en motor; UI de restauración pendiente |
| Persistencia tras recarga | Operativa (local) | `src/storage.ts` | `localStorage` (`envax-lab-v02`); IndexedDB pendiente |
| Offline shell (PWA / Service Worker) | Operativa (local) | `public/sw.js`, `public/manifest.webmanifest` | Cachea shell en producción; sin sync multidispositivo |
| CRM, Compras, Proveedores, Contabilidad, Commerce | Heredada (iframe) | `public/legacy/*.js` | No migradas aún a componentes React |
| DIAN, bancos reales, roles/permisos reales, sync | Pendiente / Externa | — | Requiere backend Laravel/PostgreSQL |
