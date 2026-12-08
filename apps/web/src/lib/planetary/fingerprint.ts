/** Compact deterministic source marker; cached against immutable shape snapshots. */
const keys=new WeakMap<object,string>();
export function planetaryFingerprint(value:object){
 const hit=keys.get(value);if(hit)return hit;
 const text=JSON.stringify(value);let a=2166136261,b=5381;
 for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b,33)^c;}
 const key=`${text.length}-${a>>>0}-${b>>>0}`;keys.set(value,key);return key;
}
