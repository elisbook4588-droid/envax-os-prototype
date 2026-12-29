# ENVAX POS v1.0 — frontend/API handoff (candidato, no integración real)

**Actualizado:** 2026-12-28 · **Repo:** `D:\ENVAX-OS\ENVAX_RC050` · **Base:** `fb8bc99db7843c25337339f7b61710a9228c952e` · **Rama de integración local:** `integration/envax-pos-v1-core`

## Objetivo

Conectar el POS existente con un backend modular y, por separado, con el programa externo de observación/validación de pagos. No reconstruir Batch Pagos, no crear un POS alternativo y no declarar una transferencia acreditada por una captura de pantalla.

## Estado comprobado

- POS RC050 ya cubre localmente ventas, pagos mixtos simulados, caja, inventario y pedidos. La UI no tiene un `PaymentGateway` ni un cliente API remoto; `src/storage.ts` persiste en `localStorage` y documenta detección optimista, no bloqueo transaccional.
- Sus límites están registrados en `DEFECTOS-v1.0.md`: D-08 backend/autenticación real, D-09 concurrencia/sync multi-dispositivo, D-10 verificación externa de pagos, D-11 DIAN real y D-12 impresión física.
- No tocar `main`, no publicar ni incluir datos o credenciales reales. La rama actual se creó desde el HEAD indicado; no se copió ni fusionó código donante.

## Comparación de backends (no son decisiones de integración)

| Candidato | Hallazgo técnico | Decisión de hoy |
|---|---|---|
| `D:\core\core-comercial` — `main` @ `55c3997623f1e0e41b49529f124ebc2006917511` | Laravel 13; límites modulares Cashier/Core/CRM/Orders/Warehouse. Su checkout visible contiene rutas `/api/v1` de caja, pedidos e inventario y migraciones/API más recientes, pero el checkout tiene **64 archivos modificados/no rastreados**. La API `payment-result` recibe `authorized/rejected` del cliente autenticado; eso aún no es un webhook de proveedor. Pruebas de este estado sucio no ejecutadas. | **Mejor candidato arquitectónico provisional**, no aprobado para merge/port hasta preservar, fijar y probar exactamente esos cambios. Repositorio fuera de esta rama de escritura; no se alteró. |
| `D:\cash-platform` — `main` @ `d9c1f79606ee211166e2edf7029e1e24090cd12c` | Laravel/PostgreSQL; caja, movimientos, arqueo, auditoría y reportes. No ofrece el core de catálogo/ventas/pedidos. Pruebas documentadas históricamente; PHPUnit apunta a una DB PostgreSQL, no se ejecutó. | Donante acotado de caja, no backend integral. |
| `D:\ENVAX-OS\Minicrm` — `codex/erp-bridge-readonly-lab` @ `5b29d68fb542533c52bf5662975a9b64a74c004f` | Laravel/Sanctum y CRM/OMS; pruebas PHP 112/113, una discrepancia de excepción. Configuración legacy de bearer está habilitada por default y puede puentear controles de usuario/tenant. | Mantener CRM/ERP Bridge separado; no adoptarlo como core POS sin rediseñar auth. |
| `HOLAMIGO 15` | Node + SQLite, roles, auditoría, idempotencia y piloto local/LAN. | Reutilizar reglas/evidencia; no es la base Laravel/PostgreSQL propuesta. |

## Contrato observado en Core Comercial — pendiente de snapshot y verificación

Las rutas se leyeron en `D:\core\core-comercial\core-concept-test\routes\api.php` y sus controladores. Todas las agrupaciones usan middleware `auth` y `verified`; el frontend debe tratar 401/403/404/409/422 como fallas y **no** confirmar localmente un movimiento financiero cuando la API no responde. Las mutaciones documentan `Idempotency-Key`.

- `POST /api/v1/warehouse/products`, `GET /api/v1/warehouse/products/{sku}`, `GET /api/v1/warehouse/products/{product}/balance`, `POST /api/v1/warehouse/movements`.
- `POST /api/v1/cash/sessions/open`, `POST /api/v1/cash/sessions/{session}/movements`, `POST /api/v1/cash/movements/{movement}/reverse`, `POST /api/v1/cash/sessions/{session}/count`, `POST /api/v1/cash/counts/{count}/approve`.
- `POST /api/v1/orders` con `customer_id`, `lines[{product_id, quantity, unit_price}]`, `currency?`, `payment_required?`; `POST /api/v1/orders/{id}/confirm`, `/release`, `/cancel` y `/payment-result`.
- `/payment-result` valida `status=authorized|rejected` y `payment_reference`, requiere `orders.payment` y clave idempotente. El handler hace una transición financiera bajo organización/sede del usuario, pero en el estado visible no valida firma ni origen de un proveedor externo. **No conectar el POS a ese endpoint para autoacreditar pagos** hasta resolver el contrato de confianza.

