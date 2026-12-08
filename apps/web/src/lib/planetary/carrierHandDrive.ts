import type {ManifoldToplevel} from 'manifold-3d';
import type {WorkplaneShape} from '@/types/layerling';
import type {AxialCartridgeState} from './axialCartridgeModel';
import {carrierHandDriveMeasures} from './carrierHandDriveModel';
import {carrierGearboxMeasures} from './carrierGearbox';
import {carrierDisplayMeasures} from './carrierDisplayModel';
import {createGearGeometry} from '@/lib/gearGeometry';
import {positionsShape} from '@/lib/terrain/manufacturing';
import {kitPrimitive as p,kitBody,kitMesh,kitHex,kitBore,kitFastener} from './crankMount';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
function spur(s:AxialCartridgeState,r:ManifoldToplevel,x:number,odd:boolean,bore=0){
 const d=carrierHandDriveMeasures(s),diameter=d.module*(d.teeth+2),geo=createGearGeometry({width:diameter,depth:diameter,height:6,teeth:d.teeth,gearType:'spur',gearProfile:'involute',gearPressureAngle:20,gearBacklash:s.normalGap/Math.cos(Math.PI/9),centerHoleSize:bore,centerHoleMinimumWall:2});
 try{const raw=geo.index?geo.toNonIndexed():geo;try{const a=Array.from(raw.getAttribute('position').array),angle=odd?Math.PI/d.teeth:0,c=Math.cos(angle),z=Math.sin(angle);return mountObjectSolid(positionsShape(a.map((v,i)=>{const k=i-i%3;return i%3===0?a[k]*c-a[k+2]*z+x:i%3===1?v+d.gearBottom:a[k]*z+a[k+2]*c;}),'hand-gear','Native hand-input spur','#e8b76c'),r);}finally{if(raw!==geo)raw.dispose();}}finally{geo.dispose();}
}
/** Low-level input transmission stays under the fixed housing, outside all carrier towers. */
export function addCarrierHandDrive(parts:WorkplaneShape[],s:AxialCartridgeState,orbit:number,r:ManifoldToplevel,id:string){
 const d=carrierHandDriveMeasures(s),display=carrierDisplayMeasures(s),bearing=carrierGearboxMeasures(s,orbit),C=d.axis,armBase=bearing.sunShoulder,armTop=armBase+8,radius=s.crankRadius??30,gap=s.journalClearance??.25;
 const next=[...parts],housingIndex=next.findIndex(p=>p.axialCartridgeRole==='housing'),sunIndex=next.findIndex(p=>p.axialCartridgeRole==='sun'),knobIndex=next.findIndex(p=>p.axialCartridgeRole==='input-knob');
 const mesh=(add:WorkplaneShape[],cuts:ReturnType<typeof mountObjectSolid>[],partId:string,name:string,color='#777777')=>{const body=kitBody(r,add,cuts);try{return kitMesh(body,partId,name,color);}finally{body.delete();}};
 const fixed=[next[housingIndex],p('cylinder',s.diameter+20,s.diameter+20,4,0,0,-22),p('box',C+30,48,4,(C+30)/2,0,-22)];
 for(const x of [-s.diameter*.375,s.diameter*.375])for(const z of [-s.diameter*.35,s.diameter*.35])fixed.push(p('cylinder',10,10,22.1,x,z,-22));
 const hasBackdrop=s.displayDeck||s.outputMotion&&s.outputMotion!=='none'||s.artwork?.length;
 if(hasBackdrop){fixed.push(p('box',s.diameter+100,20,4,0,display.backZ,-22),p('box',20,Math.abs(display.backZ)+4,4,0,display.backZ/2,-22));for(const x of [-s.diameter/3,s.diameter/3])fixed.push(p('cylinder',10,10,22.1,x,display.backZ,-22));}
 fixed.push(p('cylinder',14,14,4-(s.totalAxialGap/2+.2),0,0,-18));
 const housingCuts=[mountObjectSolid(p('cylinder',10+2*gap,10+2*gap,10,0,0,-23),r),mountObjectSolid(p('cylinder',10+2*gap,10+2*gap,6,C,0,-23),r)];
 for(let i=1;i<=3;i++){const x=i*d.step;fixed.push(p('cylinder',14,14,3.8,x,0,-18),p('cylinder',10,10,10.2,x,0,-18));housingCuts.push(kitBore(r,4,6.4,-7.8,x),mountObjectSolid(p('cylinder',4.5,4.5,.5,x,0,-7.95),r));}
 for(const z of [-16,16]){fixed.push(p('cylinder',10,10,30,C+24,z,-22));housingCuts.push(kitBore(r,4,8.4,12,C+24,z));}
 next[housingIndex]={...mesh(fixed,housingCuts,next[housingIndex].id,'Fixed housing and outside-crank chassis','#8b68bd'),axialCartridgeRole:'housing'};
 // The sun drops through the housing; its lower D-keyed wheel is a separate retained part.
 const dSection=(diameter:number,flat:number,height:number,y:number)=>kitBody(r,[p('cylinder',diameter,diameter,height,0,0,y)],[mountObjectSolid(p('box',20,30,height+2,flat-diameter/2+10,0,y-1),r)]);
 const stem=dSection(10,8,26.1,-21.8),rawReceiver=kitBore(r,4,7.1,8),turnedReceiver=rawReceiver.rotate([0,0,-90]),receiver=turnedReceiver.translate([0,-5,0]);rawReceiver.delete();turnedReceiver.delete();
 const sunBody=kitBody(r,[next[sunIndex]],[receiver]);const sunJoined=sunBody.add(stem);
 // Cut the same receiver into the added stem, rather than leave an unthreaded solid below it.
 const receiverRaw=kitBore(r,4,7.1,8),receiverTurn=receiverRaw.rotate([0,0,-90]),stemCut=receiverTurn.translate([0,-5,0]),sunFinal=sunJoined.subtract(stemCut);receiverRaw.delete();receiverTurn.delete();stemCut.delete();
 try{next[sunIndex]={...kitMesh(sunFinal,next[sunIndex].id,'Sun with underside D-keyed input journal','#7351ab'),axialCartridgeRole:'sun'};}finally{stem.delete();sunBody.delete();sunJoined.delete();sunFinal.delete();}
 const wheel=spur(s,r,0,false),socket=dSection(10+2*gap,8+2*gap,14,-15),wheelReceiverRaw=kitBore(r,4,7.1,8),wheelReceiverTurn=wheelReceiverRaw.rotate([0,0,-90]),wheelReceiver=wheelReceiverTurn.translate([0,-5,0]),wheelBody=kitBody(r,[p('cylinder',16,16,6.1,0,0,-8.1)],[ ]),wheelJoined=wheelBody.add(wheel),socketCut=wheelJoined.subtract(socket),wheelThreaded=socketCut.subtract(wheelReceiver),headRaw=mountObjectSolid(p('cylinder',8,8,5.5),r),headTurn=headRaw.rotate([0,0,-90]),headPocket=headTurn.translate([8,-5,0]),wheelFinal=wheelThreaded.subtract(headPocket);headRaw.delete();headTurn.delete();headPocket.delete();wheelReceiverRaw.delete();wheelReceiverTurn.delete();
 try{next.push({...kitMesh(wheelFinal,`${id}-drive-wheel`,'Separate D-keyed sun input wheel','#e8b76c'),axialCartridgeRole:'drive-wheel'});}finally{wheel.delete();socket.delete();wheelReceiver.delete();wheelBody.delete();wheelJoined.delete();socketCut.delete();wheelThreaded.delete();wheelFinal.delete();}
 const wheelBolt=kitFastener(`${id}-wheel-bolt`,4,6.8);Object.assign(wheelBolt,{rotationX:180,rotationZ:90,x:8-wheelBolt.height/2+(wheelBolt.threadHeadHeight??2.4),z:0,elevation:-5-wheelBolt.height/2,axialCartridgeRole:'wheel-bolt'});next.push(wheelBolt as WorkplaneShape);
 next[knobIndex]={...next[knobIndex],id:`${id}-input-spacer`,name:'Keyed input retaining spacer',color:'#777777',axialCartridgeRole:'input-spacer'};
 const gear=spur(s,r,C,false),shaftBody=kitBody(r,[p('cylinder',10,10,armBase+21.8,C,0,-21.8),p('cylinder',12,12,1.8,C,0,-17.8),p('cylinder',12,12,15.8,C,0,-8),{...kitHex(8,8.1,armBase-.1),x:C}], [kitBore(r,4,7,armTop,C),mountObjectSolid(p('cylinder',4.5,4.5,.5,C,0,armTop-.15),r)]),shaft=shaftBody.add(gear);
 try{next.push({...kitMesh(shaft,`${id}-drive-pinion`,'Outside crank input shaft and spur','#e8b76c'),axialCartridgeRole:'drive-pinion'});}finally{gear.delete();shaftBody.delete();shaft.delete();}
 const support=mesh([p('cylinder',24,24,4,C,0,8),p('box',24,44,4,C+12,0,8)],[mountObjectSolid(p('cylinder',10+2*gap,10+2*gap,6,C,0,7),r),...[-16,16].map(z=>mountObjectSolid(p('cylinder',4.8,4.8,6,C+24,z,7),r))],`${id}-drive-support`,'Removable outside input bearing support');next.push({...support,axialCartridgeRole:'drive-support'});
 for(const [i,z] of [-16,16].entries())next.push({...kitFastener(`${id}-drive-bolt-${i}`,4,8,10),x:C+24,z,rotationX:180,elevation:4,axialCartridgeRole:'drive-bolt'});
 for(let i=1;i<=3;i++){
  const x=i*d.step,body=spur(s,r,x,i%2===1,10+2*gap);try{next.push({...kitMesh(body,`${id}-drive-idler-${i}`,`Input transfer idler ${i}`,'#e8b76c'),axialCartridgeRole:'drive-idler'});}finally{body.delete();}
  next.push({...kitFastener(`${id}-idler-cap-${i}`,4,6,14),x,z:0,rotationX:180,elevation:-13.8,axialCartridgeRole:'idler-cap'});
 }
 const crank=mesh([p('cylinder',24,24,8,C,0,armBase,12),p('box',radius,14,5,C+radius/2,0,armBase+3),p('cylinder',14,14,5,C+radius,0,armBase+3),p('cylinder',10,10,20.7,C+radius,0,armTop-.2)],[mountObjectSolid({...kitHex(8+2*gap,10,armBase-1),x:C},r),kitBore(r,6,8.4,armTop+20.5,C+radius),mountObjectSolid(p('cylinder',6.5,6.5,.5,C+radius,0,armTop+20.35),r)],`${id}-outside-crank`,'Accessible outside hand crank','#e8b76c');next.push({...crank,axialCartridgeRole:'input-knob'});
 next.push({...kitFastener(`${id}-drive-cap`,4,6.9,12),x:C,z:0,rotationX:180,elevation:armTop-6.9,axialCartridgeRole:'drive-cap'});
 const grip=mesh([p('cylinder',18,18,20,C+radius,0,armTop+.25)],[mountObjectSolid(p('cylinder',10+2*gap,10+2*gap,22,C+radius,0,armTop-.75),r)],`${id}-outside-grip`,'Outside free-spinning crank grip','#39a1bb');next.push({...grip,axialCartridgeRole:'crank-grip'});
 next.push({...kitFastener(`${id}-outside-grip-cap`,6,8,14),x:C+radius,z:0,rotationX:180,elevation:armTop+20.5-8,axialCartridgeRole:'grip-cap'});
 // A conservative full-turn hand annulus includes the space around, above and below the grip.
 const outer=mountObjectSolid(p('cylinder',2*(radius+d.handRadius),2*(radius+d.handRadius),36,C,0,armTop+10.25-18),r),inner=mountObjectSolid(p('cylinder',2*Math.max(.1,radius-d.handRadius),2*Math.max(.1,radius-d.handRadius),38,C,0,armTop+10.25-19),r),hand=outer.subtract(inner);outer.delete();inner.delete();
 try{for(const part of next){if(['input-knob','crank-grip','grip-cap','drive-pinion','drive-cap'].includes(part.axialCartridgeRole??''))continue;const body=mountObjectSolid(part,r);try{const a=hand.boundingBox(),b=body.boundingBox();if(a.max.some((v,k)=>v<=b.min[k])||b.max.some((v,k)=>v<=a.min[k]))continue;const overlap=body.intersect(hand);try{if(overlap.volume()>.03)throw Error(`Hand access is obstructed by ${part.name}. Move the artwork or revise its size.`);}finally{overlap.delete();}}finally{body.delete();}}}finally{hand.delete();}
 // All datums are lifted together; print layout later grounds each physical part independently.
 return next.map(p=>({...p,elevation:(p.elevation??0)+d.lift}));
}
