const assert=require('node:assert/strict');const E=require('./core'),S=require('./sessions'),C=require('./cash-pro');require('./payments');require('./transaction');require('./pos-complete');const R=require('./cash-reconcile');
const s=E.initial();C.init(s);S.open(s,10000,'Ana');
const q=Array(11).fill(0);q[3]=1; // 10000 in the standard denominations
const expected=s.cash.base+s.cash.total;
// Exercise closed sessions without depending on denominations of a physical drawer.
s.cash.closed=true;s.cash.count=expected;
let r=R.reconcile(s,s.cash.sessionId);assert.equal(r.ok,true);assert.equal(r.physicalDifference,0);
s.cash.count=expected-500;r=R.reconcile(s,s.cash.sessionId);assert.equal(r.ok,false);assert.equal(r.physicalDifference,-500);assert.match(r.issues.join(' '),/Diferencia de efectivo físico/);
delete s.cash.count;r=R.reconcile(s,s.cash.sessionId);assert.equal(r.ok,false);assert.equal(r.physicalDifference,null);assert.match(r.issues.join(' '),/Conteo físico/);
s.cash.closed=false;r=R.reconcile(s,s.cash.sessionId);assert.equal(r.physicalDifference,null);assert.equal(r.ok,true);
console.log('cash reconcile closed-count integrity OK');
