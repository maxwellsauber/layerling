import type {ManifoldToplevel} from 'manifold-3d';
import type {WorkplaneShape} from '@/types/layerling';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
import {kitPrimitive,kitBody,kitMesh,kitBore,kitFastener} from './crankMount';
import {sideDriveMeasures,type SideDriveState} from './sideDriveModel';
export const CLICKER_TRAVEL=3;
export function sideDriveClickerMeasures(s:SideDriveState){
 const d=sideDriveMeasures(s),trackRadius=d.wheelPitch+s.module;
 return {trackRadius,z:trackRadius+7,x:-32,bottom:d.bottom+1.5,height:3,travel:s.clicker?.mode==='free'?CLICKER_TRAVEL:0,teeth:d.wheelTeeth};
}
/** Actual removable native flat spring. Two captive slots provide a physical disengagement slide. */
export function buildSideDriveClicker(base:WorkplaneShape,s:SideDriveState,r:ManifoldToplevel,id:string){
 if(!s.clicker)return {base,parts:[] as WorkplaneShape[]};
 const d=sideDriveClickerMeasures(s),mouth=d.bottom+d.height;
 const standTool=kitPrimitive('box',14,26,d.bottom-5.9,d.x,d.z,5.9),landing=kitPrimitive('box',48,34,6,-16,d.trackRadius+8);
 const standBody=kitBody(r,[standTool],[mountObjectSolid(kitPrimitive('cylinder',2*(d.trackRadius+.75),2*(d.trackRadius+.75),d.bottom+2,0,0,5),r)]);let stand:WorkplaneShape;try{stand=kitMesh(standBody,`${id}-clicker-dock-tool`,'Radially relieved clicker support');}finally{standBody.delete();}
 const body=kitBody(r,[base,stand,landing],[-5,5].map(z=>kitBore(r,4,9.3,mouth,d.x,d.z+z)));
 let next:WorkplaneShape;try{next=kitMesh(body,base.id,'Fixed base with removable clicker dock',base.color);}finally{body.delete();}
 const spring:WorkplaneShape={...kitPrimitive('box',28,6,d.height,-14,d.z+d.travel,d.bottom),kind:'spring',springForm:'flat',springPattern:'round',springEnds:'none',springWire:s.clicker.wire,springTurns:3,springQuality:48,name:'Native in-plane clicker spring'};
 const tip=d.trackRadius+1-s.clicker.engagement+d.travel,nose=kitPrimitive('box',1.8,d.z+d.travel-tip,d.height,0,(d.z+d.travel+tip)/2,d.bottom);
 const cuts=[-5,5].map(offset=>{
  const a=mountObjectSolid(kitPrimitive('cylinder',4.6,4.6,5,d.x,d.z+offset-CLICKER_TRAVEL+d.travel,d.bottom-1),r),b=mountObjectSolid(kitPrimitive('cylinder',4.6,4.6,5,d.x,d.z+offset+d.travel,d.bottom-1),r),both=a.add(b);
  try{return both.hull();}finally{a.delete();b.delete();both.delete();}
 });
 const pawl=kitBody(r,[spring,kitPrimitive('box',10,22,d.height,d.x,d.z-1.5+d.travel,d.bottom),nose,kitPrimitive('cylinder',2,2,d.height,0,tip,d.bottom)],cuts);
 let part:WorkplaneShape;try{part={...kitMesh(pawl,`${id}-clicker`,'Removable spring clicker','#e8b76c'),sideDriveRole:'clicker'};}finally{pawl.delete();}
 const bolts=[-5,5].map((z,i)=>{const bolt=kitFastener(`${id}-clicker-bolt-${i}`,4,9);return {...bolt,x:d.x,z:d.z+z,rotationX:180,elevation:mouth-9,sideDriveRole:'clicker-bolt' as const};});
 return {base:next,parts:[part,...bolts]};
}
/** Only the designed rounded tip may elastically enter the actual external tooth track. */
export function expectedSideDriveClickerContact(s:SideDriveState,a:WorkplaneShape,b:WorkplaneShape,bounds:{min:readonly number[];max:readonly number[]},axis:readonly number[]=[0,0],baseY=0){
 if(s.clicker?.mode!=='click'||!((a.sideDriveRole==='clicker'&&b.sideDriveContactTrack)||(b.sideDriveRole==='clicker'&&a.sideDriveContactTrack)))return false;
 const d=sideDriveClickerMeasures(s),lo=[axis[0]-1.01,baseY+d.bottom-.01,axis[1]+d.trackRadius-s.clicker.engagement-.01],hi=[axis[0]+1.01,baseY+d.bottom+3.01,axis[1]+d.trackRadius+1.01];
 return bounds.min.every((v,i)=>v>=lo[i]-.001)&&bounds.max.every((v,i)=>v<=hi[i]+.001);
}
