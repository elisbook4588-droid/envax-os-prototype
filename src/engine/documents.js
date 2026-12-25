(function(g){
const ok=(x,m)=>{if(!x)throw Error(m)};
function issue(s,saleId,kind='receipt'){
 ok(['receipt','delivery_note'].includes(kind),'Documento no fiscal únicamente');
 const sale=s.sales.find(v=>v.id===saleId);ok(sale&&!sale.cancelled,'Venta inválida');
 const existing=(s.documents||[]).find(d=>d.saleId===saleId&&d.kind===kind);if(existing)return structuredClone(existing);
 const lines=structuredClone(sale.lines);ok(lines.every(l=>Number.isSafeInteger(l.price)&&l.price>=0&&Number.isSafeInteger(l.qty)&&l.qty>0)&&lines.reduce((n,l)=>n+l.price*l.qty,0)===sale.total,'Total inconsistente');
 const d={id:`${kind}-${saleId}`,kind,saleId,lines,total:sale.total,customer:sale.customer??null,issuedAt:new Date().toISOString(),taxSnapshot:sale.taxSnapshot?structuredClone(sale.taxSnapshot):null,fiscal:false,label:'DOCUMENTO INTERNO — NO ES FACTURA ELECTRÓNICA'};
 (s.documents??=[]).push(d);s.events.push({type:'document.issued',data:structuredClone(d),at:d.issuedAt});return structuredClone(d);
}
function enqueue(s,documentId,terminal){ok(typeof terminal==='string'&&terminal.trim(),'Terminal requerida');ok((s.documents||[]).some(d=>d.id===documentId),'Documento inexistente');const jobs=s.printJobs??=[];const job={id:jobs.length+1,documentId,terminal,status:'queued',attempts:0};jobs.push(job);return structuredClone(job)}
function result(s,id,terminal,status){const j=(s.printJobs||[]).find(x=>x.id===id);ok(j&&j.terminal===terminal,'Trabajo o terminal inválido');ok((j.status==='queued'||j.status==='failed')&&['submitted','failed'].includes(status),'Transición inválida');j.status=status;j.attempts++;s.events.push({type:'print.result',data:structuredClone(j),at:new Date().toISOString()});return structuredClone(j)}
g.PosDocuments={issue,enqueue,result};if(typeof module!=='undefined')module.exports=g.PosDocuments;
})(globalThis);
