import type {CrossSection,ManifoldToplevel} from 'manifold-3d';
/** Filled-outline offset shared by sketches and enclosures. Topology changes are
 * intentional: narrow details may collapse, gaps merge, or an inset split into islands.
 * Callers own the returned section and decide whether multiple contours are usable. */
export function offsetOutline(region:CrossSection,distance:number,join:'miter'|'round'|'bevel'='round',miterLimit=4):CrossSection{
 if(!Number.isFinite(distance)||Math.abs(distance)>1e6)throw Error('Invalid outline offset distance.');
 const offset=region.offset(distance,join==='round'?'Round':join==='bevel'?'Square':'Miter',miterLimit,48);
 if(offset.isEmpty()||offset.area()<1e-8){offset.delete();throw Error('This inset removes the entire outline. Reduce the inset distance.');}
 return offset;
}
export function offsetOutlinePoints(runtime:ManifoldToplevel,points:readonly {x:number;z:number}[],distance:number,join:'miter'|'round'|'bevel'='round',miterLimit=4){
 const source=new runtime.CrossSection([points.map(p=>[p.x,p.z] as [number,number])],'EvenOdd');
 try{const result=offsetOutline(source,distance,join,miterLimit);try{return result.toPolygons().map(loop=>loop.map(([x,z])=>({x,z})));}finally{result.delete();}}
 finally{source.delete();}
}
