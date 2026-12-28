const a=require('node:assert/strict'),E=require('./core');
const near=Number.MAX_SAFE_INTEGER;
function snapshot(s){return JSON.stringify(s)}
function check(label,setup,action){const s=E.initial();setup(s);const before=snapshot(s);a.throws(()=>action(s),/excesivo|inválido/);a.equal(snapshot(s),before,label+' must be atomic')}
check('cash sale overflow',s=>{E.open(s,near-100);E.add(s,1,1)},s=>E.sell(s,4500));
check('mixed sale overflow',s=>{E.open(s,near-100);E.add(s,1,1)},s=>E.pay(s,4500,0,'',false));
check('close overflow',s=>{E.open(s,near);s.cash.total=100},s=>E.close(s,0));
check('cash movement overflow',s=>{E.open(s,near-100)},s=>E.move(s,'in',4500,'Ingreso'));
const good=E.initial();E.open(good,1000);E.add(good,1,1);E.sell(good,4500);a.equal(good.cash.total,4500);
console.log('core safe-money and atomicity PASS');
