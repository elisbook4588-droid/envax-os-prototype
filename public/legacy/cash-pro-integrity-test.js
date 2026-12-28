const assert=require('node:assert/strict');
const E=require('./core');const S=require('./sessions');const C=require('./cash-pro');
function setup(){const s=E.initial();C.init(s);S.open(s,100000,'Ana');S.select(s,'Caja externa');S.open(s,20000,'Luis');S.select(s,'Caja 1');return s}
{
 const s=setup();const before=JSON.stringify(s);assert.throws(()=>C.transfer(s,'Caja externa',100001,'No alcanza'));assert.equal(JSON.stringify(s),before,'Transferencia rechazada no puede alterar estado');
 C.transfer(s,'Caja externa',30000,'Traslado controlado');assert.equal(s.cash.total,-30000);assert.equal(s.registers['Caja externa'].cash.total,30000);assert.equal(s.cashOperations.length,1);
 S.select(s,'Caja externa');assert.equal(s.cash.base+s.cash.total,50000);S.select(s,'Caja 1');assert.equal(s.cash.base+s.cash.total,70000);
}
{
 const s=setup();S.select(s,'Caja externa');s.cash.total=Number.MAX_SAFE_INTEGER-20000;S.select(s,'Caja 1');const before=JSON.stringify(s);
 assert.throws(()=>C.transfer(s,'Caja externa',1,'Desbordamiento'),/excesivo/);assert.equal(JSON.stringify(s),before,'No se admite desbordamiento en caja destino');
}
{
 const s=setup();const before=JSON.stringify(s);assert.throws(()=>C.transfer(s,'Caja externa',1,' '),/Motivo/);assert.equal(JSON.stringify(s),before);
 assert.throws(()=>C.transfer(s,'Caja 1',1,'Igual caja'));assert.equal(JSON.stringify(s),before);
}
console.log('cash-pro-integrity OK');
