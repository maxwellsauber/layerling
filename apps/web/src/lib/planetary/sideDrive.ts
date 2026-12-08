import {addSideDriveTransmission} from './sideDriveTransmission';
import {bundleAtDatums} from './placement';
import {addSideDriveStory} from './sideDriveStory';
import {buildSideDriveClicker,expectedSideDriveClickerContact} from './sideDriveClicker';
import {addSideDriveDisplay} from './sideDriveDisplay';
import {makeSideDriveMount,mountSideDriveArtwork} from './sideDriveMounts';
import type {ManifoldToplevel,Manifold} from 'manifold-3d';
import type {WorkplaneShape} from '@/types/layerling';
import {createGearGeometry} from '@/lib/gearGeometry';
import {frameFastener} from '@/lib/displayFrame/fasteners';
import {threadNaturalFootprint,threadSettings} from '@/lib/threadGeometry';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
import {restoreGroupedChildren} from '@/lib/editorBooleans';
import {boundsForShapes} from '@/lib/editorMeshCore';
import {bundle,positionsShape} from '@/lib/terrain/manufacturing';
import {buildPlanetary} from './geometry';
import {planetaryKey,solvePlanetary,outerPlanetaryState} from './model';
import {applyPlanetaryAttachments} from './attachments';
import {kitPrimitive as primitive,kitHex,kitBody,kitMesh,kitBore,kitFastener} from './crankMount';
import {sideDriveMeasures,sideDriveGrip,sideDriveMechanism,sideDriveKey,type SideDriveState} from './sideDriveModel';

