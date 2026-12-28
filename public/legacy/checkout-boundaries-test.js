const assert=require('node:assert/strict');
const E=require('./core');const S=require('./sessions');require('./cash-pro');require('./payments');const T=require('./transaction');
let passed=0;
function scenario(label,fn){fn();passed++;console.log('PASS '+label)}
function fresh(){const s=E.initial();S.open(s,10000,'Ana');E.add(s,1,1);return s}
function rejectedAtomically(label,parts,customer='',approved=false,received=0){scenario(label,()=>{const s=fresh(),before=JSON.stringify(s);assert.throws(()=>T.checkout(s,parts,customer,approved,received));assert.equal(JSON.stringify(s),before)})}
rejectedAtomically('Transferencia sin acreditacion simulada',[{method:'Nequi',amount:5000,reference:'N1'}]);
rejectedAtomically('Transferencia sin referencia',[{method:'Nequi',amount:5000,verified:true}]);
rejectedAtomically('Transferencia duplicada en mismo pago mixto',[{method:'Nequi',amount:2500,reference:'N1',verified:true},{method:'Daviplata',amount:2500,reference:'n1',verified:true}]);
rejectedAtomically('Credito sin autorizacion',[{method:'Crédito ENVAX',amount:5000}],'C1');
rejectedAtomically('Credito sin cliente',[{method:'Crédito ENVAX',amount:5000}],'',true);
rejectedAtomically('Efectivo recibido insuficiente',[{method:'Efectivo',amount:5000}],'',false,4999);
rejectedAtomically('Efectivo recibido incompatible con pago digital',[{method:'Nequi',amount:5000,reference:'N1',verified:true}],'',false,1);
rejectedAtomically('Importe fraccionario',[{method:'Efectivo',amount:5000.5}],'',false,5001);
scenario('Venta valida descuenta inventario una sola vez',()=>{const s=fresh(),before=s.products[0].stock;const amount=E.pricedCart(s,'').total;const v=T.checkout(s,[{method:'Efectivo',amount}],'',false,amount+1000);assert.equal(v.change,1000);assert.equal(s.products[0].stock,before-1);assert.equal(s.sales.length,1);assert.equal(s.cash.total,amount)});
console.log('checkout-boundaries '+passed+' PASS');
