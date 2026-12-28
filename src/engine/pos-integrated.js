(function(g){
const ok=(x,m)=>{if(!x)throw Error(m)};
const P=g.PosComplete,T=g.Transaction;

function init(s){
  s.posOrders??=[];
  s.parked??=[];
  return s;
}

function demandOf(s,p){
  if(p.kit)return g.Envax.components(s,p.id);
  const {root,factor}=g.Envax.presentationInfo(s,p.id);
  return [{id:root.id,factor}];
}

function create(s,customer,channel,lines,partial){
  return P.run(s,d=>{
    init(d);
    ok(String(customer).trim()&&['Mostrador','WhatsApp','Web'].includes(channel),'Cliente y canal requeridos');
    ok(Array.isArray(lines)&&lines.length&&new Set(lines.map(l=>l.id)).size===lines.length,'Líneas inválidas');
    const remaining=new Map(),quotedAt=Date.now();
    const items=lines.map(l=>{
      const p=d.products.find(p=>p.id===l.id);
      ok(p&&Number.isSafeInteger(l.qty)&&l.qty>0,'Cantidad inválida');
      const parts=demandOf(d,p);
      const lefts=parts.map(c=>remaining.get(c.id)??d.products.find(x=>x.id===c.id).stock);
      const qty=Math.min(l.qty,...parts.map((c,i)=>Math.floor(lefts[i]/c.factor)));
      ok(qty>=0,'Cantidad inválida');
      parts.forEach((c,i)=>remaining.set(c.id,lefts[i]-qty*c.factor));
      ok(partial||qty===l.qty,'Faltante: requiere acuerdo del cliente');
      return g.Envax.snapshot(d,{id:p.id,name:p.name,price:qty?g.Envax.quote(d,p,qty,customer,quotedAt):p.price,requested:l.qty,qty});
    });
    ok(items.some(l=>l.qty),'Sin existencias');
    g.Envax.adjustStock(d,items,-1);
    const o={id:d.posOrders.length+1,customer,channel,lines:items,quotedAt:new Date(quotedAt).toISOString(),status:'Reservado',partial:!!partial};
    d.posOrders.push(o);
    log(d,o);
    return o;
  });
}

function log(s,o){
  s.events.push({type:'pos.order',data:structuredClone(o),at:new Date().toISOString()});
}

function find(d,id){
  init(d);
  const o=d.posOrders.find(o=>o.id===id);
  ok(o,'Pedido inexistente');
  return o;
}

function settle(s,id,parts,approved,received,opKey){
  return P.run(s,d=>{
    const o=find(d,id);
    ok(o.status==='Reservado'&&!o.saleId,'Pedido no liquidable');
    const cart=d.cart,prices=[];
    d.cart={};
    for(const l of o.lines.filter(l=>l.qty)){
      const p=d.products.find(p=>p.id===l.id);
      const current=g.Envax.presentationInfo(d,l.id),historic=g.Envax.historicalInfo(d,l);
      ok(current.root.id===historic.root.id&&current.factor===historic.factor,'Presentación modificada: cancelar y reservar nuevamente');
      if(l.kitSnapshot)ok(JSON.stringify(l.kitSnapshot)===JSON.stringify(g.Envax.components(d,l.id)),'Kit modificado: cancelar y reservar nuevamente');
      prices.push([p.id,p.price,p.tiers,p.customerPrices,p.listPrices,p.promotions]);
      p.price=l.price;
      delete p.tiers;
      delete p.customerPrices;
      delete p.listPrices;
      delete p.promotions;
      g.Envax.adjustStock(d,[l],1);
      d.cart[l.id]=l.qty;
    }
    let sale;
    try{
      sale=T.checkout(d,parts,o.customer,approved,received,opKey);
    }finally{
      for(const [pid,price,tiers,customerPrices,listPrices,promotions] of prices){
        const p=d.products.find(x=>x.id===pid);
        p.price=price;
        if(tiers!==undefined)p.tiers=tiers;else delete p.tiers;
        if(customerPrices!==undefined)p.customerPrices=customerPrices;else delete p.customerPrices;
        if(listPrices!==undefined)p.listPrices=listPrices;else delete p.listPrices;
        if(promotions!==undefined)p.promotions=promotions;else delete p.promotions;
      }
      d.cart=cart;
    }
    const current=find(d,id);
    current.saleId=sale.id;
    current.status='Pagado';
    sale.orderId=id;
    log(d,current);
    return sale;
  });
}

function advance(s,id){
  return P.run(s,d=>{
    const o=find(d,id);
    const next={Pagado:'Preparando',Preparando:'Preparado',Preparado:'Despachado',Despachado:'Entregado'}[o.status];
    ok(next,'Debe liquidar antes de preparar');
    o.status=next;
    log(d,o);
  });
}

function cancel(s,id){
  return P.run(s,d=>{
    const o=find(d,id);
    ok(o.status==='Reservado','Pedido liquidado: requiere devolución');
    g.Envax.adjustStock(d,o.lines,1);
    o.status='Cancelado';
    log(d,o);
  });
}

function park(s,label){
  return P.run(s,d=>{
    init(d);
    ok(Object.keys(d.cart).length&&String(label).trim(),'Carrito y nombre requeridos');
    d.parked.push({id:Date.now(),label,cart:d.cart,register:d.activeRegister});
    d.cart={};
  });
}

function resume(s,id){
  return P.run(s,d=>{
    init(d);
    const p=d.parked.find(x=>x.id===id);
    ok(p&&p.register===d.activeRegister&&!Object.keys(d.cart).length,'Carrito activo o caja incorrecta');
    g.Envax.checkStock(d,g.Envax.cartLines({cart:p.cart}));
    d.cart=p.cart;
    d.parked=d.parked.filter(x=>x!==p);
  });
}

function cancelPaid(s,id,reason,parts){
  return P.run(s,d=>{
    const o=find(d,id);
    ok(['Pagado','Preparando','Preparado'].includes(o.status),'Pedido no cancelable antes de despacho');
    ok(d.cash&&!d.cash.closed&&d.cash.sessionId,'Abra caja');
    ok(String(reason||'').trim(),'Motivo obligatorio');
    const sale=d.sales.find(x=>x.id===o.saleId);
    ok(sale&&!sale.cancelled,'Venta inválida');
    const r=(d.receivables||[]).find(x=>x.saleId===sale.id);
    const offset=r?.balance||0;
    const refund=sale.total-offset;
    ok(Array.isArray(parts)&&parts.reduce((a,p)=>a+p.amount,0)===refund,'Reembolso debe coincidir con saldo pagado');
    const refs=new Set([...d.sales.flatMap(x=>[x.reference,...(x.payments||[]).map(y=>y.reference)]),...(d.collections||[]).map(x=>x.reference),...(d.returns||[]).map(x=>x.reference)].filter(Boolean).map(x=>String(x).trim().toUpperCase()));
    let cash=0;
    const normalized=parts.map(p=>{
      ok(Number.isSafeInteger(p.amount)&&p.amount>0&&g.Payments.methods.includes(p.method)&&p.method!=='Crédito ENVAX','Reembolso inválido');
      let reference=null;
      if(p.method==='Efectivo')cash+=p.amount;
      else{
        reference=String(p.reference||'').trim().toUpperCase();
        ok(p.verified===true&&reference&&!refs.has(reference),'Referencia de reembolso inválida o duplicada');
        refs.add(reference);
      }
      return {method:p.method,amount:p.amount,reference};
    });
    ok(cash<=d.cash.base+d.cash.total,'Fondos insuficientes');
    d.cash.total-=cash;
    if(r)r.balance=0;
    g.Envax.adjustStock(d,o.lines,1);
    for(const l of sale.lines)if(l.costTotal!=null)g.PosCosts.restore(d,sale,l,l.qty,0);
    sale.cancelled=true;
    o.status='Cancelado';
    const at=new Date().toISOString();
    const record={saleId:sale.id,orderId:id,reason,offset,refundAmount:refund,payments:normalized,register:d.activeRegister,sessionId:d.cash.sessionId,operator:d.operator,at};
    (d.orderCancellations??=[]).push(record);
    for(const p of normalized)(d.returns??=[]).push({saleId:sale.id,method:p.method,reference:p.reference,refundAmount:p.amount,cash:p.method==='Efectivo'?p.amount:0,reason,at});
    d.events.push({type:'pos.order.cancelled',data:record,at});
    log(d,o);
    return record;
  });
}

g.PosIntegrated={init,create,settle,advance,cancel,cancelPaid,park,resume};
})(globalThis);
