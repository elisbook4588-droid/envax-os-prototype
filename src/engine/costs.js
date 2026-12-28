(function(g){
const ok=(v,m)=>{if(!v)throw Error(m)},money=n=>Number.isSafeInteger(n)&&n>=0;

function receive(s,id,qty,total,reference){
  ok(!g.Envax.components(s,id),"Reciba componentes, no kits");
  const {root,factor}=g.Envax.presentationInfo(s,id);
  ok(Number.isSafeInteger(qty)&&qty>0&&money(total)&&String(reference||'').trim(),'Recepción inválida');
  const ref=String(reference).trim();
  ok(!(s.costReceipts||[]).some(x=>x.reference===ref),'Recepción duplicada');
  const physical=root.costUnits??g.PosSafety.inventory(s).find(x=>x.id===root.id).physical;
  ok(physical===0||money(root.costValue)&&money(root.costUnits),'Inventario inicial sin valoración');
  const units=qty*factor,value=(physical?root.costValue:0)+total,next=physical+units;
  ok(money(units)&&money(value)&&money(next)&&money(root.stock+units),'Importe excesivo');
  root.stock+=units;
  root.costValue=value;
  root.costUnits=next;
  const record={id:root.id,units,total,reference:ref,at:new Date().toISOString()};
  (s.costReceipts??=[]).push(record);
  s.events.push({type:'cost.receipt',data:record,at:record.at});
  return record;
}

function valueInitial(s,id,total,reference){
  ok(!g.Envax.components(s,id),"Valore componentes, no kits");
  const {root}=g.Envax.presentationInfo(s,id);
  ok(money(total)&&total>0&&String(reference||'').trim(),'Valoración inicial inválida');
  const ref=String(reference).trim();
  ok(!(s.costReceipts||[]).some(x=>x.reference===ref),'Recepción duplicada');
  ok(root.costUnits===undefined&&root.costValue===undefined,'El producto ya tiene valoración registrada');
  const physical=g.PosSafety.inventory(s).find(x=>x.id===root.id)?.physical;
  ok(Number.isSafeInteger(physical)&&physical>0,'Sin inventario físico que valorar');
  ok(money(total),'Valoración excesiva');
  root.costUnits=physical;
  root.costValue=total;
  const record={id:root.id,units:physical,total,reference:ref,initial:true,at:new Date().toISOString()};
  (s.costReceipts??=[]).push(record);
  s.events.push({type:'cost.initial',data:record,at:record.at});
  return record;
}

function entry(remaining,root){
  let e=remaining.get(root.id);
  if(!e){
    e={root,qty:root.costUnits,value:root.costValue};
    remaining.set(root.id,e);
  }
  return e;
}

function weighted(value,qty,units){
  if(!money(value)||!money(qty)||!money(units)||qty<=0||units>qty)return null;
  const cost=Number((BigInt(value)*BigInt(units)+BigInt(qty)/2n)/BigInt(qty));
  return money(cost)?cost:null;
}

function capture(s,sale){
  const remaining=new Map();
  for(const l of sale.lines){
    let needs;
    if(l.kitSnapshot){
      needs=[...g.Envax.demand(s,[l])].map(([rootId,units])=>{
        const root=s.products.find(p=>p.id===rootId);
        ok(root&&!root.kit&&root.stockRoot==null,'Componente de kit inválido');
        return {root,units};
      });
    }else{
      const {root,factor}=g.Envax.historicalInfo(s,l);
      needs=[{root,units:l.qty*factor}];
    }
    const rows=[];
    let total=0,valid=true;
    for(const n of needs){
      const e=entry(remaining,n.root);
      const cost=weighted(e.value,e.qty,n.units);
      if(cost==null||!money(total+cost)){valid=false;break;}
      rows.push({e,units:n.units,cost});
      total+=cost;
    }
    if(!valid){
      delete l.costBreakdown;
      l.costTotal=null;
      continue;
    }
    for(const r of rows){
      r.e.qty-=r.units;
      r.e.value-=r.cost;
    }
    l.costTotal=total;
    if(l.kitSnapshot)l.costBreakdown=rows.map(r=>({id:r.e.root.id,units:r.units,cost:r.cost}));
    else delete l.costBreakdown;
  }
  for(const e of remaining.values())if(money(e.value)){
    e.root.costValue=e.value;
    e.root.costUnits=e.qty;
  }
  sale.costTotal=sale.lines.every(l=>money(l.costTotal))?sale.lines.reduce((n,l)=>n+l.costTotal,0):null;
  return sale;
}

function restore(s,sale,line,qty,prior){
  if(!money(line.costTotal))return null;
  ok(Number.isSafeInteger(qty)&&qty>0&&Number.isSafeInteger(prior)&&prior>=0&&prior+qty<=line.qty,'Devolución de costo inválida');
  const alloc=(base,q)=>Number(BigInt(base)*BigInt(q)/BigInt(line.qty));
  if(line.kitSnapshot){
    ok(Array.isArray(line.costBreakdown)&&line.costBreakdown.length,'Valoración histórica de kit ausente');
    let restored=0;
    for(const part of line.costBreakdown){
      const root=s.products.find(p=>p.id===part.id);
      ok(root&&!root.kit&&root.stockRoot==null,'Componente de kit inválido');
      ok(money(root.costValue)&&money(root.costUnits),'Valoración actual desconocida');
      ok(money(part.cost)&&money(part.units)&&part.units%line.qty===0,'Valoración histórica de kit inválida');
      const value=alloc(part.cost,prior+qty)-alloc(part.cost,prior);
      const units=qty*(part.units/line.qty);
      ok(money(value)&&money(restored+value),'Valoración excesiva');
      ok(money(root.costUnits+units),'Cantidad excesiva');
      root.costValue+=value;
      root.costUnits+=units;
      restored+=value;
    }
    return restored;
  }
  const {root,factor}=g.Envax.historicalInfo(s,line);
  ok(money(root.costValue),'Valoración actual desconocida');
  const value=alloc(line.costTotal,prior+qty)-alloc(line.costTotal,prior);
  ok(money(root.costValue+value),'Valoración excesiva');
  ok(money(root.costUnits+qty*factor),'Cantidad excesiva');
  root.costValue+=value;
  root.costUnits+=qty*factor;
  return value;
}

function margin(sale){
  if(!money(sale.costTotal)||!sale.taxSnapshot||!money(sale.taxSnapshot.net))return null;
  return sale.taxSnapshot.net-sale.costTotal;
}

g.PosCosts={receive,valueInitial,capture,restore,margin};
if(typeof module!=='undefined')module.exports=g.PosCosts;
})(globalThis);
