(function(g){
const E=g.Envax,P=g.Payments,C=g.CashPro;

function run(s,fn){
  const d=JSON.parse(JSON.stringify(s));
  C.init(d);
  const v=fn(d);
  Object.assign(s,d);
  return v;
}

function fingerprint(parts,customer,approved,received){
  return JSON.stringify({
    parts:(parts||[]).map(p=>[p.method,p.amount,p.method==='Efectivo'?null:String(p.reference||'').trim().toUpperCase(),p.verified===true]),
    customer:String(customer||'').trim(),
    approved:approved===true,
    received,
  });
}

function sameCart(s,prior,customer){
  if(!Object.keys(s.cart).length)return true;
  let now;
  try{now=E.pricedCart(s,customer)}catch{return false}
  if(now.total!==prior.total||now.lines.length!==prior.lines.length)return false;
  return now.lines.every((l,i)=>{
    const p=prior.lines[i];
    return p&&l.id===p.id&&l.qty===p.qty&&l.price===p.price;
  });
}

function checkout(s,parts,customer,approved,received,opKey){
  return run(s,d=>{
    const hasKey=opKey!==undefined&&opKey!==null&&opKey!=='';
    if(hasKey){
      if(typeof opKey!=='string'||opKey.length>120)throw Error('Clave de idempotencia inválida');
      const prior=d.sales.find(v=>v.opKey===opKey);
      if(prior){
        if(prior.opFingerprint!==fingerprint(parts,customer,approved,received)||!sameCart(d,prior,customer))
          throw Error('Clave de idempotencia reutilizada con otra operación');
        return prior;
      }
    }
    if(!d.cash?.sessionId)throw Error('Abra una sesión identificada');
    const cash=parts.filter(p=>p.method==='Efectivo').reduce((a,p)=>a+p.amount,0);
    if(!Number.isSafeInteger(received)||received<cash||(!cash&&received))throw Error('Efectivo recibido inválido');
    const sale=P.sell(d,parts,customer,approved);
    if(d.costTracking===true){
      if(!g.PosCosts)throw Error("Motor de costos no disponible");
      g.PosCosts.capture(d,sale);
    }
    sale.received=received;
    sale.change=received-cash;
    if(hasKey){
      sale.opKey=opKey;
      sale.opFingerprint=fingerprint(parts,customer,approved,received);
    }
    if(d.taxRates!=null){
      if(!g.TaxPreview)throw Error("Motor tributario no disponible");
      sale.taxSnapshot=g.TaxPreview.breakdown(sale.lines,d.taxRates);
    }
    if(d.autoReceipt===true){
      if(!g.PosDocuments)throw Error("Motor documental no disponible");
      const doc=g.PosDocuments.issue(d,sale.id);
      if(d.printTerminal)g.PosDocuments.enqueue(d,doc.id,d.printTerminal);
    }
    return sale;
  });
}

g.Transaction={checkout,run};
if(typeof module!=='undefined')module.exports=g.Transaction;
})(globalThis);
