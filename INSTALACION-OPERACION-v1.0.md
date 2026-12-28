# Instalación, operación, respaldo y rollback — ENVAX POS v1.0 RC1

## 1. Requisitos

- Node.js 20 o superior (probado con v24.18.0) y npm (probado con 11.9.0).
- Navegador Chromium/Chrome/Edge actualizado (la app es una PWA estática).
- Opcional para pruebas E2E: Python 3.10+ (probado 3.13.3), Playwright para Python y Chromium instalado (`python -m playwright install chromium`).
- **Importante**: ENVAX POS v1.0 RC1 es un candidato de piloto **con datos ficticios**. No hay backend, autenticación de servidor, integración bancaria, DIAN, impresión física certificada ni sincronización multidispositivo. No usar con dinero real, datos personales reales ni credenciales reales.

## 2. Instalación reproducible

Desde la raíz del repositorio (`D:\ENVAX-OS\ENVAX_RC050`):

```powershell
npm ci
npm run dev        # desarrollo en http://localhost:5173
```

Para servir el artefacto compilado (recomendado para la prueba de piloto):

```powershell
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
# abrir http://127.0.0.1:4173/
```

> En Windows, si `npm run preview` está corriendo, deténgalo antes de ejecutar `npm ci`: el binario nativo de Rollup queda bloqueado y `npm ci` falla con `EPERM` (fue observado y resuelto en la verificación final). Alternativamente use `npm ci --force` solo si entiende el riesgo; lo correcto es detener el servidor.

La app también puede publicarse como sitio estático (`dist/`) en cualquier hosting. El workflow `.github/workflows/pages.yml` solo se ejecuta en `main`; esta rama de estabilización no se despliega.

## 3. Verificación antes de operar (obligatoria tras cada cambio)

| Comando | Qué valida | Resultado esperado |
|---|---|---|
| `npx tsc --noEmit` | TypeScript 5.7 strict | exit 0 |
| `npm test` | Paridad de motores (`public/legacy` ↔ `src/engine`) + 55 archivos de prueba (`test.js` y 54 suites `*-test.js`) | exit 0, `Engine parity OK` |
| `npm run build` | TypeScript + compilación Vite 6 | exit 0, `dist/index.html` y `dist/assets/*` |
| `python tests/e2e-rc2.py --url http://127.0.0.1:4173/ --check-offline --out-dir evidencia/e2e-rc2-final` | Flujo RC2 completo (14 controles) | `PASS E2E RC2` |
| `python tests/e2e-v1.py --url http://127.0.0.1:4173/ --check-offline --out-dir evidencia/e2e-v1-ext` | Escenarios v1.0 ampliados (13 controles) | `PASS E2E v1.0` |

En PowerShell, si desea evitar problemas de codificación en consola: `$env:PYTHONIOENCODING='utf-8'; $env:PYTHONUTF8='1'`.

## 4. Operación diaria (guía rápida para caja)

1. **Abrir caja**: *Caja básica* → verificar operador y caja activa (Caja 1/2/externa) → ingresar base → **Abrir caja**. La base queda inmutable.
2. **Preparar catálogo (primera vez o cambio de costos)**:
   - *Catálogo y costos → Costos e impuestos*: si hay stock inicial sin valoración, usar **Valorar inventario inicial sin costo** (total declarado por el usuario + referencia única, p. ej. `ACTA-INV-001`). Luego activar **Activar seguimiento de costo promedio en checkout**.
   - Recepciones valoradas: producto, cantidad, costo total del lote y referencia única (una referencia repetida se rechaza).
   - *Kits y combos*: nombre, precio y componentes; los kits compiten por stock con los productos individuales.
   - *Presentaciones*, *Precios y promos*: presentaciones compartidas, listas, escalas, acuerdos y promociones.
3. **Vender**: *POS* → tocar productos (F2 enfoca búsqueda, F8 abre cobro) → **Cobrar** → medio(s) de pago → **Confirmar venta**. Efectivo: digitar lo recibido para ver vueltas. Medios externos (Nequi, Daviplata, Bancolombia, QR, Llave, tarjeta): ingresar referencia única y marcar acreditación simulada (una foto nunca acredita pago). Crédito: cliente + autorización del Propietario + motivo. Un reintento sobre el mismo modal no duplica la venta.
   - Carrito suspendido: **Suspender carrito** (modal, sin diálogo nativo) y **Recuperar** desde la misma caja.
4. **Pedidos y encargos**: *Pedidos y encargos* → cliente, canal, cantidades. Si no hay stock suficiente, marcar “Cliente acepta entrega parcial” (si no, se rechaza sin tocar inventario). Domicilio separado: cargo al cliente, costo real, anticipo ≤ costo real, responsable. Encargo: marcar y asignar fecha ETA obligatoria. Reservar → seleccionar pedido → **Liquidar pedido** → avanzar Preparando → Preparado → Despachado → Entregado. Cancelar antes de pago libera reserva; cancelar después de pago (antes de despacho) exige motivo y reembolso coincidente con el saldo pagado.
5. **Tesorería y devoluciones**: *Tesorería y arqueo*:
   - Movimientos (gasto, nómina, flete, etc.): importe, motivo, soporte documental y referencia única.
   - Traslado entre cajas abiertas: caja destino, importe y motivo.
   - Devoluciones parciales: venta, producto, cantidad, motivo; se devuelve por el medio elegido (efectivo o referencia verificada).
   - Abonos de cartera: venta a crédito, importe y medio.
   - Cierre: contar denominaciones, digitar motivo si hay diferencia y **Cerrar con arqueo (Informe Z)**.
