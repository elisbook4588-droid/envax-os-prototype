// Idempotencia de checkout y validacion estructural de respaldos.
const a = require('node:assert/strict');
const E = require('./core');
const S = require('./sessions');
require('./cash-pro');
require('./payments');
const T = require('./transaction');
require('./pos-complete');
require('./pos-integrated');
require('./pos-safety');
const F = globalThis.PosSafety;
const P = globalThis.PosIntegrated;

// 1. Reintento con la misma clave no duplica venta, stock, caja ni evento.
{
  const s = E.initial();
  S.open(s, 10000, 'Ana');
  E.add(s, 1, 1);
  const beforeStock = s.products[0].stock;
  const first = T.checkout(s, [{method: 'Efectivo', amount: 4500}], 'Cliente', false, 5000, 'op-venta-1');
  const snapshot = JSON.stringify(s);
  const retry = T.checkout(s, [{method: 'Efectivo', amount: 4500}], 'Cliente', false, 5000, 'op-venta-1');
  a.equal(retry.id, first.id);
  a.equal(s.sales.length, 1);
  a.equal(s.products[0].stock, beforeStock - 1);
  a.equal(s.cash.total, 4500);
  a.equal(JSON.stringify(s), snapshot, 'El reintento idempotente no debe mutar el estado');
  // Misma clave con otra operacion debe rechazarse.
  E.add(s, 1, 1);
  const beforeMismatch = JSON.stringify(s);
  a.throws(
    () => T.checkout(s, [{method: 'Efectivo', amount: 4500}], 'Otro cliente', false, 5000, 'op-venta-1'),
    /idempotencia/i,
  );
  a.equal(JSON.stringify(s), beforeMismatch);
  a.equal(s.sales.length, 1);
  // Clave distinta permite una nueva venta.
  const second = T.checkout(s, [{method: 'Efectivo', amount: 4500}], 'Cliente', false, 4500, 'op-venta-2');
  a.notEqual(second.id, first.id);
  a.equal(s.sales.length, 2);
}

// 2. Reintento idempotente en pedido (liquidacion) y claves invalidas.
{
  const s = E.initial();
  S.open(s, 10000, 'Ana');
  const o = P.create(s, 'Cliente', 'Web', [{id: 1, qty: 1}], false);
  const first = P.settle(s, o.id, [{method: 'Efectivo', amount: 4500}], false, 4500, 'op-pedido-1');
  const snap = JSON.stringify(s);
  a.throws(() => P.settle(s, o.id, [{method: 'Efectivo', amount: 4500}], false, 4500, 'op-pedido-1'), /liquidable/);
  a.equal(JSON.stringify(s), snap);
  a.equal(s.sales.length, 1);
  a.equal(first.orderId, o.id);
  const s2 = E.initial();
  S.open(s2, 10000, 'Ana');
  E.add(s2, 1, 1);
  a.throws(() => T.checkout(s2, [{method: 'Efectivo', amount: 4500}], '', false, 4500, 'x'.repeat(121)), /idempotencia/i);
}

// 3. Respaldo con estructuras corruptas se rechaza sin tocar el estado.
{
  const s = E.initial();
  S.open(s, 10000, 'Ana');
  const good = F.backup(s);
  a.deepEqual(F.restore(good).products.length, s.products.length);
  const base = JSON.parse(JSON.stringify(s));
  const broken = (mutate) => {
    const copy = JSON.parse(JSON.stringify(base));
    mutate(copy);
    return JSON.stringify({format: 'envax-pos-backup', version: 1, state: copy});
  };
  a.throws(() => F.restore(broken((x) => (x.cash.base = -1))), /Respaldo inválido/);
  a.throws(() => F.restore(broken((x) => (x.cash.base = 1.5))), /Respaldo inválido/);
  a.throws(() => F.restore(broken((x) => (x.cash.closed = 'no'))), /Respaldo inválido/);
  a.throws(() => F.restore(broken((x) => delete x.sessions)), /Respaldo inválido/);
  a.throws(() => F.restore(broken((x) => (x.activeRegister = 'Caja 9'))), /Respaldo inválido/);
  a.throws(() => F.restore(broken((x) => (x.posOrders = {}))), /Respaldo inválido/);
  a.throws(() => F.restore(broken((x) => (x.cart = {'1': 0}))), /Respaldo inválido/);
  a.throws(() => F.restore(broken((x) => (x.cart = {'1': 1.5}))), /Respaldo inválido/);
  a.equal(s.sales.length, 0);
}

console.log('Idempotencia de checkout y validacion de respaldo PASS');
