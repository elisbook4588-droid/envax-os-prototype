(function(g){
const grants={owner:['credit','refund','cancel','expense','transfer','restore','price','close'],supervisor:['refund','expense','close'],cashier:[]};
function approve(s,actor,action,target,reason,now=Date.now()){
 const user=(s.demoUsers||[]).find(u=>u.id===actor&&u.active===true);if(!user||!Object.hasOwn(grants,user.role)||!grants[user.role].includes(action))throw Error('Permiso insuficiente');
 if(typeof target!=='string'||!target.trim()||typeof reason!=='string'||!reason.trim()||!Number.isSafeInteger(now)||now<0||now>Number.MAX_SAFE_INTEGER-300000)throw Error('Autorización inválida');
 const rows=s.approvals??=[];const a={id:rows.length+1,actor,action,target,reason,issuedAt:now,expiresAt:now+300000,used:false};rows.push(a);return {...a};
}
function execute(s,id,action,target,fn,now=Date.now()){
 return g.PosComplete.run(s,d=>{const a=(d.approvals||[]).find(x=>x.id===id);const u=(d.demoUsers||[]).find(x=>x.id===a?.actor&&x.active===true);if(!a||!u||!Object.hasOwn(grants,u.role)||!grants[u.role].includes(action)||a.used||a.action!==action||a.target!==target||!Number.isSafeInteger(now)||now<a.issuedAt||now>=a.expiresAt)throw Error('Autorización no válida');const result=fn(d);const current=(d.approvals||[]).find(x=>x.id===id);if(!current||current.used)throw Error('Autorización no válida');current.used=true;current.usedAt=now;d.events.push({type:'approval.used',at:new Date(now).toISOString(),data:{id,action,target,actor:current.actor}});return result;});
}
g.PosAuthorization={approve,execute};if(typeof module!=='undefined')module.exports=g.PosAuthorization;
})(globalThis);
