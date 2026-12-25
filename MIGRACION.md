# v0.16 — etapa inicial
Contenedor React/TypeScript/Vite con aplicación v0.15 intacta en iframe del mismo origen. No es una migración de módulos a React todavía. Datos y reglas siguen siendo los de v0.15. Workflow Pages preparado, no instalado en GitHub; seleccionar Actions como fuente de Pages. npm install, npm test, npm run build. Dependencias y compilación pendientes de verificación. No usar datos reales. Los siguientes pasos son extraer componentes POS y caja, sustituir persistencia y unificar transacciones. No hay Tailwind, shadcn, IndexedDB ni PWA implementados aún.

## v0.17
Interfaz React nativa inicial de catálogo, carrito, efectivo y caja básica. Los módulos avanzados siguen en legacy. Persistencia local compartida; no usar simultáneamente en varias pestañas. 12 suites legacy aprobadas. Build bloqueado por dependencias ausentes; interfaz no verificada en navegador. No apto para producción. Falta unificar motores y sesiones; la caja básica no sustituye caja avanzada.
