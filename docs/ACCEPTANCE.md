# Matriz de aceptación (ejecutar y registrar PASS/FAIL/BLOCKED)
| ID | Escenario | Resultado requerido |
|---|---|---|
| A01 | Abrir caja con base y operador | sesión única; base inmutable |
| A02 | Relevo con conteo y diferencia | responsable y justificación |
| A03 | Venta efectivo y cambio | stock, venta y caja consistentes |
| A04 | Nequi/Daviplata/Bancolombia/QR/llave/tarjetas | referencia y acreditación; simulación explícita |
| A05 | Pago mixto y crédito parcial | suma exacta, crédito autorizado |
| A06 | Foto sin acreditación, duplicado | no liberar ni duplicar cobro |
| A07 | Carrito suspendido y recuperación | revalidar stock |
| A08 | Pedido WhatsApp/web/mostrador | origen, reserva, responsable |
| A09 | Faltantes 20 solicitados/8 disponibles | acuerdo explícito, sin sobreventa |
| A10 | Pago y despacho | físico/reservado/pagado/disponible consistentes |
| A11 | Cancelación pagada antes despacho | reversión dinero/crédito/stock una sola vez |
| A12 | Devolución parcial/total | límites, reembolso y trazabilidad |
| A13 | Gastos, nómina, proveedor, abonos, traslados | caja origen/destino y soporte |
| A14 | Domicilio | cargo/costo/anticipo/responsable separados |
| A15 | Arqueo por denominaciones, X/Z | esperado, contado, diferencia, cierre |
| A16 | Dos cajas, dos operadores | atribución y cierres independientes |
| A17 | Recarga, corte de red, recuperación | no perder ni duplicar operaciones |
| A18 | Respaldo inválido y restauración | rechazo sin sobrescribir datos |
| A19 | Descuentos, promociones, códigos | reglas y precio trazable |
| A20 | Ticket y reimpresión | no fiscal explícito, sin nueva venta |
| A21 | Roles y autorización | simulación identificada; backend real pendiente |
| A22 | PC/tableta/móvil | navegación y flujos sin desbordamiento |
| A23 | Build y Pages | assets/rutas correctos, sin errores críticos |
| A24 | DIAN/bancos/impresoras físicas/sync real | marcar externo hasta validación real |
No usar pruebas de motor como sustituto de pruebas de interfaz. Ejecutar jornada completa con datos ficticios y evidencias.
