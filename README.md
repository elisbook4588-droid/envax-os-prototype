# ENVAX OS POS — `v1.0.0-rc.1` (Candidato de piloto)

Prototipo funcional de alta fidelidad de un **punto de venta (POS) tradicional** para operación de mostrador: catálogo, caja, pagos, pedidos y encargos, inventario, costos, autorizaciones, auditoría, respaldo y continuidad offline.

> **Advertencia**: candidato de piloto con **datos ficticios**. No tiene backend real, autenticación de servidor, integración bancaria, facturación electrónica DIAN ni impresión física certificada. Los pagos externos, impuestos, documentos fiscales y la impresión son **simulados**. No usar con dinero real, datos comerciales reales, datos personales reales ni credenciales reales.
>
> Esta es una **release candidate (v1.0.0-rc.1)** de la rama `codex/pos-v1-stabilization`: TypeScript, build, 55 archivos de prueba de motores (paridad + 54 suites), E2E RC2 (14 controles) y E2E v1.0 ampliado (15 etapas) pasan en este entorno. Las integraciones reales (servidor, banco, DIAN, sincronización multidispositivo, impresora física) están **bloqueadas o pendientes** y se detallan abajo.

- **Repositorio**: https://github.com/elisbook4588-droid/envax-os-prototype
- **Versión estable anterior en `main`**: `v0.51.0-rc.2` (`c665916`)
- **Stack**: React 19 + TypeScript 5.7 (strict) + Vite 6.4.6 (`base: './'`) + Lucide React + PWA / Service Worker

## Inicio rápido

```bash
npm ci
npm run dev
```

## Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Sincroniza motores (`public/legacy` → `src/engine`) y levanta Vite |
| `npx tsc --noEmit` | Verificación estricta de TypeScript |
| `npm test` | Valida paridad de motores y ejecuta 55 archivos de prueba (`test.js` + 54 suites `*-test.js`) |
| `npm run build` | Sincroniza motores, valida TypeScript y compila `dist/` |
| `npm run preview` | Sirve `dist/` localmente |
| `python tests/e2e-rc2.py --url <URL> --check-offline` | Suite E2E Playwright base (14 controles, PC 1440 / tableta 768 / móvil 390, offline) |
| `python tests/e2e-v1.py --url <URL> --check-offline` | Suite E2E v1.0 ampliada (15 etapas: kits, crédito, respaldo, multicaja, dos pestañas, offline) |

## Novedades de v1.0.0-rc.1 sobre v0.51.0-rc.2

- **Kits en pedidos**: reserva por componentes con competencia real de stock, faltantes parciales, snapshot histórico del kit, valoración del costo por componente y devolución/cancelación que restaura stock y costo. Si un componente no tiene costo, el costo queda pendiente y no se inventa.
- **Valoración inicial explícita**: *Catálogo y costos → Costos e impuestos* permite declarar el valor del stock inicial sin costo (total + referencia única) para habilitar recepciones valoradas.
- **Crédito en pedidos con autorización**: el crédito exige autorización de Propietario (un Cajero es rechazado); aprobación de un solo uso con motivo.
- **Checkout idempotente**: clave de operación por intento; doble clic o reintento no duplica la venta; clave reutilizada con otra operación se rechaza.
- **Respaldo más estricto**: validación estructural de caja, registros, sesiones, pedidos y carrito antes de previsualizar/restaurar.
- **Validaciones de pedidos**: encargo con fecha ETA obligatoria, anticipo de flete ≤ costo real, importes enteros no negativos, evento de auditoría `pos.order.details`.
- **Conciliación en Tesorería**: la insignia contable distingue la conciliación del libro de una diferencia física de cierre justificada.
- **Dependencia**: Vite actualizado de 6.4.1 a 6.4.6 (misma rama 6) para corregir avisos de `npm audit`; `npm audit` queda en 0 vulnerabilidades.

## Módulos de la interfaz

