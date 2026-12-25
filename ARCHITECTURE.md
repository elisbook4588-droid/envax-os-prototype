# ENVAX OS — Arquitectura Técnica (`v0.26`)

## Visión general

ENVAX OS es un prototipo evolutivo de ERP modular enfocado en operación real de caja, punto de venta (POS), pagos mixtos, pedidos con reserva, control de inventario y continuidad offline en el navegador.

- **Frontend actual**: React 19 + TypeScript 5.7 (strict) + Vite 6 (`base: './'`), sin backend remoto ni serverless.
- **Publicación actual**: GitHub Pages (demo estática con datos ficticios, únicamente vía GitHub Actions).
- **Backend objetivo futuro**: Laravel + PostgreSQL (fuera de alcance del prototipo público).

## Capas y separación de responsabilidades

```text
src/
├── main.tsx              # Shell React, navegación, POS principal, registro SW y recuperación ante error
├── cash-desk.tsx         # Tesorería, movimientos, traslados, arqueo por denominación, abonos, devoluciones, X/Z
├── order-desk.tsx        # Pedidos (reserva, faltantes, liquidación, cancelación pagada) e historial de tickets
├── safety-desk.tsx       # Proyección de inventario, exportación de respaldo JSON y auditoría local
├── storage.ts            # Límite de persistencia (createLocalRepository) sobre localStorage validado
├── style.css / design.css# Estilos responsivos + tokens de marca + accesibilidad (foco, 44px, reduced-motion)
└── engine/               # Copia sincronizada automáticamente desde public/legacy/ (NO editar a mano)
    ├── core.js           # Estado base, carrito, apertura/cierre, efectivo y validaciones de enteros seguros
    ├── sessions.js       # Multicaja (Caja 1, Caja 2, Caja externa), operadores y relevos
    ├── cash-pro.js       # Movimientos clasificados, traslados, arqueo por denominaciones, informes X/Z
    ├── payments.js       # 9 medios de pago, pagos mixtos, referencias únicas (incl. abonos/devoluciones)
    ├── transaction.js    # Clonado transaccional (rollback implícito si falla validación)
    ├── pos-complete.js   # Sincronización de sesión, abonos y devoluciones con reglas de pedido
    ├── pos-integrated.js # Pedidos POS, faltantes, carritos suspendidos, cancelación pagada
    └── pos-safety.js     # Proyección físico/reservado/pagado/disponible, validación y formato de respaldo
```

## Fuente canónica de motores (`public/legacy/`)

- `public/legacy/` contiene los módulos históricos v0.15 + evoluciones de dominio (`core.js`, `payments.js`, `transaction.js`, `pos-complete.js`, `pos-integrated.js`, `pos-safety.js`) y la UI heredada accesible vía `iframe` ("Módulos anteriores").
- Antes de `npm run dev` y `npm run build`, `scripts/sync-engine.cjs` copia los 8 motores canónicos hacia `src/engine/`.
- En `npm test`, `scripts/check-engine.cjs` verifica igualdad byte a byte entre `src/engine/*.js` y `public/legacy/*.js`.
- **Regla de oro**: nunca edites `src/engine/*.js` directamente; editá `public/legacy/*.js` y ejecutá `node scripts/sync-engine.cjs`.

## Persistencia y recuperación

- `src/storage.ts` encapsula `localStorage` bajo la clave heredada `envax-lab-v02` (conservada para compatibilidad con sesiones previas).
- Cada lectura y escritura pasa por `PosSafety.validate`. Si el JSON almacenado es inválido o está corrupto, **no se borra ni reinicializa silenciosamente**: `src/main.tsx` muestra una pantalla de recuperación con descarga directa del contenido crudo (`envax-recuperacion.txt`).
- **Pendiente evolutivo (P1)**: migrar el adaptador de `src/storage.ts` a IndexedDB con versionado de esquema y bloqueo multi-pestaña.

## Estrategia Offline y PWA

- `public/manifest.webmanifest` define identidad instalable con rutas relativas (`start_url: "./"`, `scope: "./"`).
- `public/sw.js` (`CACHE = 'envax-v026'`) cachea el shell `index.html`, los `.js`/`.css` referenciados y el manifest durante `install`, elimina cachés `envax-*` anteriores en `activate`, aplica *network-first* con respaldo de caché para navegaciones y *cache-first* con llenado dinámico para recursos del mismo origen.
- El registro del Service Worker ocurre únicamente en producción (`import.meta.env.PROD`).

## Límites de seguridad y simulación

- No hay autenticación real, servidor ni conexión bancaria/DIAN.
- Pagos digitales, acreditaciones, autorizaciones de crédito/propietario, cancelaciones y devoluciones bancarias están explícitamente marcados como **simulación local**.
- GitHub Pages es público: **prohibido** cargar credenciales, tokens o datos comerciales reales.
