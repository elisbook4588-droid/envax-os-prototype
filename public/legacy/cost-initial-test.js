// Valoracion explicita de inventario inicial y recepcion con costo promedio.
const a = require('node:assert/strict');
const E = require('./core');
require('./pos-safety');
require('./costs');
const C = globalThis.PosCosts;
const s = E.initial(); // producto 1: stock 40 sin valoracion

// No se puede recibir mercancia valorada mientras exista inventario inicial sin valorar.
const before = JSON.stringify(s);
a.throws(() => C.receive(s, 1, 10, 20000, 'R1'), /sin valoraci/);
a.equal(JSON.stringify(s), before);
// La valoracion inicial debe ser explicita, positiva, con referencia unica.
a.throws(() => C.valueInitial(s, 1, 0, 'INI-1'), /Valoración inicial inválida/);
a.throws(() => C.valueInitial(s, 1, 100.5, 'INI-1'), /Valoración inicial inválida/);
a.throws(() => C.valueInitial(s, 1, 1000, ''), /Valoración inicial inválida/);
C.valueInitial(s, 1, 80000, 'INI-1'); // 40 u. a 2000/u declaradas por el usuario
a.equal(s.products[0].costUnits, 40);
a.equal(s.products[0].costValue, 80000);
a.throws(() => C.valueInitial(s, 1, 50000, 'INI-2'), /ya tiene valoración/);
a.throws(() => C.valueInitial(s, 1, 50000, 'INI-1'), /duplicada|ya tiene/);
C.receive(s, 1, 10, 26000, 'REC-1'); // promedio: (80000+26000)/50 = 2120
a.equal(s.products[0].costUnits, 50);
a.equal(s.products[0].costValue, 106000);
a.throws(() => C.receive(s, 1, 1, 1000, 'REC-1'), /Recepción duplicada/);
// Producto sin stock fisico no admite valoracion inicial.
E.saveProduct(s, {id: 9, name: 'Producto nuevo', price: 1000});
a.throws(() => C.valueInitial(s, 9, 5000, 'INI-3'), /Sin inventario físico/);
console.log('Valoracion inicial y recepcion con costo promedio PASS');
