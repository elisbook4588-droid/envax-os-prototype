(function(g){
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function render(d,format='thermal80'){
 if(!d||d.fiscal!==false||!Array.isArray(d.lines)||!['thermal80','letter'].includes(format))throw Error('Documento o formato inválido');
 const money=n=>new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:0}).format(n);
 return `<!doctype html><html lang="es"><meta charset="utf-8"><title>Comprobante interno</title><style>@page{size:${format==='letter'?'letter':'auto'};margin:${format==='letter'?'15mm':'3mm'}}body{font:12px monospace;color:#000;max-width:${format==='letter'?'180mm':'72mm'};margin:auto}table{width:100%;border-collapse:collapse}td,th{text-align:left;padding:4px 0;overflow-wrap:anywhere}td:last-child{text-align:right}tr{break-inside:avoid}</style><h2>ENVAX</h2><p>DOCUMENTO INTERNO — NO ES FACTURA ELECTRÓNICA</p><p>${esc(d.id)} · ${esc(d.issuedAt)}</p><p>Cliente: ${esc(d.customer)}</p><table><thead><tr><th>Producto</th><th>Cant.</th><th>Importe</th></tr></thead><tbody>${d.lines.map(l=>`<tr><td>${esc(l.name)}</td><td>${esc(l.qty)}</td><td>${esc(money(l.qty*l.price))}</td></tr>`).join('')}</tbody></table><h3>Total ${esc(money(d.total))}</h3></html>`;
}
g.PrintLayout={render};if(typeof module!=='undefined')module.exports=g.PrintLayout;
})(globalThis);
