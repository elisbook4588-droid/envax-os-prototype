(function(g){
const ok=(v,m)=>{if(!v)throw Error(m)};
// Local outbox only. Provider responses are untrusted until verified server-side.
function request(s,saleId,kind,config){
 ok(['invoice','pos_equivalent','credit_note'].includes(kind),'Tipo inválido');
 ok(config&&typeof config.issuer==='string'&&config.issuer.trim()&&typeof config.series==='string'&&config.series.trim(),'Configuración fiscal incompleta');
 const sale=s.sales.find(x=>x.id===saleId);ok(sale,'Venta inexistente');
 ok(kind!=='credit_note','Nota crédito requiere flujo fiscal de devolución aún no integrado');
 ok(!sale.cancelled&&sale.taxSnapshot,'Venta sin desglose tributario válido');
 const jobs=s.fiscalJobs??=[];const prior=jobs.find(j=>j.saleId===saleId);if(prior){ok(prior.kind===kind,'Tipo fiscal ya seleccionado');return structuredClone(prior)}
 const j={id:`fiscal-${saleId}`,saleId,kind,status:'queued',issuer:config.issuer,series:config.series,payload:structuredClone({lines:sale.lines,total:sale.total,customer:sale.customer,tax:sale.taxSnapshot}),attempts:0,fiscalValid:false};jobs.push(j);return structuredClone(j);
}
function simulate(s,id,outcome){const j=(s.fiscalJobs||[]).find(x=>x.id===id);ok(j&&['queued','retry'].includes(j.status),'Solicitud no disponible');ok(['retry','simulated_rejected','simulated_response'].includes(outcome),'Resultado inválido');j.status=outcome;j.attempts++;return structuredClone(j)}
g.FiscalBridge={request,simulate};if(typeof module!=='undefined')module.exports=g.FiscalBridge;
})(globalThis);
