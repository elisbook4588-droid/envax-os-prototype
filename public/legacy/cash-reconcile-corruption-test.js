const assert=require('node:assert/strict');
const E=require('./core'),S=require('./sessions');require('./cash-pro');require('./payments');const T=require('./transaction');require('./pos-complete');const R=require('./cash-reconcile');
function setup(){const s=E.initial();S.open(s,50000,'Ana');E.add(s,1,1);const sale=T.checkout(s,[{method:'Efectivo',amount:4500}],'',false,5000);return {s,sale}}
for(const [label,corrupt] of [
 ['negative sale payment',({s,sale})=>{s.sales.find(x=>x.id===sale.id).payments[0].amount=-4500}],
 ['negative refund',({s})=>{(s.returns??=[]).push({sessionId:s.cash.sessionId,saleId:1,cash:-100})}],
 ['negative collection',({s})=>{(s.collections??=[]).push({sessionId:s.cash.sessionId,saleId:1,method:'Efectivo',amount:-100})}],
 ['invalid movement direction',({s})=>{(s.cashOperations??=[]).push({type:'movement',sessionId:s.cash.sessionId,id:'bad',kind:'oops',amount:100})}],
 ['negative transfer',({s})=>{(s.cashOperations??=[]).push({type:'transfer',sessionId:s.cash.sessionId,id:'bad',amount:-100})}],
 ['invalid cancellation',({s})=>{s.orderCancellations=[{sessionId:s.cash.sessionId,saleId:1,payments:[{method:'Efectivo',amount:-100}]}]}]
]){const context=setup();corrupt(context);const report=R.reconcile(context.s,context.s.cash.sessionId);assert.equal(report.ok,false,label);assert.ok(report.issues.some(x=>/inválid/.test(x)),label)}
console.log('cash reconciliation detects corrupted historical money and movement directions PASS');
