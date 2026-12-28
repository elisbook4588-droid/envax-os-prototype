# Puertas de aceptación (pendientes de ejecución en navegador)

> **Resultado v1.0 RC1 (2026-12-28)**: ejecución y estado por puerta en [`ACEPTACION-v1.0.md`](./ACEPTACION-v1.0.md). Evidencia en `evidencia/`. Se listan abajo las puertas originales sin modificar.

- Abrir caja, base inmutable, relevo contado, cierre por denominaciones, diferencia justificada, informe X/Z.
- Buscar por código, marca, atributos; variantes y presentaciones comparten inventario; cantidades y precio por volumen; acuerdo > lista > general; promoción; carrito suspendido y recuperación.
- Cliente empresa/persona, datos fiscales, crédito autorizado por propietario, abonos y devolución parcial.
- Efectivo con cambio, tarjeta, QR, llave, Nequi, Daviplata, Bancolombia, mixto; referencia duplicada rechazada; foto no acredita; falla de cobro no pierde carrito.
- Pedido 20 con 8 disponibles: parcial autorizado, reserva, cobro, preparación, despacho, entrega; cancelación antes/después de pago; no doble descuento. Encargo con plazo explícito y domicilio separado de costo.
- Kit y componente individual compiten por stock; snapshot histórico; costo y devolución; recepción duplicada rechazada; costo desconocido no se inventa.
- Gastos con soporte, proveedor no es gasto duplicado, traslado entre cajas, conciliación por sesión y diferencia física separada.
- Comprobante y remisión internos idempotentes; formato 80 mm/carta; cola y reintentos; solicitud fiscal no equivale a factura DIAN; rechazo y contingencia no falsifican aceptación.
- Restaurar respaldo con confirmación; corrupción no borra datos; conflicto de pestañas; recarga; offline tras instalación; sin duplicar ventas al reintentar.
- PC/tableta/móvil: sin desbordes, modales con foco, Escape, teclado, lector de pantalla básico; sin errores consola.
- Verificar cada escenario con resultado PASS/FAIL, evidencia y limitación. Separar pruebas locales de producción (DIAN, banco, POS-90, HP, servidor, sincronización).