- **POS**: catálogo filtrable, variantes, presentaciones, listas de precios, escalas, acuerdos, promociones, carrito, cobro en diálogo accesible, pagos mixtos (simulados), crédito autorizado, carritos suspendidos y recuperación.
- **Catálogo**: maestro de productos, atributos, kits (incluidos en pedidos), costos (valoración inicial y recepciones valoradas), precios por volumen y presentaciones.
- **Caja**: apertura por operador, multicaja, relevos contados, gastos/ingresos, traslados, arqueo por denominaciones, conciliación, diferencia justificada e informes X/Z.
- **Pedidos**: reserva multicanal, faltantes con entrega parcial autorizada, encargos con ETA, domicilios separados del costo, liquidación mixta/crédito autorizado, avance de estados, cancelación antes y después de pago con reembolso, devoluciones parciales.
- **Inventario y respaldo**: disponible/reservado/pagado pendiente/físico estimado (incluye kits), exportación JSON, validación, vista previa, restauración y snapshot anterior; auditoría local.
- **Control / documentos**: historial, tickets internos no fiscales, plantillas 80 mm/carta, cola de impresión simulada con fallo/reintento, solicitud fiscal simulada.
- **Seguridad local**: autorizaciones de un solo uso para operaciones sensibles; identidades locales de demostración, no seguridad real.
- **Módulos heredados**: acceso vía `iframe` al conjunto `public/legacy` (CRM, compras, proveedores, contabilidad, comercio).

## Documentación v1.0

- [Aceptación v1.0: puertas y 20 escenarios](ACEPTACION-v1.0.md)
- [Auditoría y línea base v1.0](AUDITORIA-BASELINE-v1.0.md)
- [Defectos v1.0](DEFECTOS-v1.0.md)
- [Matriz de funcionalidades v1.0](MATRIZ-FUNCIONALIDADES-v1.0.md)
- [Instalación, operación, respaldo y rollback](INSTALACION-OPERACION-v1.0.md)
- [Puertas de aceptación originales](ACCEPTANCE-RC.md) · [Matriz comparativa RC050 ↔ RC071](RC071-COMPARATIVE-AUDIT.md)
- [Instrucciones para agentes](AGENTS.md) · [Arquitectura v0.25](ARQUITECTURA-v025.md) · [Avances v0.26](AVANCES-v026.md) · [Migración](MIGRACION.md)
- Incrementos por módulo: `INCREMENTO-*.md` (catálogo, clientes, costos, kits, precios, promociones, impuestos, fiscal, recuperación, etc.)

## Limitaciones reales vigentes (no superadas)

1. **Sin backend ni autenticación reales**: estado y usuarios demo en `localStorage`; sin Laravel/PostgreSQL ni permisos de servidor.
2. **Sin bloqueo atómico entre pestañas ni sincronización multidispositivo**: varias pestañas comparten el mismo `localStorage`; se verificó rechazo de referencia duplicada entre pestañas, pero la detección de conflicto es optimista.
3. **Pagos externos simulados**: Nequi, Daviplata, Bancolombia, QR/llave, tarjeta y crédito no se verifican contra bancos; una foto nunca acredita pago.
4. **Sin facturación electrónica DIAN**: solo documentos internos “no válidos como factura fiscal DIAN” y solicitudes fiscales simuladas.
5. **Impresión no física**: se generan plantillas HTML 80 mm/carta, vista previa y cola simulada; no se probó POS-90/HP térmica real.
6. **Offline solo del cliente**: el Service Worker sirve la app desde caché y `localStorage` conserva los datos tras recargar; no hay cola de sincronización con servidor ni respaldo remoto.
7. **Encargos/faltantes**: no generan automáticamente obligación de reposición a proveedores.
8. **Pruebas físicas pendientes**: lector de código de barras, impresora térmica, tableta/móvil físico y lector de pantalla real.

Detalle y trazabilidad completos en [`ACEPTACION-v1.0.md`](./ACEPTACION-v1.0.md), [`MATRIZ-FUNCIONALIDADES-v1.0.md`](./MATRIZ-FUNCIONALIDADES-v1.0.md) y [`DEFECTOS-v1.0.md`](./DEFECTOS-v1.0.md).

## Despliegue

Cada push a `main` dispara [`.github/workflows/pages.yml`](.github/workflows/pages.yml): `npm ci` → `tsc --noEmit` → `npm test` → `npm run build` → publicación de `dist/` en GitHub Pages. La rama `codex/pos-v1-stabilization` **no** se despliega y `main` no fue modificada en esta entrega.

## Evidencia

- Logs de la verificación final: `evidencia/logs/` (`npm-ci.log`, `npm-audit.log`, `tsc.log`, `npm-test.log`, `build.log`, `e2e-rc2.log`, `e2e-v1.log`).
- Capturas E2E: `evidencia/e2e-baseline/` (línea base), `evidencia/e2e-rc2-final/` (suite RC2), `evidencia/e2e-v1-ext/` (suite v1.0 ampliada).
- Matriz comparativa RC050 ↔ RC071: [`RC071-COMPARATIVE-AUDIT.md`](RC071-COMPARATIVE-AUDIT.md) y [`RC071-FILE-MATRIX.csv`](RC071-FILE-MATRIX.csv).
