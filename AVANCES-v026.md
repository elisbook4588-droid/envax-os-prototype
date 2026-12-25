# v0.26 — Base visual y CI
- Tokens CSS de marca, foco visible, controles de 44 px, navegación por teclado y tabla de inventario desplazable.
- Enlace de salto al contenido y ajustes de pantalla estrecha.
- CI en pull requests hacia main; despliegue reservado a main. No se ha ejecutado en GitHub.
- Caché PWA y versión actualizadas. Sin validación de navegador.
- npm test: exit 0, 20 suites de regresión y paridad de motores.
- npm run build: exit 2, React y tipos ausentes; no hay dist validado.
- No se cambió la persistencia ni se añadieron dependencias. Tailwind/shadcn e IndexedDB siguen pendientes.
