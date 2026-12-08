import {addCrankKitMounts} from './crankMount';
import type {ManifoldToplevel} from 'manifold-3d';
import type {WorkplaneShape} from '@/types/layerling';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
import {positionsShape} from '@/lib/terrain/manufacturing';
import type {PlanetaryState} from './model';

/** Integral outermost-ring crank. No added moving body or false bearing joint. */
export function addPlanetaryCrank(parts:WorkplaneShape[],s:PlanetaryState,r:ManifoldToplevel){
 if(!s.crank)return parts;
 if(s.crank.kit)return addCrankKitMounts(parts,s,r);
 const index=s.outerStage?s.planets+2:1,target=parts[index];
 const radius=(s.outerStage?.diameter??s.diameter)/2;
 const {reach,gripDiameter,gripHeight}=s.crank,root=radius-1.2;
 const end=radius+reach,armLength=end-root,armWidth=Math.max(10,gripDiameter);
 // Keep the root inside the smooth/fluted rim's minimum remaining 1.6 mm.
 // All new geometry starts at y=0, so no bridge or suspended handle is needed.
 const common={id:'crank-tool',name:'Crank tool',size:armLength,elevation:0,rotation:0,color:target.color};
 const arm:WorkplaneShape={...common,kind:'box',x:(root+end)/2,z:0,width:armLength,depth:armWidth,height:4};
 const grip:WorkplaneShape={...common,kind:'cylinder',x:end,z:0,width:gripDiameter,depth:gripDiameter,height:gripHeight};
 const ring=mountObjectSolid(target,r),beam=mountObjectSolid(arm,r),peg=mountObjectSolid(grip,r);
 let joined:ReturnType<typeof mountObjectSolid>|undefined;
 try{
  const first=ring.add(beam);try{joined=first.add(peg);}finally{first.delete();}
  const pieces=joined.decompose();
  try{if(joined.status()!=='NoError'||pieces.length!==1)throw Error('Crank must join the outer ring as one printable solid.');}finally{pieces.forEach(p=>p.delete());}
  // Check artwork and all other bodies at the manufacturing pose. The added
  // crank itself stays outside the nominal ring envelope throughout rotation.
  for(let i=0;i<parts.length;i++)if(i!==index){
   const other=mountObjectSolid(parts[i],r);
   try{const overlap=joined.intersect(other);try{if(overlap.volume()>.005)throw Error(`Crank ring collides with ${parts[i].name}. Move or resize the artwork.`);}finally{overlap.delete();}}finally{other.delete();}
  }
  const mesh=joined.getMesh(),positions=Array.from(mesh.triVerts).flatMap(i=>Array.from(mesh.vertProperties.slice(i*mesh.numProp,i*mesh.numProp+3)));
  return parts.map((part,i)=>i===index?positionsShape(positions,part.id,`${part.name} with hand crank`,part.color):part);
 }finally{ring.delete();beam.delete();peg.delete();joined?.delete();}
}
