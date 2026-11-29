import type { Heightfield } from './model';
/** Small bounded caches hold numerical intermediates only; source acquisition is cached separately. */
const sourceKeys=new WeakMap<Heightfield,{samples:number[];key:string}>();
export function gridKey(d:Heightfield):string {
  const old=sourceKeys.get(d);if(old?.samples===d.elevations)return old.key;
  const key=JSON.stringify([d.columns,d.rows,d.elevations]);sourceKeys.set(d,{samples:d.elevations,key});return key;
}
export function boundedCache<T>(limit=8_000_000) {
  const entries=new Map<string,{value:T;bytes:number}>();let bytes=0;
  return (key:string,build:()=>T,estimate:(v:T)=>number):T=>{
    const hit=entries.get(key);if(hit){entries.delete(key);entries.set(key,hit);return hit.value;}
    const value=build(),size=key.length*2+estimate(value);
    if(size<=limit){while(bytes+size>limit&&entries.size){const [id,old]=entries.entries().next().value!;entries.delete(id);bytes-=old.bytes;}entries.set(key,{value,bytes:size});bytes+=size;}
    return value;
  };
}
