// Prototype persistence boundary. Replace adapter without changing UI callers.
export function createLocalRepository<T>(key:string, initial:()=>T, validate:(value:unknown)=>T){
 return {
  load():T { const raw=localStorage.getItem(key); return raw===null?initial():validate(JSON.parse(raw)); },
  save(value:T):void { const checked=validate(value); localStorage.setItem(key,JSON.stringify(checked)); }
 };
}
