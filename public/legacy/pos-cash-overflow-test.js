const a=require('node:assert/strict');
const E=require('./core'), S=require('./sessions');
require('./cash-pro');require('./payments');const T=require('./transaction');require('./pos-complete');const P=globalThis.PosComplete;
const max=Number.MAX_SAFE_INTEGER;
function state(){const s=E.initial();S.open(s,0,'Ana');return s}
function unchanged(s,action){const before=JSON.stringify(s);a.throws(action,/excesivo/);a.equal(JSON.stringify(s),before)}
// An otherwise valid cash sale must not silently corrupt an existing cash balance.
{const s=state();s.cash.total=max-100;E.add(s,1,1);unchanged(s,()=>T.checkout(s,[{method:'Efectivo',amount:4500}],'',false,4500));}
// Credit collection must not overflow the current register balance.
{const s=state();E.add(s,1,1);T.checkout(s,[{method:'Crédito ENVAX',amount:4500}],'Cliente',true,0);s.cash.total=max-10;unchanged(s,()=>P.collect(s,1,{method:'Efectivo',amount:4500}));}
// Existing legal cash collections remain valid and accounted for.
{const s=state();E.add(s,1,1);T.checkout(s,[{method:'Crédito ENVAX',amount:4500}],'Cliente',true,0);P.collect(s,1,{method:'Efectivo',amount:4500});a.equal(s.cash.total,4500);a.equal(s.receivables[0].balance,0);}
console.log('POS cash overflow safeguards PASS');
