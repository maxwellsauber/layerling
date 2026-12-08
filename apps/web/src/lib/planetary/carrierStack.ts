import type {ManifoldToplevel} from 'manifold-3d';
import type {WorkplaneShape} from '@/types/layerling';
import type {AxialCartridgeState} from './axialCartridgeModel';
import {carrierDisplayMeasures} from './carrierDisplayModel';
import {carrierTower} from './carrierDisplay';
import {kitPrimitive as p,kitBody,kitMesh,kitHex,kitBore,kitFastener} from './crankMount';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
import {restoreGroupedChildren} from '@/lib/editorBooleans';
import {bundle} from '@/lib/terrain/manufacturing';
export function addCarrierStack(parts:WorkplaneShape[],upper:WorkplaneShape,s:AxialCartridgeState,orbit:number,r:ManifoldToplevel,id:string){
 const m=carrierDisplayMeasures(s),H=m.stageRise,next=[...parts],carrier=next.findIndex(p=>p.axialCartridgeRole==='carrier'),housing=next.findIndex(p=>p.id===`${id}-housing`),baseIndex=housing<0?0:housing;
 next[carrier]={...carrierTower(next[carrier],s,orbit,r,id,true),axialCartridgeRole:'carrier'};
 const feet=Array.from({length:3},(_,i)=>{const a=(i+.5)*2*Math.PI/3;return{x:m.frameRadius*Math.cos(a),z:m.frameRadius*Math.sin(a),a};});
 const beams=(height:number)=>feet.map(({a})=>({...p('box',m.frameRadius,10,4,m.frameRadius/2*Math.cos(a),m.frameRadius/2*Math.sin(a),height),rotation:-a*180/Math.PI}));
 const base=kitBody(r,[next[baseIndex],...beams(0),...feet.map(f=>p('cylinder',12,12,H,f.x,f.z))],feet.map(f=>kitBore(r,4,20.2,H+15.3,f.x,f.z)));
 try{next[baseIndex]={...kitMesh(base,next[baseIndex].id,'Fixed lower housing and stage support columns','#8b68bd'),axialCartridgeRole:'housing'};}finally{base.delete();}
 let upperParts=restoreGroupedChildren(upper).map(p=>({...p,x:p.x-upper.x,z:p.z-upper.z}));
 // Restored child coordinates are already in the stage's local mechanical frame.
 const axis=upper.planetaryAxis??[0,0];upperParts=upperParts.map(p=>({...p,x:p.x-axis[0],z:p.z-axis[1]}));
 // Reconstruct using native stage geometry's known axis; translation below is elevation only.
 for(let i=0;i<upperParts.length;i++){
  const part=upperParts[i];if(part.axialCartridgeRole==='sun'){
   const body=kitBody(r,[part],[mountObjectSolid(kitHex(8+2*(s.journalClearance??.25),4.2,4+s.totalAxialGap/2-.1),r)]);
   try{upperParts[i]={...kitMesh(body,part.id,'Upper sun with underside keyed input socket',part.color),axialCartridgeRole:'sun'};}finally{body.delete();}
  }else if(part.axialCartridgeRole==='housing'){
   const arches=feet.flatMap(f=>{const inner=s.diameter/2+7,length=m.frameRadius-inner;return [p('cylinder',6,6,11.5,inner*Math.cos(f.a),inner*Math.sin(f.a),3.8),{...p('box',length+2,10,3.3,(inner+m.frameRadius)/2*Math.cos(f.a),(inner+m.frameRadius)/2*Math.sin(f.a),12),rotation:-f.a*180/Math.PI},p('cylinder',12,12,15.3,f.x,f.z)];});
   const body=kitBody(r,[part,...arches],[mountObjectSolid(p('cylinder',10.8,10.8,6,0,0,-1),r),...feet.map(f=>mountObjectSolid(p('cylinder',4.8,4.8,17,f.x,f.z,-1),r))]);
   try{upperParts[i]={...kitMesh(body,part.id,'Fixed upper housing and support flange',part.color),axialCartridgeRole:'housing'};}finally{body.delete();}
  }else if(part.axialCartridgeRole==='lid'){
   const inner=s.diameter/2+7,cuts=feet.flatMap(f=>{const length=m.frameRadius-inner;return [mountObjectSolid(p('cylinder',7,7,5,inner*Math.cos(f.a),inner*Math.sin(f.a),11.5),r),mountObjectSolid({...p('box',length+3,11,5,(inner+m.frameRadius)/2*Math.cos(f.a),(inner+m.frameRadius)/2*Math.sin(f.a),11.5),rotation:-f.a*180/Math.PI},r)];});
   const body=kitBody(r,[part],cuts);try{upperParts[i]={...kitMesh(body,part.id,'Upper retaining lip with frame clearances',part.color),axialCartridgeRole:'lid'};}finally{body.delete();}
  }
 }
 const stage=bundle(upperParts,upper.id,'Stage 2 · coupled carrier gearbox');
 const upperRoot:WorkplaneShape={...upper,...stage,axialCartridgeRole:'stage' as const,planetaryAxis:[-stage.x,-stage.z],elevation:(stage.elevation??0)+H,axialCartridge:upper.axialCartridge};next.push(upperRoot);
 for(const [i,f] of feet.entries())next.push({...kitFastener(`${id}-stage-bolt-${i}`,4,20,10),x:f.x,z:f.z,elevation:H+15.3-20,rotationX:180,axialCartridgeRole:'stage-bolt'});
 return next;
}
