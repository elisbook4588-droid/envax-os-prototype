# v0.23 — Integridad operativa
- Inventario físico estimado incluye pedidos liquidados pendientes de despacho, separados de reservas sin liquidar.
- Se rechazan cantidades fraccionarias en carrito.
- Se bloquean devoluciones ordinarias de pedidos pagados sin despacho para evitar duplicar existencias; cancelación controlada de estos pedidos aún pendiente.
- Interfaz de inventario muestra las cuatro magnitudes.
- 19 suites Node aprobadas; no se ha compilado ni probado React en navegador en esta intervención.
- No publicado. Sin cambios a seguridad real, sincronización, DIAN ni acreditación bancaria.
