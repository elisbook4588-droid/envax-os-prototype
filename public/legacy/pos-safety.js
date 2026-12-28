(function(g){
const money=n=>Number.isSafeInteger(n)&&n>=0;

function inventory(s){
  const E=g.Envax;
  const reserved=new Map(),paidPending=new Map(),kitReserved=new Map(),kitPaidPending=new Map();
  for(const o of s.posOrders||[]){
    const isReserved=o.status==='Reservado';
    const isPaidPending=['Pagado','Preparando','Preparado'].includes(o.status);
    if(!isReserved&&!isPaidPending)continue;
    const target=isReserved?reserved:paidPending;
    for(const [id,n] of E.demand(s,o.lines))target.set(id,(target.get(id)||0)+n);
    for(const l of o.lines){
      const p=s.products.find(x=>x.id===l.id);
      if(!p?.kit||!l.qty)continue;
      const kitTarget=isReserved?kitReserved:kitPaidPending;
      kitTarget.set(p.id,(kitTarget.get(p.id)||0)+l.qty);
    }
  }
  return s.products.filter(p=>p.stockRoot==null).map(p=>{
    if(p.kit){
      const r=kitReserved.get(p.id)||0;
      const pd=kitPaidPending.get(p.id)||0;
      const available=E.available(s,p.id);
      return {...p,available,reserved:r,paidPending:pd,physical:available+r+pd};
    }
    const r=reserved.get(p.id)||0;
    const pd=paidPending.get(p.id)||0;
    return {...p,available:p.stock,reserved:r,paidPending:pd,physical:p.stock+r+pd};
  });
}

function validate(s){
  if(!s||typeof s!=='object'||Array.isArray(s))throw Error('Respaldo inválido');
  if(!Array.isArray(s.products)||!Array.isArray(s.sales)||!Array.isArray(s.events))throw Error('Respaldo inválido');
  if(!s.cart||typeof s.cart!=='object'||Array.isArray(s.cart))throw Error('Respaldo inválido');
  for(const k of ['posOrders','sessions','cashOperations','returns','collections','receivables','approvals','documents','printJobs','fiscalJobs','customers','parked','costReceipts','orderCancellations','registers','demoUsers']){
    if(s[k]!==undefined&&(s[k]===null||typeof s[k]!=='object'))throw Error('Respaldo inválido: '+k);
  }
  for(const k of ['posOrders','sessions','cashOperations','returns','collections','receivables','approvals','documents','printJobs','fiscalJobs','customers','parked','costReceipts','orderCancellations','demoUsers']){
    if(s[k]!==undefined&&!Array.isArray(s[k]))throw Error('Respaldo inválido: '+k);
  }
  if(s.cash!==null&&s.cash!==undefined){
    if(typeof s.cash!=='object'||Array.isArray(s.cash))throw Error('Respaldo inválido');
    if(!money(s.cash.base)||!Number.isSafeInteger(s.cash.total)||typeof s.cash.closed!=='boolean')throw Error('Respaldo inválido');
    if(s.cash.sessionId!==undefined&&(!Number.isSafeInteger(s.cash.sessionId)||s.cash.sessionId<1))throw Error('Respaldo inválido');
  }
  if(s.registers!==undefined){
    if(typeof s.registers!=='object'||Array.isArray(s.registers))throw Error('Respaldo inválido');
    if(!Array.isArray(s.sessions))throw Error('Respaldo inválido: sesiones');
    if(typeof s.activeRegister!=='string'||!s.registers[s.activeRegister]||typeof s.registers[s.activeRegister]!=='object')throw Error('Respaldo inválido: caja activa');
    for(const [name,reg] of Object.entries(s.registers)){
      if(!reg||typeof reg!=='object'||Array.isArray(reg))throw Error('Respaldo inválido: caja '+name);
      if(reg.cash!==null&&reg.cash!==undefined&&(typeof reg.cash!=='object'||!money(reg.cash.base)||!Number.isSafeInteger(reg.cash.total)))throw Error('Respaldo inválido: caja '+name);
      if(!reg.cart||typeof reg.cart!=='object'||Array.isArray(reg.cart))throw Error('Respaldo inválido: carrito');
    }
  }
  for(const [id,qty] of Object.entries(s.cart)){
    if(!/^[1-9]\d*$/.test(id)||!Number.isSafeInteger(qty)||qty<=0)throw Error('Respaldo inválido: carrito');
  }
  for(const p of s.products){
    if(!p||typeof p!=='object')throw Error('Inventario inválido');
    if(!Number.isSafeInteger(p.stock)||p.stock<0||!Number.isSafeInteger(p.price)||p.price<0)throw Error('Inventario inválido');
  }
  if(new Set(s.products.map(p=>p.id)).size!==s.products.length)throw Error('Productos duplicados');
  for(const p of s.products)g.Envax.presentationInfo(s,p.id);
  return s;
}

function backup(s){
  return JSON.stringify({format:'envax-pos-backup',version:1,createdAt:new Date().toISOString(),state:validate(s)});
}

function restore(raw){
  const b=JSON.parse(raw);
  if(!b||b.format!=='envax-pos-backup'||b.version!==1)throw Error('Formato incompatible');
  return validate(b.state);
}

g.PosSafety={inventory,validate,backup,restore};
})(globalThis);