6. **Relevo de caja**: *Caja básica* con caja abierta → elegir otro operador → digitar conteo físico exacto → **Relevo con conteo**.
7. **Historial y tickets**: consultar ventas, comprobante interno no fiscal, costo histórico/margen si hay IVA informativo y **Imprimir comprobante (HTML)** (abre el diálogo de impresión del navegador; no probado en impresora térmica física).
8. **Control y documentos**: verificar integridad de auditoría, generar comprobante/remisión internos, vista previa 80 mm/carta, encolar impresión, simular fallo/reintento, enviar solicitud fiscal simulada. **Ningún documento es factura DIAN.**
9. **Inventario y respaldo**: tabla disponible / reservado / pagado pendiente / físico estimado (por producto base y por kit); auditoría local filtrable.

### Reglas operativas de seguridad

- Usar un perfil de navegador dedicado al piloto y no compartirlo con navegación personal.
- Los roles (Propietario/Supervisor/Cajero) son demostrativos y locales; no constituyen seguridad real.
- No operar con dos dispositivos esperando sincronización: no existe.
- Antes de cerrar el día: exportar respaldo JSON.

## 5. Respaldo y restauración

**Exportar**: *Inventario y respaldo* → **Exportar respaldo JSON** (descarga `envax-pos-respaldo.json`, formato `envax-pos-backup` versión 1). Guardar una copia fuera del navegador (USB, carpeta de red, etc.). Recomendación: exportar al cierre de cada jornada y antes de cambios de catálogo.

**Restaurar**:
1. *Inventario y respaldo* → pegar el JSON o cargar el archivo `.json` → **Validar y previsualizar restauración**.
2. Si el respaldo está corrupto o tiene estructuras inválidas (caja, registros, sesiones, carrito, productos), se muestra **Rechazado** y el estado actual no se modifica.
3. Si es válido, se abre el modal **Confirmar restauración de respaldo** con el resumen (productos, ventas, pedidos, eventos) → **Confirmar y restaurar**.
4. El estado previo se conserva como snapshot anterior; **Recuperar snapshot anterior** permite volver a él.

**Recuperación si la app no carga**: la pantalla de error conserva los datos y ofrece **Exportar datos para recuperación**. El estado vive en `localStorage` bajo la clave `envax-lab-v02` (y el snapshot previo en `envax-lab-v02:previous`). Borrar datos del navegador sin respaldo pierde la información.

## 6. Rollback

### Rollback de código
1. En la rama `codex/pos-v1-stabilization`, identificar el commit estable anterior: `git log --oneline`.
2. Revertir sin reescribir historia: `git revert <commit>` (o crear una rama desde el commit anterior si se requiere volver por completo).
3. Reinstalar/verificar: detener `preview` si está activo → `npm ci` → `npx tsc --noEmit` → `npm test` → `npm run build` → reiniciar `npm run preview`.
4. No hacer force-push ni tocar `main` sin autorización.

### Rollback de datos
1. Preferir **Recuperar snapshot anterior** si el problema fue una restauración o una operación reciente.
2. Si no, restaurar el último respaldo JSON validado con el procedimiento de la sección 5.
3. Los respaldos de v1.0 RC1 incluyen campos nuevos (`opKey`, `costBreakdown`, `kitSnapshot`, `orderCancellations`, etc.). Restaure un respaldo en la misma versión que lo generó; si vuelve a `v0.51.0-rc.2`, valide primero el respaldo en un perfil limpio (la versión anterior tiene validación más débil y no entiende la valoración de kits).

### Rollback de despliegue (si en el futuro se publica)
El workflow de Pages publica `dist/` en `main`. Para revertir un despliegue, revertir el commit en `main` (con autorización) y dejar que el workflow vuelva a publicar; o publicar el `dist/` del commit anterior. En esta entrega **no se desplegó**.

## 7. Limitaciones que el piloto debe conocer

- Sin backend, autenticación de servidor, permisos reales ni sincronización multidispositivo (ver `DEFECTOS-v1.0.md`, D-08/D-09).
- Pagos externos, crédito, impuestos y solicitudes fiscales son simulados (D-10/D-11).
- Sin prueba física de impresión POS-90/HP, lector de código de barras ni dispositivos reales (D-12).
- Offline es solo del cliente (Service Worker + `localStorage`); sin cola de sincronización con servidor (D-13).
- La reposición automática de faltantes/encargos a proveedores está pendiente (D-14).
