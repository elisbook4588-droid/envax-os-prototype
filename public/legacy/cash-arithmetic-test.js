const assert=require('node:assert/strict');
const E=require('./core');const S=require('./sessions');const C=require('./cash-pro');
function setup(){const s=E.initial();C.init(s);S.open(s,100000,'Ana');S.select(s,'Caja externa');S.open(s,20000,'Luis');S.select(s,'Caja 1');return s}
{
 const s=setup();const before=JSON.stringify(s);const q=Array(11).fill(0);q[0]=Number.MAX_SAFE_INTEGER;
 assert.throws(()=>C.count(q),/excesivo/i);assert.equal(JSON.stringify(s),before);
}
{
 const s=setup();s.cash.total=Number.MAX_SAFE_INTEGER;const before=JSON.stringify(s);
 assert.throws(()=>C.close(s,Array(11).fill(0),'justificada'),/excesivo/i);
 assert.equal(JSON.stringify(s),before,'Cierre inválido no debe mutar caja');
 assert.throws(()=>C.transfer(s,'Caja externa',1,'traslado'),/excesivo/i);
 assert.equal(JSON.stringify(s),before,'Traslado inválido no debe mutar ninguna caja');
}
{
 const s=setup();const q=Array(11).fill(0);q[1]=1;
 assert.throws(()=>C.close(s,q,''),/Justifique/);
 assert.equal(s.cash.closed,false);
 const closed=C.close(s,q,'Diferencia documentada');assert.equal(closed.difference,-50000);
 assert.equal(C.report(s).type,'Z');
}
console.log('cash-arithmetic OK');