export type SideDriveRole='upper-flange'|'upper-flange-bolt'|'artwork-post'|'upper-column'|'upper-column-bolt'|'transfer-wheel'|'transfer-wheel-bolt'|'upper-second-wave-arm'|'upper-second-wave-cap'|'transfer-input'|'transfer-idler-1'|'transfer-idler-2'|'transfer-idler-3'|'transfer-cap'|'transfer-support'|'transfer-bolt'|'upper-wave-arm'|'upper-wave-cap'|'upper-cam'|'upper-cam-bolt'|'upper-deck'|'upper-deck-bolt'|'upper-guide'|'upper-bolt'|'upper-slider'|'upper-rod'|'upper-cap'|'mechanism'|'base'|'lower-bushing'|'upper-bushing'|'bearing-cap'|'shaft'|'arm'|'arm-nut'|'grip'|'grip-cap'|'cap-bolt'|'sun-cap'|'coupler'|'motor-plate'|'motor-bolt'|'clamp-screw'|'artwork'|'artwork-screw'|'clicker'|'clicker-bolt';
function role(shape:WorkplaneShape,value:SideDriveRole){return {...shape,sideDriveRole:value};}
function rod(d:number,height:number,id:string):WorkplaneShape{
 const part=frameFastener({screwDiameter:d,threadPitch:d>=6?2:d>=4?1.2:.6,threadClearance:.25},id,height,'bore');
 Object.assign(part,{threadRole:'rod',threadClearance:0,threadAxialClearance:0,threadChamfer:.2});Object.assign(part,threadNaturalFootprint(threadSettings(part)));return part;
}
function dSection(d:number,flat:number,height:number,x:number,y:number,r:ManifoldToplevel,clearance=0){
 return kitBody(r,[primitive('cylinder',d+2*clearance,d+2*clearance,height,x,0,y)],[mountObjectSolid(primitive('box',d*2,d*3,height+2,x+(flat-d/2+clearance)+d,0,y-1),r)]);
}
/** Radial capsule slot joining the minimum and maximum square-pattern corners. */
function motorMountHole(s:SideDriveState,r:ManifoldToplevel,C:number,motorFace:number,x:number,z:number){
 const travel=s.motorPatternAdjustment??0;
 if(!travel)return mountObjectSolid(primitive('cylinder',s.motorHole,s.motorHole,6,C+x*s.motorPattern/2,z*s.motorPattern/2,motorFace-5),r);
 const a=mountObjectSolid(primitive('cylinder',s.motorHole,s.motorHole,6,C+x*(s.motorPattern-travel)/2,z*(s.motorPattern-travel)/2,motorFace-5),r),b=mountObjectSolid(primitive('cylinder',s.motorHole,s.motorHole,6,C+x*(s.motorPattern+travel)/2,z*(s.motorPattern+travel)/2,motorFace-5),r);
 const both=a.add(b);try{return both.hull();}finally{a.delete();b.delete();both.delete();}
}
function gear(d:number,teeth:number,height:number,hole:number,gap:number,angle:number,x:number,y:number,r:ManifoldToplevel){
 const geo=createGearGeometry({width:d,depth:d,height,teeth,gearType:'spur',gearProfile:'involute',gearPressureAngle:20,gearBacklash:gap/Math.cos(Math.PI/9),centerHoleSize:hole,...(hole?{centerHoleMinimumWall:2}:{})});
 try{const raw=geo.index?geo.toNonIndexed():geo;try{const a=Array.from(raw.getAttribute('position').array),c=Math.cos(angle),s=Math.sin(angle),vertices=a.map((v,i)=>{const k=i-i%3;return i%3===0?a[k]*c-a[k+2]*s+x:i%3===2?a[k]*s+a[k+2]*c:v+y;});return mountObjectSolid(positionsShape(vertices,'gear','Native spur gear','#7351ab'),r);}finally{if(raw!==geo)raw.dispose();}}finally{geo.dispose();}
}
/** Complete fixed side-input assembly; print positions and preview are distinct. */
export function buildSideDrive(s:SideDriveState,r:ManifoldToplevel,id='side-drive'):WorkplaneShape{
 if(s.artwork)s={...s,artwork:s.artwork.map(a=>a.id.startsWith('forest-backdrop-')&&a.target==='base'&&Math.abs(a.z-(-s.diameter/2-12+2.5))<.001?{...a,target:'backdrop' as const,z:0}:a)};
 if(!s.motor&&s.reinforcedGrip===undefined)s={...s,reinforcedGrip:true};
 if(s.concentric&&s.upperToothRamp===undefined)s={...s,upperToothRamp:true};
 const m=sideDriveMeasures(s),{b,axis:C,bottom:Y,topSeat:T,armBase:A,armLevel:L,threadDiameter:D}=m;
 const journal=b.bore+(b.purchased?.02:0),flat=b.bore-2*Math.min(1,b.bore*.2),upperTop=T+b.width,armTop=L+4;
 const rotorState=sideDriveMechanism(s),rotor=buildPlanetary(rotorState,`${id}-rotor`,r),rp=restoreGroupedChildren(rotor);
 const sun=kitBody(r,[rp[0]],[mountObjectSolid(kitHex(10+2*s.clearance,s.height+2,-1),r)]);try{rp[0]=kitMesh(sun,rp[0].id,'Keyed stationary sun',rp[0].color);}finally{sun.delete();}
 const driven=s.concentric?s.planets+2:1;
 const external=gear(s.module*(m.wheelTeeth+2),m.wheelTeeth,6,2*(m.R-1.2),s.normalGap,0,0,0,r),ring=mountObjectSolid(rp[driven],r),joined=ring.add(external);
 try{rp[driven]=kitMesh(joined,rp[driven].id,'Externally driven ring',rp[driven].color);}finally{external.delete();ring.delete();joined.delete();}
 if(s.concentric){
  const innerR=s.diameter/2,rise=m.upperRampRise,start=s.height+1;
  let flange=gear(s.module*(m.innerWheelTeeth+2),m.innerWheelTeeth,6+rise,2*(innerR-1.2),s.normalGap,0,0,start,r);
  if(rise>0){
   // Annular 45-degree envelope grows from BOTH faces of the supporting wall.
   // Intersect the native tooth extrusion: no gear/profile scaling or filled valleys.
   const rawOuter=r.Manifold.cylinder(rise,innerR,innerR+rise,192),outerTurned=rawOuter.rotate([-90,0,0]),outer=outerTurned.translate([0,start,0]);
   const rawInner=r.Manifold.cylinder(rise,innerR-1.2,Math.max(0,innerR-1.2-rise),192),innerTurned=rawInner.rotate([-90,0,0]),inner=innerTurned.translate([0,start,0]);
   const ramp=outer.subtract(inner),full=mountObjectSolid(primitive('cylinder',2*(innerR+rise+.1),2*(innerR+rise+.1),6.1,0,0,m.upperGearBottom,192),r),envelope=ramp.add(full);
   try{const clipped=flange.intersect(envelope);flange.delete();flange=clipped;}finally{rawOuter.delete();outerTurned.delete();outer.delete();rawInner.delete();innerTurned.delete();inner.delete();ramp.delete();full.delete();envelope.delete();}
  }
  const web=kitBody(r,[primitive('cylinder',s.diameter,s.diameter,s.height+1.1)],[mountObjectSolid(primitive('cylinder',2*(innerR-1.2),2*(innerR-1.2),s.height+3,0,0,-1),r)]),body=mountObjectSolid(rp[1],r),a=body.add(web),b=a.add(flange);
  try{rp[1]=kitMesh(b,rp[1].id,rise?'Coupled intermediate ring with 45° upper tooth lead-in':'Coupled intermediate ring with upper drive flange',rp[1].color);}finally{body.delete();web.delete();flange.delete();a.delete();b.delete();}
 }
 if(m.lowerConcentric){const body=mountObjectSolid(rp[1],r),flip=body.mirror([0,1,0]),placed=flip.translate([0,s.height,0]);try{rp[1]=kitMesh(placed,rp[1].id,'Intermediate ring with underside drive flange',rp[1].color);}finally{body.delete();flip.delete();placed.delete();}}
 if(s.artwork?.length){
  const innerState={...rotorState,attachments:s.artwork.filter(a=>!a.connector&&a.target!=='base'&&a.target!=='backdrop'&&!a.target.startsWith('outer-')&&a.target!=='all-outer-planets') as import('./model').PlanetaryAttachment[]};
  const inner=applyPlanetaryAttachments(rp.slice(0,s.planets+2),innerState,solvePlanetary(innerState),r);rp.splice(0,inner.length,...inner);
  if(s.concentric){const outer=outerPlanetaryState({...rotorState,attachments:s.artwork.filter(a=>!a.connector&&a.target!=='base') as import('./model').PlanetaryAttachment[]}),q=solvePlanetary(outer),indices=[1,s.planets+2,...Array.from({length:s.outerPlanets},(_,i)=>s.planets+3+i)],decorated=applyPlanetaryAttachments(indices.map(i=>rp[i]),outer,q,r);indices.forEach((index,i)=>rp[index]=decorated[i]);}
 }
 if(s.clicker)rp[driven]={...rp[driven],sideDriveContactTrack:true};
 let mechanism=bundleAtDatums(rp,rotor.id,'Planetary mechanism with external drive');mechanism.elevation=(mechanism.elevation??0)+Y;mechanism.planetaryAxis=[-mechanism.x,-mechanism.z];
 const postX=C+b.od/2+3,postZ=Math.max(m.pinionPitch,s.concentric?m.innerPinionTeeth*s.module/2:0)+s.module+12,seatRadius=b.od/2+4;
 const motorPost=m.motorPost,motorFace=A+24+s.motorFaceGap;
 const basePieces=[primitive('cylinder',2*(m.R+8),2*(m.R+8),6),primitive('box',C+seatRadius+4-(m.R-5),2*(postZ+7),6,(m.R-5+C+seatRadius+4)/2),primitive('cylinder',16,16,Y-6+.1,0,0,5.9),kitHex(10,Y+s.height-6-.4,5.9),primitive('cylinder',seatRadius*2,seatRadius*2,b.width+1,C,0,6),...[-1,1].map(sign=>primitive('box',12,12,T-1-6,postX,sign*postZ,6))];
 const baseCuts=[kitBore(r,6,8.5,Y+s.height),mountObjectSolid(primitive('cylinder',b.od+.2,b.od+.2,b.width+.3,C,0,7),r),mountObjectSolid(primitive('cylinder',b.od-3,b.od-3,8,C,0,-.5),r),...[-1,1].map(sign=>kitBore(r,6,12,T+3,postX,sign*postZ)),...[-1,1].map(sign=>mountObjectSolid(primitive('cylinder',5,5,8,0,sign*(m.R+1),-1),r))];
 if(s.motor){basePieces.push(primitive('box',C+motorPost+7-(m.R-5),2*(motorPost+7),6,(m.R-5+C+motorPost+7)/2),...[-1,1].map(sign=>primitive('box',12,12,motorFace-4-6,C+motorPost,sign*motorPost,6)));baseCuts.push(...[-1,1].map(sign=>kitBore(r,6,12,motorFace,C+motorPost,sign*motorPost)));}
 const baseBody=kitBody(r,basePieces,baseCuts);let base:WorkplaneShape;try{base=kitMesh(baseBody,`${id}-base`,'Fixed base with keyed sun and side-shaft supports');}finally{baseBody.delete();}
 base=addSideDriveDisplay(base,s,r);
 const clicker=buildSideDriveClicker(base,s,r,id);base=clicker.base;
 if(s.artwork?.some(a=>a.target==='base'||a.target==='backdrop')){
  const state={...rotorState,height:6,attachments:s.artwork.filter(a=>!a.connector&&(a.target==='base'||a.target==='backdrop')).map(a=>({...a,target:'sun' as const,z:a.target==='backdrop'?-(m.R+(s.upperStory?20:12))+2.5+a.z:a.z}))};
  base=applyPlanetaryAttachments([base],state,solvePlanetary(rotorState),r)[0];
 }
 const mountedArtwork=mountSideDriveArtwork(rp,base,s,r,id);base=mountedArtwork.base;
 if(s.artwork?.some(a=>a.connector)){mechanism=bundleAtDatums(mountedArtwork.parts,rotor.id,'Planetary mechanism with removable artwork');mechanism.elevation=(mechanism.elevation??0)+Y;mechanism.planetaryAxis=[-mechanism.x,-mechanism.z];}
 let guard:WorkplaneShape|undefined;
 if(s.guard){
  const radius=Math.max(m.pinionPitch,s.concentric?m.innerPinionTeeth*s.module/2:0)+s.module+3.2;
  const shell=kitBody(r,[primitive('cylinder',radius*2,radius*2,T-Y+.6,C,0,Y-.5)],[mountObjectSolid(primitive('cylinder',(radius-2.4)*2,(radius-2.4)*2,T-Y+3,C,0,Y-1),r),mountObjectSolid(primitive('box',radius*2,radius*4,T-Y+3,C-radius,0,Y-1),r)]);
  try{guard=kitMesh(shell,`${id}-guard-tool`,'Partial pinion guard');}finally{shell.delete();}
 }
 const capBody=kitBody(r,[...(guard?[guard,primitive('box',(Math.max(m.pinionPitch,s.concentric?m.innerPinionTeeth*s.module/2:0)+s.module+5),6,4,C+(Math.max(m.pinionPitch,s.concentric?m.innerPinionTeeth*s.module/2:0)+s.module+5)/2,0,T-1)]:[]),primitive('cylinder',seatRadius*2,seatRadius*2,b.width+1,C,0,T-1),primitive('box',postX-C+12,2*(postZ+6),4,(C+postX+6)/2,0,T-1)],[mountObjectSolid(primitive('cylinder',b.od+.2,b.od+.2,b.width+1,C,0,T),r),mountObjectSolid(primitive('cylinder',b.od-3,b.od-3,b.width+3,C,0,T-2),r),...[-1,1].map(sign=>mountObjectSolid(primitive('cylinder',6.6,6.6,6,postX,sign*postZ,T-2),r))]);
 let cap:WorkplaneShape;try{cap=kitMesh(capBody,`${id}-bearing-cap`,'Removable upper shaft support');}finally{capBody.delete();}
 const pinion=gear(s.module*(s.pinionTeeth+2),s.pinionTeeth,6,0,s.normalGap,Math.PI-Math.PI/s.pinionTeeth,C,Y,r);
 const shaftPieces=[primitive('cylinder',journal,journal,A-6,C,0,6),primitive('cylinder',b.bore+1,b.bore+1,Y-(7+b.width+.25),C,0,7+b.width+.25),primitive('cylinder',b.bore+1,b.bore+1,T-.25-(Y+6),C,0,Y+6)];
 const key=dSection(b.bore,flat,armTop-A+.1,C,A-.1,r),thread=rod(D,4,`${id}-input-thread`);thread.x=C;thread.elevation=armTop;
 if(s.concentric){const upper=gear(s.module*(m.innerPinionTeeth+2),m.innerPinionTeeth,6,0,s.normalGap,Math.PI-Math.PI/m.innerPinionTeeth,C,m.lowerConcentric?m.lowerDriveBottom:Y+m.upperGearBottom,r);try{shaftPieces.push(kitMesh(upper,`${id}-upper-pinion`,'Upper intermediate drive pinion'));}finally{upper.delete();}}
 const shaft=kitBody(r,shaftPieces);let all:Manifold;
 try{const first=shaft.add(pinion),second=first.add(key),native=mountObjectSolid(thread,r);try{all=second.add(native);}finally{first.delete();second.delete();native.delete();}}finally{shaft.delete();pinion.delete();key.delete();}
 let shaftShape:WorkplaneShape;try{shaftShape=kitMesh(all!,`${id}-shaft`,'Side pinion, journals, keyed input and retaining thread','#e8b76c');}finally{all!.delete();}
 let parts:WorkplaneShape[]=[role(mechanism,'mechanism'),role(base,'base'),role(cap,'bearing-cap'),role(shaftShape,'shaft'),...mountedArtwork.extras,...clicker.parts];
 if(!b.purchased)for(const [i,y]of [7,T].entries()){
  const body=kitBody(r,[primitive('cylinder',b.od,b.od,b.width,C,0,y)],[mountObjectSolid(primitive('cylinder',b.bore+2*s.clearance,b.bore+2*s.clearance,b.width+2,C,0,y-1),r)]);
  try{parts.push(role(kitMesh(body,`${id}-bushing-${i}`,`${i?'Upper':'Lower'} printed slip bushing`),i?'upper-bushing':'lower-bushing'));}finally{body.delete();}
 }
 const sunCap=kitFastener(`${id}-sun-cap`,6,8.1,18);Object.assign(sunCap,{rotationX:180,elevation:Y+s.height-8.1});const centerpiece=s.artwork?.find(a=>a.target==='centerpiece');
 if(centerpiece){
  // Mount on the stationary retaining screw, not the sun bore/key or a moving ring.
  // Tighten the screw first, then fit the independent keyed ornament and cross screw.
  const face=boundsForShapes([sunCap]).maxY;
  const mount=makeSideDriveMount(sunCap,centerpiece,0,0,face,r,`${id}-${centerpiece.id}`);
  mount.cap.sideDriveAttachmentKey=`${centerpiece.id}:-2`;mount.bolt.sideDriveAttachmentKey=`${centerpiece.id}:-2`;
  parts.push(role(s.layout==='assembled'?bundleAtDatums([{...mount.mounted,id:`${sunCap.id}-body`},mount.cap,mount.bolt],sunCap.id,'Stationary centerpiece mount and sun retainer'):mount.mounted,'sun-cap'));
  if(s.layout==='print')parts.push(mount.cap,mount.bolt);
 }else parts.push(role(sunCap,'sun-cap'));
 for(const [i,sign]of [-1,1].entries()){const bolt=kitFastener(`${id}-bearing-bolt-${i}`,6,11.6);Object.assign(bolt,{x:postX,z:sign*postZ,rotationX:180,elevation:T+3-11.6});parts.push(role(bolt,'cap-bolt'));}
 const gripDimensions=sideDriveGrip(s);
 const crankEnd=C+s.reach,shoulder=L+4+s.gripHeight+.4;
 if(!s.motor){
  const bore=dSection(b.bore,flat,armTop-A+2,C,A-1,r,s.clearance);
  const armBody=kitBody(r,[primitive('cylinder',Math.max(14,b.bore+6),Math.max(14,b.bore+6),armTop-A,C,0,A),primitive('box',s.reach,12,4,C+s.reach/2,0,L),primitive('cylinder',12,12,4,crankEnd,0,L),primitive('cylinder',gripDimensions.journal,gripDimensions.journal,s.gripHeight+.5,crankEnd,0,L+3.9)],[bore,kitBore(r,gripDimensions.screw,gripDimensions.length+.4,shoulder,crankEnd),mountObjectSolid(primitive('cylinder',gripDimensions.screw+.5,gripDimensions.screw+.5,.5,crankEnd,0,shoulder-.15),r)]);
  try{parts.push(role(kitMesh(armBody,`${id}-arm`,'Removable fixed-axis hand crank'),'arm'));}finally{armBody.delete();}
  const nutBore=rod(D,4,`${id}-nut-tool`);Object.assign(nutBore,{threadRole:'bore',threadClearance:Math.min(.25,D*.05),threadAxialClearance:.1});Object.assign(nutBore,threadNaturalFootprint(threadSettings(nutBore)));nutBore.x=C;nutBore.elevation=armTop;
  const nut=kitBody(r,[primitive('cylinder',Math.max(14,b.bore+6),Math.max(14,b.bore+6),4,C,0,armTop,6)],[mountObjectSolid(nutBore,r)]);try{parts.push(role(kitMesh(nut,`${id}-arm-nut`,'Printed crank retaining nut'),'arm-nut'));}finally{nut.delete();}
  const grip=kitBody(r,[primitive('cylinder',gripDimensions.diameter,gripDimensions.diameter,s.gripHeight,crankEnd,0,L+4.2)],[mountObjectSolid(primitive('cylinder',gripDimensions.journal+2*s.clearance,gripDimensions.journal+2*s.clearance,s.gripHeight+2,crankEnd,0,L+3.2),r)]);try{parts.push(role(kitMesh(grip,`${id}-grip`,'Free-turning crank grip'),'grip'));}finally{grip.delete();}
  const gripCap=kitFastener(`${id}-grip-cap`,gripDimensions.screw,gripDimensions.length,gripDimensions.head);Object.assign(gripCap,{x:crankEnd,rotationX:180,elevation:shoulder-gripDimensions.length});parts.push(role(gripCap,'grip-cap'));
 }else{
  const couplerTop=A+24,inputCut=dSection(b.bore,flat,13,C,A-1,r,s.clearance),motorCut=dSection(s.motorShaft,s.motorFlat,11,C,couplerTop-10,r,s.clearance);
  const clampTool=kitBore(r,4,12,12);const clamp=clampTool.rotate([0,0,-90]),lower=clamp.translate([C-2,A+5,0]),upper=clamp.translate([C-2,couplerTop-5,0]);clampTool.delete();clamp.delete();
  const coupler=kitBody(r,[primitive('cylinder',20,20,24,C,0,A)],[inputCut,motorCut,lower,upper,mountObjectSolid(primitive('cylinder',D+.8,D+.8,4.5,C,0,armTop-.25),r)]);try{parts.push(role(kitMesh(coupler,`${id}-coupler`,'Split-interface keyed motor coupling'),'coupler'));}finally{coupler.delete();}
  const width=Math.max(s.motorBody+40,2*motorPost+14,s.motorPattern+(s.motorPatternAdjustment??0)+s.motorHole+8),holes=[mountObjectSolid(primitive('cylinder',s.motorPilot+.5,s.motorPilot+.5,6,C,0,motorFace-5),r),...[-1,1].flatMap(x=>[-1,1].map(z=>motorMountHole(s,r,C,motorFace,x,z))),...[-1,1].map(sign=>mountObjectSolid(primitive('cylinder',6.6,6.6,6,C+motorPost,sign*motorPost,motorFace-5),r))];
  const plate=kitBody(r,[primitive('box',width,width,4,C,0,motorFace-4)],holes);try{parts.push(role(kitMesh(plate,`${id}-motor-plate`,'Custom motor faceplate'),'motor-plate'));}finally{plate.delete();}
  for(const [i,sign]of [-1,1].entries()){const bolt=kitFastener(`${id}-motor-bolt-${i}`,6,11.6);Object.assign(bolt,{x:C+motorPost,z:sign*motorPost,rotationX:180,elevation:motorFace-11.6});parts.push(role(bolt,'motor-bolt'));}
  for(const [i,y]of [A+5,couplerTop-5].entries()){const offset=i===0?flat-b.bore/2:s.motorFlat-s.motorShaft/2,screw=kitFastener(`${id}-clamp-${i}`,4,10-offset);Object.assign(screw,{rotationX:180,rotationZ:90,x:C+10-screw.height/2+(screw.threadHeadHeight??2.4),z:0,elevation:y-screw.height/2});parts.push(role(screw,'clamp-screw'));}
 }
 parts=addSideDriveStory(parts,s,r,id);parts=addSideDriveTransmission(parts,s,r,id);mechanism=parts.find(p=>p.sideDriveRole==='mechanism')!;
 if(s.artwork?.length||s.display||s.clicker||s.upperStory){
  const flatten=(p:WorkplaneShape):WorkplaneShape[]=>p.groupedShapes?restoreGroupedChildren(p).flatMap(flatten):[p];
  const solids=[...flatten(mechanism),...parts.slice(1).flatMap(flatten)].map(p=>({part:p,name:p.name,body:mountObjectSolid(p,r)}));
  try{for(let i=0;i<solids.length;i++)for(let j=i+1;j<solids.length;j++){
   const a=solids[i].body.boundingBox(),b=solids[j].body.boundingBox();if(a.max.some((v,k)=>v<=b.min[k])||b.max.some((v,k)=>v<=a.min[k]))continue;
   const overlap=solids[i].body.intersect(solids[j].body);try{if(overlap.volume()>.005&&!expectedSideDriveClickerContact(s,solids[i].part,solids[j].part,overlap.boundingBox()))throw Error(`Assembly clearance: ${solids[i].name} intersects ${solids[j].name}. Move or resize the artwork.`);}finally{overlap.delete();}
  }}finally{solids.forEach(p=>p.body.delete());}
 }
 if(s.layout==='print'){
  let x=0,z=0,row=0;
  for(const part of parts){if(part.sideDriveRole==='mechanism'&&m.lowerConcentric)part.rotationX=180;if(part.sideDriveRole==='upper-column'||part.sideDriveRole==='upper-flange'||part.sideDriveRole==='artwork-post')part.rotationX=180;if(part.sideDriveRole==='upper-wave-arm'||part.sideDriveRole==='upper-wave-cap'||part.sideDriveRole==='upper-second-wave-arm'||part.sideDriveRole==='upper-second-wave-cap')part.rotationX=90;if(part.kind==='thread'){part.rotationX=0;part.rotationZ=0;}
   const box=boundsForShapes([part]),w=box.maxX-box.minX,d=box.maxZ-box.minZ;if(x>0&&x+w>240){x=0;z+=row+12;row=0;}part.x+=x-box.minX;part.z+=z-box.minZ;part.elevation=(part.elevation??0)-box.minY;x+=w+12;row=Math.max(row,d);
  }
 }
 const grouped=bundle(parts,id,s.motor?'Fixed side motor drive':'Fixed side crank drive');return {...grouped,sideDrive:{...s,generatedFor:sideDriveKey(s)},sideDriveAxis:[-grouped.x,-grouped.z]};
}
