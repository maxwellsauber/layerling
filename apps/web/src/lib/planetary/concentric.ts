import type {ManifoldToplevel} from 'manifold-3d';
import type {WorkplaneShape} from '@/types/layerling';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
import {positionsShape} from '@/lib/terrain/manufacturing';
import {boundedCache} from '@/lib/terrain/cache';
import {outerPlanetaryState,planetaryKey,type PlanetaryState} from './model';
const compoundCache=boundedCache<WorkplaneShape>(12_000_000);
/** A real annular union joins the two tooth systems, retaining one shared moving body. */
export function addConcentricStage(parts:WorkplaneShape[],s:PlanetaryState,id:string,r:ManifoldToplevel,build:(s:PlanetaryState,id:string,r?:ManifoldToplevel)=>WorkplaneShape){
 if(!s.outerStage)return parts;
 const outer=build(outerPlanetaryState(s),`${id}-outer`,r);
 const out=outer.groupedShapes!.map(p=>({...p,x:p.x+outer.x,z:p.z+outer.z}));
 const compound=compoundCache(JSON.stringify([id,planetaryKey(s),parts[1].color]),()=>{
  // Native gears cap bores at 75% of root diameter. Cut the compound's annulus explicitly
  // before joining, otherwise the silently capped outer-sun bore fills the inner planets.
  const a=mountObjectSolid(parts[1],r),raw=mountObjectSolid(out[0],r);
  const cylinder=r.Manifold.cylinder(s.height+2,outerPlanetaryState(s).opening/2,outerPlanetaryState(s).opening/2,128),turned=cylinder.rotate([-90,0,0]),bore=turned.translate([0,-1,0]);
  const b=raw.subtract(bore),joined=a.add(b);raw.delete();cylinder.delete();turned.delete();bore.delete();
  try{
   const pieces=joined.decompose();try{if(joined.status()!=='NoError'||pieces.length!==1)throw Error('The concentric sun must overlap the inner ring in a connected annulus.');}finally{pieces.forEach(p=>p.delete());}
   const mesh=joined.getMesh(),positions=Array.from(mesh.triVerts).flatMap(i=>Array.from(mesh.vertProperties.slice(i*mesh.numProp,i*mesh.numProp+3)));
   return positionsShape(positions,parts[1].id,'Coupled ring / outer sun',parts[1].color);
  }finally{a.delete();b.delete();joined.delete();}
 },p=>(p.importedMesh?.positions.length??0)*8+1000);
 const assembled=[parts[0],compound,...parts.slice(2),...out.slice(1)];
 // Both stages were checked independently. Check only cross-stage pairs here.
 const solids=new Map<number,ReturnType<typeof mountObjectSolid>>(),body=(i:number)=>{let b=solids.get(i);if(!b){b=mountObjectSolid(assembled[i],r);solids.set(i,b);}return b;};
 try{
  for(let i=0;i<parts.length;i++)for(let j=parts.length;j<assembled.length;j++){
   const a=assembled[i],b=assembled[j];if(Math.abs(a.x-b.x)>(a.width+b.width)/2||Math.abs(a.z-b.z)>((a.depth??a.size)+(b.depth??b.size))/2)continue;
   const overlap=body(i).intersect(body(j));try{if(overlap.volume()>.005)throw Error(`Concentric-stage collision: ${a.name} / ${b.name}. Reduce artwork or increase the outer stage diameter.`);}finally{overlap.delete();}
  }
 }finally{solids.forEach(b=>b.delete());}
 return assembled;
}
