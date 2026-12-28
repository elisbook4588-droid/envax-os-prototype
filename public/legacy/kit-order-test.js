// Kits en pedidos: reserva por componentes, competencia con stock individual,
// snapshot historico, valoracion de costo y devolucion/cancelacion.
const a = require('node:assert/strict');
const E = require('./core');
const S = require('./sessions');
require('./cash-pro');
require('./payments');
const T = require('./transaction');
require('./pos-complete');
require('./pos-integrated');
require('./pos-safety');
require('./costs');
const P = globalThis.PosIntegrated;
const F = globalThis.PosSafety;
const C = globalThis.PosComplete;

function fresh() {
  const s = E.initial();
  E.saveProduct(s, {id: 4, name: 'Combo', price: 10000, kit: [{id: 1, qty: 2}, {id: 2, qty: 1}]});
  S.open(s, 100000, 'Ana');
  return s;
}

// 1. Pedido de kit compite con componente individual por el mismo stock.
{
  const s = fresh();
  const before = JSON.stringify(s);
  a.throws(() => P.create(s, 'Cliente', 'WhatsApp', [{id: 4, qty: 25}], false), /Faltante/);
  a.equal(JSON.stringify(s), before, 'Reserva rechazada no debe mutar el estado');
  const o = P.create(s, 'Cliente', 'WhatsApp', [{id: 4, qty: 25}, {id: 1, qty: 10}], true);
  // 25 kits piden 50 unidades de p1 y 25 de p2; solo hay 40 y 20 -> primero 20 kits, luego 0 componentes p1.
  a.deepEqual(o.lines.map((l) => l.qty), [20, 0]);
  a.equal(s.products[0].stock, 0);
  a.equal(s.products[1].stock, 0);
  const kitLine = F.inventory(s).find((x) => x.id === 4);
  a.equal(kitLine.reserved, 20);
  a.equal(kitLine.available, 0);
  a.equal(kitLine.physical, 20);
  a.equal(F.inventory(s).find((x) => x.id === 1).reserved, 40);
  P.cancel(s, o.id);
  a.equal(s.products[0].stock, 40);
  a.equal(s.products[1].stock, 20);
  a.equal(F.inventory(s).find((x) => x.id === 4).reserved, 0);
}

// 2. Pedido de kit: reserva, liquidacion, avance, costo y devolucion parcial.
{
  const s = fresh();
  s.costTracking = true;
  s.products[0].stock = 0;
  s.products[1].stock = 0;
  globalThis.PosCosts.receive(s, 1, 40, 80000, 'RC-1'); // costo 2000/u
  globalThis.PosCosts.receive(s, 2, 20, 60000, 'RC-2'); // costo 3000/u
  const o = P.create(s, 'Cliente', 'Web', [{id: 4, qty: 5}, {id: 1, qty: 2}], true);
  // 5 kits consumen 10 de p1 y 5 de p2; luego 2 unidades individuales de p1.
  a.deepEqual(o.lines.map((l) => l.qty), [5, 2]);
  a.equal(o.lines[0].kitSnapshot.length, 2);
  a.equal(s.products[0].stock, 28);
  a.equal(s.products[1].stock, 15);
  const total = o.lines.reduce((n, l) => n + l.qty * l.price, 0);
  const sale = P.settle(s, o.id, [{method: 'Efectivo', amount: total}], false, total);
  // Costo: 5 kits * (2*2000 + 1*3000) = 35000; 2 unidades * 2000 = 4000.
  a.equal(sale.lines.find((l) => l.id === 4).costTotal, 35000);
  a.equal(sale.lines.find((l) => l.id === 1).costTotal, 4000);
  a.equal(sale.costTotal, 39000);
  a.equal(s.products[0].costUnits, 28);
  a.equal(s.products[0].costValue, 56000);
  a.equal(s.products[1].costUnits, 15);
  a.equal(s.products[1].costValue, 45000);

  for (let i = 0; i < 4; i++) P.advance(s, o.id);
  a.equal(s.posOrders[0].status, 'Entregado');
  const ret = C.refund(s, sale.id, 4, 2, 'Devolucion parcial', {method: 'Efectivo'});
  a.equal(ret.amount, 20000);
  a.equal(ret.costRestored, 14000);
  a.equal(s.products[0].stock, 32);
  a.equal(s.products[1].stock, 17);
  a.equal(s.products[0].costUnits, 32);
  a.equal(s.products[0].costValue, 64000);
  a.equal(s.products[1].costUnits, 17);
  a.equal(s.products[1].costValue, 51000);
  a.equal(F.inventory(s).find((x) => x.id === 4).available, 16);
}

// 3. Cancelacion de pedido pagado con kit restaura stock y costo.
{
  const s = fresh();
  s.costTracking = true;
  s.products[0].stock = 0;
  s.products[1].stock = 0;
  globalThis.PosCosts.receive(s, 1, 10, 20000, 'K-1');
  globalThis.PosCosts.receive(s, 2, 10, 10000, 'K-2');
  const o = P.create(s, 'Cliente', 'Mostrador', [{id: 4, qty: 2}], false);
  const sale = P.settle(s, o.id, [{method: 'Efectivo', amount: 20000}], false, 20000);
  a.equal(sale.costTotal, 10000);
  a.equal(s.products[0].costUnits, 6);
  a.equal(s.products[1].costUnits, 8);
  P.cancelPaid(s, o.id, 'Cliente desiste', [{method: 'Efectivo', amount: 20000}]);
  a.equal(s.products[0].stock, 10);
  a.equal(s.products[1].stock, 10);
  a.equal(s.products[0].costUnits, 10);
  a.equal(s.products[0].costValue, 20000);
  a.equal(s.products[1].costUnits, 10);
  a.equal(s.products[1].costValue, 10000);
}

// 4. Kit con componente sin valoracion: no se inventa costo ni se altera valoracion.
{
  const s = fresh();
  s.costTracking = true;
  s.products[0].stock = 0;
  s.products[1].stock = 5; // componente 2 con stock inicial sin valoracion
  globalThis.PosCosts.receive(s, 1, 10, 20000, 'U-1');
  const o = P.create(s, 'Cliente', 'Web', [{id: 4, qty: 1}], false);
  const sale = P.settle(s, o.id, [{method: 'Efectivo', amount: 10000}], false, 10000);
  a.equal(sale.lines[0].costTotal, null);
  a.equal(sale.costTotal, null);
  a.equal(s.products[0].costUnits, 10);
  a.equal(s.products[0].costValue, 20000);
  for (let i = 0; i < 3; i++) P.advance(s, o.id);
  const ret = C.refund(s, sale.id, 4, 1, 'Retorno sin costo', {method: 'Efectivo'});
  a.equal(ret.costRestored, null);
}

console.log('Kit en pedidos, valoracion y devolucion PASS');
