import './engine/recovery.js';
// Local prototype: optimistic conflict detection, not a cross-tab atomic lock.
export function createLocalRepository<T>(key:string, initial:()=>T, validate:(value:unknown)=>T){
 return (globalThis as any).EnvaxRecovery.repository(localStorage,key,initial,validate) as {load:()=>T;save:(value:T,expected?:string|null)=>void;snapshot:()=>{raw:string|null;state:T};recover:()=>T};
}
