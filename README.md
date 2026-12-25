# ENVAX OS — Prototipo Evolutivo (`v0.26`)

Prototipo funcional de alta fidelidad de un ERP modular orientado a operación real de **punto de venta (POS), caja integral, pagos mixtos, pedidos con reserva, control de inventario y continuidad offline**.

> **Advertencia**: Demo pública con **datos ficticios**. No contiene backend real, autenticación, integración bancaria ni facturación electrónica DIAN. No usar con datos comerciales ni credenciales reales.

- **Sitio publicado (GitHub Pages)**: https://elisbook4588-droid.github.io/envax-os-prototype/
- **Repositorio**: https://github.com/elisbook4588-droid/envax-os-prototype
- **Stack actual**: React 19 + TypeScript 5.7 (strict) + Vite 6 (`base: './'`) + PWA / Service Worker
- **Backend objetivo futuro**: Laravel + PostgreSQL (sin infraestructura serverless)

## Inicio rápido

```bash
npm ci
npm run dev
```

## Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Sincroniza motores canónicos y levanta servidor de desarrollo Vite |
| `npx tsc --noEmit` | Verificación estricta de TypeScript |
| `npm test` | Verifica paridad `src/engine` ↔ `public/legacy` y ejecuta 20 suites de regresión |
| `npm run build` | Sincroniza motores, valida TypeScript y compila producción en `dist/` |
| `npm run preview` | Sirve `dist/` localmente |
| `python tests/e2e-verify.py --url <URL> --check-offline` | Suite E2E Playwright (PC, tableta, móvil y offline) |

## Módulos disponibles

- **POS**: catálogo filtrable, carrito, vueltas en efectivo, 9 medios de pago / mixtos (simulados), crédito autorizado (simulado), carritos suspendidos y recuperación.
- **Caja básica**: apertura por operador, multicaja (`Caja 1`, `Caja 2`, `Caja externa`) y relevos con conteo.
- **Tesorería y devoluciones**: gastos/ingresos clasificados, traslados entre cajas, arqueo por denominaciones, informes X/Z, abonos y devoluciones.
- **Pedidos**: reserva multicanal (`WhatsApp`, `Mostrador`, `Web`), acuerdo de faltantes, liquidación mixta, avance de estado y cancelación de pedidos pagados antes de despacho.
- **Historial y tickets**: comprobante imprimible no fiscal (`@media print` 72 mm).
- **Inventario y respaldo**: proyección `disponible / reservado / pagado sin despacho / físico estimado`, exportación JSON de respaldo y auditoría local.
- **Módulos anteriores**: acceso vía `iframe` al conjunto heredado `v0.15` (CRM, Compras, Proveedores, Contabilidad, Commerce).

## Documentación

- [Arquitectura técnica](ARCHITECTURE.md)
- [Instrucciones permanentes para agentes](AGENTS.md)
- [Guía de contribución](CONTRIBUTING.md)
- [Historial de cambios](CHANGELOG.md)
- [Estado actual y hallazgos](docs/STATUS.md)
- [Matriz de funcionalidades](docs/FEATURE-MATRIX.md)
- [Despliegue automático en GitHub Pages](docs/DEPLOYMENT.md)
- [Pruebas automatizadas y E2E](docs/TESTING.md)
- [Decisiones arquitectónicas (ADR)](docs/ADR.md)
- [Recuperación y rollback](docs/ROLLBACK.md)
- [Flujo para integrar entregas de ChatGPT](docs/CHATGPT-WORKFLOW.md)
- [Blueprint y políticas](docs/BLUEPRINT.md)
- [Matriz de aceptación](docs/ACCEPTANCE.md)
