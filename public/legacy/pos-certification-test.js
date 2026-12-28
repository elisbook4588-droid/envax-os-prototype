// Pruebas adicionales de invariantes de caja/ventas: NO son pruebas E2E ni certificación comercial.
const assert=require('node:assert/strict');
const E=require('./core');const S=require('./sessions');require('./cash-pro');require('./payments');const T=require('./transaction');
let cases=0;function check(label,fn){fn();cases++;console.log('OK',label)}
function setup(){const s=E.initial();S.open(s,10000,'Ana');return s}
function unchanged(s,fn,pattern){const before=JSON.stringify(s);assert.throws(fn,pattern);assert.equal(JSON.stringify(s),before)}
check('venta en efectivo registra inventario, caja y cambio una sola vez',()=>{const s=setup();E.add(s,1,2);const sale=T.checkout(s,[{method:'Efectivo',amount:9000}],'',false,10000);assert.equal(sale.change,1000);assert.equal(s.products[0].stock,38);assert.equal(s.cash.total,9000);assert.equal(s.sales.length,1);assert.deepEqual(s.cart,{})});
check('transferencia sin acreditación rechazada sin mutar estado',()=>{const s=setup();E.add(s,1,1);unchanged(s,()=>T.checkout(s,[{method:'Nequi',amount:4500,reference:'N-1',verified:false}],'',false,0),/Acreditación/)});
check('referencia de pago repetida no produce segunda venta',()=>{const s=setup();E.add(s,1,1);T.checkout(s,[{method:'Nequi',amount:4500,reference:'N-1',verified:true}],'',false,0);E.add(s,1,1);unchanged(s,()=>T.checkout(s,[{method:'Nequi',amount:4500,reference:'n-1',verified:true}],'',false,0),/duplicada/);assert.equal(s.sales.length,1)});
check('crédito sin aprobación del propietario rechazado',()=>{const s=setup();E.add(s,1,1);unchanged(s,()=>T.checkout(s,[{method:'Crédito ENVAX',amount:4500}],'Cliente',false,0),/Crédito requiere/)});
check('crédito sin cliente rechazado aun con aprobación',()=>{const s=setup();E.add(s,1,1);unchanged(s,()=>T.checkout(s,[{method:'Crédito ENVAX',amount:4500}],'',true,0),/Crédito requiere/)});
check('mixto efectivo-transferencia-crédito concilia componentes',()=>{const s=setup();E.add(s,1,2);const sale=T.checkout(s,[{method:'Efectivo',amount:2000},{method:'Nequi',amount:3000,reference:'NX-2',verified:true},{method:'Crédito ENVAX',amount:4000}],'Cliente',true,3000);assert.equal(sale.change,1000);assert.equal(s.cash.total,2000);assert.equal(s.receivables[0].balance,4000);assert.equal(sale.bank,3000)});
check('pago incompleto no registra venta ni descuenta inventario',()=>{const s=setup();E.add(s,1,1);unchanged(s,()=>T.checkout(s,[{method:'Efectivo',amount:4000}],'',false,4000),/sumar el total/)});
check('pago superior al total no registra venta',()=>{const s=setup();E.add(s,1,1);unchanged(s,()=>T.checkout(s,[{method:'Efectivo',amount:5000}],'',false,5000),/sumar el total/)});
check('efectivo entregado inferior a lo cobrado no registra venta',()=>{const s=setup();E.add(s,1,1);unchanged(s,()=>T.checkout(s,[{method:'Efectivo',amount:4500}],'',false,4000),/Efectivo recibido/)});
check('venta con caja cerrada rechazada sin mutación',()=>{const s=setup();E.add(s,1,1);E.close(s,10000);unchanged(s,()=>T.checkout(s,[{method:'Efectivo',amount:4500}],'',false,4500),/Caja cerrada/)});
check('agotamiento de stock bloquea añadir producto',()=>{const s=setup();E.add(s,1,40);unchanged(s,()=>E.add(s,1,1),/Stock compartido insuficiente/)});
check('caja diferente no hereda el efectivo ni el carrito',()=>{const s=setup();E.add(s,1,1);S.select(s,'Caja 2');S.open(s,5000,'Luis');assert.deepEqual(s.cart,{});assert.equal(s.cash.base,5000);assert.equal(s.cash.total,0);S.select(s,'Caja 1');assert.equal(s.cart[1],1);assert.equal(s.cash.base,10000)});
check('relevo sin conteo exacto bloqueado',()=>{const s=setup();unchanged(s,()=>S.handoff(s,9999,'Luis'),/Diferencia/)});
check('relevo correcto mantiene caja y registra responsable',()=>{const s=setup();S.handoff(s,10000,'Luis');assert.equal(s.cash.operator,'Luis');assert.equal(s.events.at(-1).type,'cash.handoff')});
console.log(`POS certification invariants PASS (${cases} checks; no E2E)`);
