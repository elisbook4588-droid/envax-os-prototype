# ENVAX OS POS — `v0.51.0-rc.2` (Release Candidate)

Prototipo funcional de alta fidelidad de un **punto de venta (POS) modular** para operación real: catálogo, caja, pagos, pedidos, inventario, autorizaciones, auditoría y continuidad offline.

> **Advertencia**: Demo pública con **datos ficticios**. No tiene backend real, autenticación, integración bancaria ni facturación electrónica DIAN. Los pagos externos, impuestos y documentos fiscales son **simulados**. No usar con datos comerciales reales ni credenciales reales.
>
> Esta es una **release candidate (rc.2)**: los 39 suites de motores y el build pasan, pero la validación de aceptación en navegador (`ACCEPTANCE-RC.md`) sigue en curso.

- **Sitio publicado (GitHub Pages)**: https://elisbook4588-droid.github.io/envax-os-prototype/
- **Repositorio**: https://github.com/elisbook4588-droid/envax-os-prototype
- **Versión anterior estable**: `v0.26.0` (tag `v0.26.0`)
- **Stack**: React 19 + TypeScript 5.7 (strict) + Vite 6 (`base: './'`) + Lucide React + PWA / Service Worker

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
| `npm test` | Valida paridad de motores y ejecuta 39 suites de regresión |
| `npm run build` | Sincroniza motores, valida TypeScript y compila `dist/` |
| `npm run preview` | Sirve `dist/` localmente |
| `python tests/e2e-rc2.py --url <URL> --check-offline` | Suite E2E Playwright (PC 1440, tablet 768, móvil 390, offline) |

## Módulos de la interfaz

- **POS**: catálogo filtrable y editable, variantes, presentaciones, listas de precios, escalas, acuerdos, promociones, carrito, cobro en diálogo nativo accesible, pagos mixtos (simulados), crédito autorizado, carritos suspendidos y recuperación.
- **Catálogo**: maestro de productos, atributos, kits, costos, precios por volumen y presentaciones.
- **Caja**: apertura por operador, multicaja, relevos contados, gastos/ingresos, traslados, arqueo por denominaciones, conciliación y diferencia justificada.
- **Pedidos**: reserva multicanal, faltantes, encargos, domicilios, liquidación mixta, avance de estados y cancelación de pedidos pagados antes de despacho.
- **Control / auditoría**: historial, tickets no fiscales, exportación JSON de respaldo, restauración con vista previa y recuperación.
- **Seguridad local**: autorizaciones simuladas para operaciones sensibles; identidades locales de demostración, no seguridad real.
- **Módulos heredados**: acceso vía `iframe` al conjunto `public/legacy` (CRM, compras, proveedores, contabilidad, comercio).

## Documentación

- [Puertas de aceptación RC](ACCEPTANCE-RC.md)
- [Instrucciones para agentes](AGENTS.md)
- [Arquitectura v0.25](ARQUITECTURA-v025.md)
- [Avances v0.26](AVANCES-v026.md)
- [Migración](MIGRACION.md)
- [Correcciones React/TypeScript](REACT-FIX.md)
- Incrementos por módulo: `INCREMENTO-*.md` (catálogo, clientes, costos, kits, precios, promociones, impuestos, fiscal, recuperación, etc.)

## Despliegue

Cada push a `main` dispara [`.github/workflows/pages.yml`](.github/workflows/pages.yml): `npm ci` → `tsc --noEmit` → `npm test` → `npm run build` → publicación de `dist/` en GitHub Pages.

## Evidencia

- Capturas de la ejecución E2E en `entrega/FINAL/screenshots/`.
