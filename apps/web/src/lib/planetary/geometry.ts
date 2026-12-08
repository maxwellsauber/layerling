import {planetaryGripInset} from './grip';
import {addPlanetaryCrank} from './crank';
import {addConcentricStage} from "./concentric";
import {planetaryPartColor} from "./colors";
import type {ManifoldToplevel} from "manifold-3d";
import {boundedCache} from "@/lib/terrain/cache";
import {applyPlanetaryAttachments} from "./attachments";
import {createGearGeometry,internalGearDiameter,involuteGearDiameter} from '@/lib/gearGeometry';
import {positionsShape,bundle} from '@/lib/terrain/manufacturing';
import type {WorkplaneShape} from '@/types/layerling';
import {planetaryKey,planetaryPhases,solvePlanetary,type PlanetaryState} from './model';
const cachedProfile=boundedCache<number[]>(24_000_000);
const cachedPart=boundedCache<WorkplaneShape>(64_000_000);
/** Reuses upstream's complete involute/herringbone meshes; never unions moving parts. */
export function buildPlanetary(s:PlanetaryState,id:string,r?:ManifoldToplevel):WorkplaneShape{
 const q=solvePlanetary(s),profileKeys=new Map<number[],string>();
 function profile(type:'sun'|'planet'|'ring'){
  const ring=type==='ring',teeth=type==='sun'?q.sun:type==='planet'?q.planet:q.ring;
  const diameter=ring?internalGearDiameter(q.module,teeth,s.rim,s.profile):involuteGearDiameter(q.module,teeth,s.profile);
  const hole=type==='sun'&&s.center==='finger'?s.opening:0;
  const key=JSON.stringify([type,diameter,hole,s.height,teeth,s.profile,s.pressureAngle,type==='sun'?q.sunBacklash:ring?q.ringBacklash:q.backlash,ring?s.rim:undefined,s.helix,s.firstLayerRelief,s.edgeRelief,ring?s.grip:undefined,ring?s.gripDepth:undefined,ring?s.gripCount:undefined]);
  const vertices=cachedProfile(key,()=>{
  const geometry=createGearGeometry({width:diameter,depth:diameter,height:s.height,teeth,centerHoleSize:hole,
   ...(hole>0?{centerHoleMinimumWall:2}:{}),
   gearType:ring?'internal':'herringbone',gearProfile:s.profile??'involute',gearBacklash:type==='sun'?q.sunBacklash:ring?q.ringBacklash:q.backlash,gearPressureAngle:s.pressureAngle??20,gearRim:s.rim,
   helixAngle:type==='sun'?s.helix:-s.helix,ringRackHelixAngle:-s.helix,ringRackHerringbone:true,helixQuality:24});
  try{
   const raw=geometry.index?geometry.toNonIndexed():geometry;
   try{return Array.from(raw.getAttribute('position').array).map(Number).map((v,i,a)=>{
    if(i%3===1)return v;
    const at=i-i%3,y=a[at+1],radius=Math.hypot(a[at],a[at+2]);
    const relief=Math.max(s.firstLayerRelief*Math.max(0,1-y/.6),s.edgeRelief*Math.max(0,1-(s.height-y)/.6));
    // Keep bores open and enlarge the ring's interior at the bed; outer edges retreat.
    const inwardBoundary=ring?radius<diameter/2-.05:hole>0&&radius<hole/2+.05;
    const inset=ring&&!inwardBoundary?planetaryGripInset(s,radius,Math.atan2(a[at+2],a[at]),y):0;
    const next=Math.max(.01,radius+(inwardBoundary?relief:-relief)-inset);
    return radius>0?v*next/radius:v;
   });}finally{if(raw!==geometry)raw.dispose();}
  }finally{geometry.dispose();}
  },vertices=>vertices.length*8);
  profileKeys.set(vertices,key);return vertices;
 }
 const sun=profile('sun'),ring=profile('ring'),planet=profile('planet');
 function part(vertices:number[],name:string,key:string,color:string,angle:number,x=0,z=0){
  const partColor=planetaryPartColor(s.colors,key,color);
  const cacheKey=JSON.stringify([id,key,angle,x,z,partColor,profileKeys.get(vertices)]);
  return cachedPart(cacheKey,()=>{
  const cos=Math.cos(angle),sin=Math.sin(angle),positions=vertices.map((v,i,a)=>{
   const at=i-i%3;return i%3===0?a[at]*cos-a[at+2]*sin+x:i%3===2?a[at]*sin+a[at+2]*cos+z:v;
  });
  return positionsShape(positions,`${id}-${key}`,name,partColor);
  },p=>(p.importedMesh?.positions.length??0)*8+1000);
 }
 const phases=planetaryPhases(q,0,s.planets);
 const parts=[part(sun,'Sun','sun','#7351ab',phases.sun),part(ring,'Ring','ring','#8b68bd',phases.ring)];
 for(let i=0;i<s.planets;i++){
  const phase=planetaryPhases(q,i,s.planets);
  parts.push(part(planet,`Planet ${i+1}`,`planet-${i+1}`,'#e8b76c',phase.planet,q.orbit*Math.cos(phase.orbit),q.orbit*Math.sin(phase.orbit)));
 }
 if((s.attachments?.length||s.center==='pinch'||s.outerStage||s.crank)&&!r)throw Error('Artwork, crank, concentric and pinch-pad generation require the existing CAD runtime.');
 const innerState=s.outerStage?{...s,attachments:s.attachments?.filter(a=>!a.target.startsWith('outer-')&&a.target!=='all-outer-planets')}:s;
 const inner=r?applyPlanetaryAttachments(parts,innerState,q,r):parts;
 const staged=r&&s.outerStage?addConcentricStage(inner,s,id,r,buildPlanetary):inner;
 const decorated=r&&s.crank?addPlanetaryCrank(staged,s,r):staged;
 const minY=Math.min(0,...decorated.map(p=>p.elevation??0));
 const grounded=minY<0?decorated.map(p=>({...p,elevation:(p.elevation??0)-minY})):decorated;
 const grouped=bundle(grounded,id,'Planetary Gear System');
 return {...grouped,planetaryAxis:[-grouped.x,-grouped.z],locked:false,hidden:false,planetary:{...s,generatedFor:planetaryKey(s)}};
}
