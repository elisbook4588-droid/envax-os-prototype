const assert=require('node:assert/strict');
const E=require('./core'),S=require('./sessions'),C=require('./cash-pro');
function setup(base=100000){const s=E.initial();C.init(s);S.open(s,base,'Ana');return s}
function unchanged(s,fn){const before=JSON.stringify(s);assert.throws(fn);assert.equal(JSON.stringify(s),before,'Operación fallida no debe modificar caja ni auditoría')}
{
 const s=setup();C.move(s,'out',10000,'Gasto','Papelería','COM-1');
 assert.equal(s.cash.total,-10000);assert.equal(s.cashOperations.length,1);
 C.move(s,'in',5000,'Otro ingreso','Reintegro','COM-2');
 assert.equal(s.cash.total,-5000);assert.equal(s.cashOperations.length,2);
 unchanged(s,()=>C.move(s,'out',100000,'Gasto','Excede saldo'));
 unchanged(s,()=>C.move(s,'in',0,'Otro ingreso','Cero'));
 unchanged(s,()=>C.move(s,'in',1,'Otro ingreso',' '));
 unchanged(s,()=>C.move(s,'out',1,'Otro ingreso','Dirección equivocada'));
}
{
 const s=setup(Number.MAX_SAFE_INTEGER-1);
 unchanged(s,()=>C.move(s,'in',2,'Otro ingreso','Desborde de base'));
 assert.equal(s.cash.total,0);
}
{
 const s=setup();s.cash.total=Number.MAX_SAFE_INTEGER-100000;
 unchanged(s,()=>C.move(s,'in',1,'Otro ingreso','Desborde total'));
}
{
 const s=setup();C.close(s,[1,0,0,0,0,0,0,0,0,0,0],'');
 unchanged(s,()=>C.move(s,'in',100,'Otro ingreso','Caja cerrada'));
}
console.log('cash-movement-integrity OK');
