(function(g){
function repository(storage,key,initial,validate){
 const previous=key+':previous';
 function decode(raw){return raw===null?initial():validate(JSON.parse(raw))}
 function read(){return decode(storage.getItem(key))}
 function save(value,expected){const raw=storage.getItem(key);if(expected!==undefined&&raw!==expected)throw Error('Los datos cambiaron en otra sesión; vuelva a intentar');const next=JSON.stringify(validate(value));if(raw!==null){decode(raw);storage.setItem(previous,raw)}storage.setItem(key,next)}
 function recover(){const raw=storage.getItem(previous);if(raw===null)throw Error('No existe respaldo anterior');return decode(raw)}
 function snapshot(){const raw=storage.getItem(key);return {raw,state:decode(raw)}}
 return {load:read,save,snapshot,recover};
}
g.EnvaxRecovery={repository};if(typeof module!=='undefined')module.exports=g.EnvaxRecovery;
})(globalThis);
