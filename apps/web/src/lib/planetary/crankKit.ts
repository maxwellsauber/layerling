import type {ManifoldToplevel} from 'manifold-3d';
import type {WorkplaneShape} from '@/types/layerling';
import {restoreGroupedChildren} from '@/lib/editorBooleans';
import {boundsForShapes} from '@/lib/editorMeshCore';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
import {buildPlanetary} from './geometry';
import {defaultPlanetary,type PlanetaryState} from './model';
import {kitPrimitive as primitive,kitHex,kitFastener,kitBore,kitBody,kitMesh,KIT_BASE,KIT_LIFT,KIT_DOCK,KIT_ARM} from './crankMount';
export type CrankKitLayout='print'|'assembled';
export function defaultCrankKit():PlanetaryState{return {...defaultPlanetary(),center:'solid',crank:{reach:30,gripDiameter:16,gripHeight:18,kit:{radialClearance:.25,axialClearance:.4}}};}
/** Separate native bodies: rotor, keyed base, removable arm, sleeve and four screws. */
export function buildCrankKit(s:PlanetaryState,r:ManifoldToplevel,layout:CrankKitLayout='print'){
 if(!s.crank?.kit)throw Error('Choose the assembled crank-kit recipe.');
 const c=s.crank,gap=c.kit!.radialClearance,axial=c.kit!.axialClearance,R=s.diameter/2,gripX=R+c.reach;
 const lift=KIT_BASE+KIT_LIFT,mouth=lift+s.height,shoulder=KIT_ARM+c.gripHeight+axial;
 const mechanism=buildPlanetary(s,'crank-kit-mechanism',r);
 const baseRadius=R+8;
 const baseCuts=[kitBore(r,6,8.5,mouth),...[[baseRadius-8,0],[-baseRadius+8,0],[0,baseRadius-8],[0,-baseRadius+8]].map(([x,z])=>mountObjectSolid(primitive('cylinder',5,5,KIT_BASE+2,x,z,-1),r))];
 const baseBody=kitBody(r,[primitive('cylinder',baseRadius*2,baseRadius*2,KIT_BASE),primitive('cylinder',16,16,KIT_LIFT+.1,0,0,KIT_BASE-.1),kitHex(10,s.height+KIT_LIFT-.5+.1,KIT_BASE-.1)],baseCuts);
 let base:WorkplaneShape;try{base=kitMesh(baseBody,'crank-kit-base','Keyed holding base · four 5 mm fixing holes');}finally{baseBody.delete();}
 const armCuts=[...[-6,6].map(z=>mountObjectSolid(primitive('cylinder',6.6,6.6,6,R+6,z,-1),r)),kitBore(r,4,6.4,shoulder,gripX)];
 const armBody=kitBody(r,[primitive('box',12,24,KIT_ARM,R+6.6),primitive('box',c.reach-5,12,KIT_ARM,R+(c.reach+5)/2),primitive('cylinder',12,12,KIT_ARM,gripX),primitive('cylinder',8,8,c.gripHeight+axial+.1,gripX,0,KIT_ARM-.1)],armCuts);
 let arm:WorkplaneShape;try{arm=kitMesh(armBody,'crank-kit-arm','Removable arm with shoulder axle');}finally{armBody.delete();}
 const gripBody=kitBody(r,[primitive('cylinder',c.gripDiameter,c.gripDiameter,c.gripHeight)],[mountObjectSolid(primitive('cylinder',8+2*gap,8+2*gap,c.gripHeight+2,0,0,-1),r)]);
 let grip:WorkplaneShape;try{grip=kitMesh(gripBody,'crank-kit-grip','Freely rotating grip sleeve');}finally{gripBody.delete();}
 const baseCap=kitFastener('crank-kit-base-cap',6,8.1,18);baseCap.name='Sun retaining screw · 6 mm × 2 mm pitch printed thread';
 const gripCap=kitFastener('crank-kit-grip-cap',4,6,12);gripCap.name='Grip retaining cap · 4 mm × 1.2 mm pitch printed thread';
 const bolts=[0,1].map(i=>({...kitFastener(`crank-kit-arm-screw-${i+1}`,6,11.6),name:`Arm screw ${i+1} · 6 mm × 2 mm pitch printed thread`}));
 const parts=[mechanism,base,arm,grip,baseCap,gripCap,...bolts];
 {
  mechanism.elevation=lift;
  arm.elevation=lift+KIT_DOCK;
  grip.x=gripX;grip.elevation=lift+KIT_DOCK+KIT_ARM+axial/2;
  Object.assign(baseCap,{rotationX:180,elevation:mouth-8.1});
  Object.assign(gripCap,{rotationX:180,x:gripX,elevation:lift+KIT_DOCK+shoulder-6});
  bolts.forEach((bolt,i)=>Object.assign(bolt,{rotationX:180,x:R+6,z:i===0?-6:6,elevation:lift+KIT_DOCK+KIT_ARM-11.6}));
 }
 const assembly=[...restoreGroupedChildren(mechanism),...parts.slice(1)],solids=assembly.map(p=>mountObjectSolid(p,r));
 try{
  for(let i=0;i<solids.length;i++)for(let j=i+1;j<solids.length;j++){
   const a=solids[i].boundingBox(),b=solids[j].boundingBox();if(a.max.some((v,k)=>v<=b.min[k])||b.max.some((v,k)=>v<=a.min[k]))continue;
   const overlap=solids[i].intersect(solids[j]);try{if(overlap.volume()>.005)throw Error(`Crank kit collision: ${assembly[i].name} / ${assembly[j].name}. Move or remove the artwork.`);}finally{overlap.delete();}
  }
 }finally{solids.forEach(p=>p.delete());}
 if(layout==='print'){
  for(const screw of [baseCap,gripCap,...bolts]){screw.rotationX=0;screw.elevation=0;}
  // Ground every part separately. The sleeve prints open at both ends and all
  // screws print head-down. No assembled overhang is presented as print-in-place.
  let x=0,z=0,row=0;
  for(const part of parts){
   const box=boundsForShapes([part]),w=box.maxX-box.minX,d=box.maxZ-box.minZ;
   if(x>0&&x+w>240){x=0;z+=row+10;row=0;}
   part.x+=x-box.minX;part.z+=z-box.minZ;part.elevation=(part.elevation??0)-box.minY;
   x+=w+10;row=Math.max(row,d);
  }
 }
 return parts;
}
export const CRANK_KIT_INSTRUCTIONS='Print the separated kit layout. Place the mechanism on the keyed base, align the sun socket with the hex post and fit the large sun retaining screw. The ring and planets sit 4 mm above the base. Fit the removable arm on the ring dock using the two 6 mm printed screws. Slide the grip sleeve onto the shoulder axle, then tighten its 4 mm printed cap onto the shoulder, not onto the sleeve. The sleeve has radial and axial running clearance. Hold or screw down the base using its four 5 mm holes. Test screw fit before tightening; do not force printed threads. This is a single-stage hand-operated kit, not a load-rated gearbox. Assembly study is for inspection, not print orientation.';
