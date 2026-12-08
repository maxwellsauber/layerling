import type {ManifoldToplevel} from 'manifold-3d';
import type {WorkplaneShape} from '@/types/layerling';
import {createGearGeometry} from '@/lib/gearGeometry';
import {positionsShape} from '@/lib/terrain/manufacturing';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
import {kitPrimitive as p,kitBody,kitMesh,kitBore,kitFastener} from './crankMount';
import {sideDriveMeasures,type SideDriveState} from './sideDriveModel';
export const TRANSFER_STEP=24;
export function sideDriveInputAxis(s:SideDriveState){return sideDriveMeasures(s).axis+(s.crankArrangement==='under-base'?4*TRANSFER_STEP:0);}
export function transferAxis(s:SideDriveState,role:string){const c=sideDriveMeasures(s).axis;if(role==='shaft'||role==='transfer-wheel'||role==='transfer-wheel-bolt')return c;if(role.startsWith('transfer-idler-'))return c+Number(role.slice(-1))*TRANSFER_STEP;return sideDriveInputAxis(s);}
export function transferDirection(role:string){return role==='transfer-idler-1'||role==='transfer-idler-3'?-1:1;}
/** Four equal spur meshes transmit the outboard crank to the existing side pinion, 1:1. */
export function addSideDriveTransmission(parts:WorkplaneShape[],s:SideDriveState,r:ManifoldToplevel,id:string){
 if(s.crankArrangement!=='under-base')return parts;
 const d=sideDriveMeasures(s),C=d.axis,E=C+96,gap=s.clearance,next=[...parts],bi=next.findIndex(p=>p.sideDriveRole==='base'),si=next.findIndex(p=>p.sideDriveRole==='shaft'),oldShaft=next[si];
 const mesh=(add:WorkplaneShape[],cuts:ReturnType<typeof mountObjectSolid>[],name:string,key:string,color='#777777')=>{const b=kitBody(r,add,cuts);try{return kitMesh(b,`${id}-${key}`,name,color);}finally{b.delete();}};
 const spur=(x:number,odd:boolean,bore=0)=>{const geo=createGearGeometry({width:26.4,depth:26.4,height:6,teeth:20,gearType:'spur',gearProfile:'involute',gearPressureAngle:20,gearBacklash:s.normalGap/Math.cos(Math.PI/9),centerHoleSize:bore,...(bore?{centerHoleMinimumWall:2}:{})});try{const raw=geo.index?geo.toNonIndexed():geo;try{const a=Array.from(raw.getAttribute('position').array),theta=odd?Math.PI/20:0,c=Math.cos(theta),sn=Math.sin(theta);return positionsShape(a.map((v,i)=>{const k=i-i%3;return i%3===0?a[k]*c-a[k+2]*sn+x:i%3===2?a[k]*sn+a[k+2]*c:v-14;}),`${id}-spur`,'Native transfer spur','#e8b76c');}finally{if(raw!==geo)raw.dispose();}}finally{geo.dispose();}};
 // Keep all original upper geometry. The connected lower chassis adds printed journals.
 const fixed=[next[bi],p('cylinder',2*(d.R+8),2*(d.R+8),4,0,0,-22),p('box',E+24,36,4,(E+24)/2,0,-22)];
 for(const x of [-d.R*.7,d.R*.7])for(const z of [-d.R*.7,d.R*.7])fixed.push(p('cylinder',10,10,22.1,x,z,-22));
 const cuts=[C,E].map(x=>mountObjectSolid(p('cylinder',d.b.bore+2*gap,d.b.bore+2*gap,6,x,0,-23),r));
 for(let i=1;i<4;i++){const x=C+i*24;fixed.push(p('cylinder',14,14,3.8,x,0,-18),p('cylinder',8,8,10.2,x,0,-18));cuts.push(kitBore(r,4,6.4,-7.8,x));}
 for(const z of [-16,16]){fixed.push(p('cylinder',10,10,d.armBase+18,E+18,z,-22));cuts.push(kitBore(r,4,8.4,d.armBase,E+18,z));}
 next[bi]={...mesh(fixed,cuts,'Fixed base and under-base transfer chassis','base'),id:next[bi].id,sideDriveRole:'base'};
 const extension=(x:number)=>p('cylinder',d.b.bore,d.b.bore,28,x,0,-21.8);
 const keyed=(clearance:number)=>kitBody(r,[p('cylinder',d.b.bore+2*clearance,d.b.bore+2*clearance,28,C,0,-21.8)],[mountObjectSolid(p('box',20,30,30,C+d.b.bore/2-2+clearance+10,0,-22.8),r)]);
 const stem=keyed(0),receiverRaw=kitBore(r,4,10.3,8),receiverTurn=receiverRaw.rotate([0,0,-90]),receiver=receiverTurn.translate([C,-5.5,0]);receiverRaw.delete();receiverTurn.delete();
 const upper=kitBody(r,[oldShaft]),joined=upper.add(stem),cut=joined.subtract(receiver);
 try{next[si]={...kitMesh(cut,oldShaft.id,'Side pinion with lower D-keyed journal','#e8b76c'),sideDriveRole:'shaft'};}finally{upper.delete();stem.delete();joined.delete();cut.delete();}
 const headRaw=mountObjectSolid(p('cylinder',10,10,6),r),headTurn=headRaw.rotate([0,0,-90]),headPocket=headTurn.translate([C+8,-5.5,0]);headRaw.delete();headTurn.delete();
 const socket=keyed(gap),wheel=kitBody(r,[spur(C,false),p('cylinder',16,16,6.8,C,0,-8.1)],[socket,receiver,headPocket]);
 try{next.push({...kitMesh(wheel,`${id}-transfer-wheel`,'Separate keyed lower transfer wheel','#e8b76c'),sideDriveRole:'transfer-wheel'});}finally{wheel.delete();}
 const wheelBolt=kitFastener(`${id}-transfer-wheel-bolt`,4,10,8);Object.assign(wheelBolt,{x:C+8-wheelBolt.height/2+(wheelBolt.threadHeadHeight??2.4),elevation:-5.5-wheelBolt.height/2,rotationX:180,rotationZ:90,sideDriveRole:'transfer-wheel-bolt'});next.push(wheelBolt);

 // Crop a copy to its journal/key/thread envelope, excluding the upper pinion teeth.
 const original=mountObjectSolid(oldShaft,r),envelope=mountObjectSolid(p('cylinder',d.b.bore+1.2,d.b.bore+1.2,d.armLevel+12,C,0,0),r),cropped=original.intersect(envelope),moved=cropped.translate([96,0,0]);
 let neck:WorkplaneShape;try{neck=kitMesh(moved,`${id}-outer-neck`,'Outboard keyed shaft');}finally{original.delete();envelope.delete();cropped.delete();moved.delete();}
 next.push({...mesh([neck,extension(E),spur(E,false)],[],'Outboard input shaft and transfer wheel','transfer-input','#e8b76c'),sideDriveRole:'transfer-input'});
 for(let i=1;i<4;i++){const x=C+i*24;next.push({...spur(x,i%2===1,8+2*gap),id:`${id}-transfer-idler-${i}`,name:`Under-base transfer idler ${i}`,sideDriveRole:`transfer-idler-${i}` as WorkplaneShape['sideDriveRole']});next.push({...kitFastener(`${id}-transfer-cap-${i}`,4,6,14),x,rotationX:180,elevation:-13.8,sideDriveRole:'transfer-cap'});}
 const support=mesh([p('cylinder',d.b.bore+10,d.b.bore+10,4,E,0,d.armBase-4),p('box',24,42,4,E+12,0,d.armBase-4)],[mountObjectSolid(p('cylinder',d.b.bore+2*gap,d.b.bore+2*gap,6,E,0,d.armBase-5),r),...[-16,16].map(z=>mountObjectSolid(p('cylinder',4.8,4.8,6,E+18,z,d.armBase-5),r))],'Removable outboard journal support','transfer-support');next.push({...support,sideDriveRole:'transfer-support'});
 for(const [i,z]of [-16,16].entries())next.push({...kitFastener(`${id}-transfer-bolt-${i}`,4,8,10),x:E+18,z,rotationX:180,elevation:d.armBase-8,sideDriveRole:'transfer-bolt'});
 for(const part of next)if(['arm','arm-nut','grip','grip-cap'].includes(part.sideDriveRole??''))part.x+=96;
 // Lift every original datum together, retaining the fixed tree and all upper motion.
 return next.map(part=>({...part,elevation:(part.elevation??0)+22}));
}
