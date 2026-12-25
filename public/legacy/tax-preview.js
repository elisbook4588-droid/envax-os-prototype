(function(g){
// Informational tax breakdown for tax-inclusive COP prices. Never issues fiscal documents.
function breakdown(lines, rates){
 if(!Array.isArray(lines)||!rates||typeof rates!=='object')throw Error('Configuración tributaria requerida');
 const rows=lines.map(l=>{const rate=rates[l.id];if(!Number.isSafeInteger(rate)||rate<0||rate>10000||!Object.hasOwn(rates,l.id))throw Error('Tarifa sin configurar');if(!Number.isSafeInteger(l.qty)||l.qty<=0||!Number.isSafeInteger(l.price)||l.price<0)throw Error('Línea inválida');const gross=l.qty*l.price;if(!Number.isSafeInteger(gross))throw Error('Importe excesivo');const divisor=10000n+BigInt(rate);const net=Number((BigInt(gross)*10000n+divisor/2n)/divisor);return {...l,rateBps:rate,gross,net,tax:gross-net};});
 const totals=rows.reduce((a,l)=>({gross:a.gross+l.gross,net:a.net+l.net,tax:a.tax+l.tax}),{gross:0,net:0,tax:0});if(!Object.values(totals).every(Number.isSafeInteger))throw Error('Total excesivo');return {rows,...totals,fiscal:false};
}
g.TaxPreview={breakdown};if(typeof module!=='undefined')module.exports=g.TaxPreview;
})(globalThis);