Los cuerpos completos, esquema de sesión/token, respuestas y errores comunes aún deben formalizarse desde un snapshot limpio; la ruta actual de Core Comercial no equivale a OpenAPI aprobado.

## Pagos externos — regla de integración

El checkout ENVAX Pay / QR Libre (`envax-pay/chatgpt-p0-sync`, HEAD `7a976067d5c21e842820e98a8bb0b3f558633ad7`) observa notificaciones y publica observaciones/candidatos; no consulta el banco, no confirma fondos ni liquida ventas/caja. La rama local aparece limpia y siete commits por delante de su ref remoto cacheado. No se conectó a Supabase, no se llamó a bancos y no se leyeron secretos.

Flujo permitido hasta definir el contrato: POS crea/identifica intento idempotente → módulo externo puede devolver observación/candidato → titular autorizado verifica en la aplicación bancaria → backend registra una decisión autenticada/auditada. Solo la última decisión de backend puede cambiar el estado comercial; captura/observación no equivale a `authorized`.

Antes de habilitarlo, definir y probar: proveedor/URL exactos, identidad servicio-a-servicio o firma de webhook, tenant/sede, importe y moneda comparados con la orden, reference uniqueness, expiración/reintentos, replay protection, conciliación, reverso/devolución y comportamiento offline. Mantener el adaptador desacoplado para reemplazar el proveedor.

## Evidencia de ejecución local — 28 dic 2026

- Se preservó el checkout Core Comercial original en `D:\core\core-comercial`; sus cambios locales no se editaron ni se pusieron en stage. Para trabajar se creó `D:\ENVAX-OS\ENVAX-CORE-WORKTREE`, rama `integration/envax-pos-v1-worktree`, desde `55c3997623f1e0e41b49529f124ebc2006917511`. Los 65 archivos fuente/documentación/pruebas/configuración encontrados en los 64 cambios de estado Git se copiaron con SHA-256 verificado; dependencias/build preexistentes no se incluyeron en el commit de código.
- Commits locales Core: `30a77e0` (recuperación de 65 archivos), `6943d18` (conflicto de idempotencia en resultado de pago), `3167a2b` (permiso separado para verificación manual).
- Backend Core: `php artisan test` → **138 tests, 136 passed, 2 skipped, 513 assertions**. PHPUnit usa SQLite `:memory:`; no se probó PostgreSQL. El servidor Docker local no estuvo disponible.
- POS RC050: `npm test` → pasó la batería existente del motor y regresiones, incluidas invariantes de pagos mixtos y persistencia/recuperación local. Esos tests no son E2E ni prueban integración con servidor.
- El endpoint `payment-result` ya exige `orders.payment.verify` para registrar `authorized`; el permiso `orders.payment` solo puede registrar `rejected`. La etiqueta `authorized` acá representa verificación manual registrada por personal, NO autorización bancaria ni evidencia de QR Libre.
- No se ejecutó build, no hubo despliegue/push ni conexión a datos reales. No existe cliente API POS↔Core probado; POS sigue usando `localStorage`. Offline multi-dispositivo, PostgreSQL, pagos mixtos en backend y aceptación E2E siguen pendientes.

## Siguiente secuencia segura

1. Congelar/preservar los 64 cambios de Core Comercial con hashes y procedencia; no reset, stash, merge ni copiar archivos sin snapshot aprobado.
2. Obtener un commit reproducible o una worktree/snapshot aprobado del candidato. Ejecutar pruebas únicamente en DB temporal/in-memory y confirmar auth/tenant, atomicidad, idempotencia y dinero en unidades menores; registrar cada comando y resultado.
3. Publicar OpenAPI versionado desde el código probado, fijando autenticación, modelos y errores. En paralelo, acordar la interfaz mínima POS↔adaptador de observaciones sin marcar pagos como acreditados.
4. Implementar cliente frontend y pruebas contra servidor local aislado; luego flujos de venta/caja/pedido, concurrencia, rechazo y recuperación.
5. No liberar para dinero real, banca, DIAN o impresora física hasta contar con credenciales autorizadas, contrato externo, pruebas físicas y revisión de seguridad.

**Criterio de honestidad:** hasta completar los pasos 1–4, el resultado es POS v1.0 RC local más contrato de integración en preparación; no es ENVAX Core operativo ni integración de pago real.
