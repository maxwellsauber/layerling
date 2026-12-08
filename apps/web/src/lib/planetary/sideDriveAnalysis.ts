import {isFaceCam} from './camCartridge';
import {upperStoryAngle,sideDriveStoryMeasures} from './sideDriveModel';
import {transferAxis,transferDirection} from './sideDriveTransmission';
import {wavingArmAngle} from './wavingArm';
import {carrierMotionPose} from './carrierDisplayModel';
import {planetaryHasNativeScale} from './manufacturingScale';
import {expectedSideDriveClickerContact} from './sideDriveClicker';
import {motionSampleTurns} from './motionCycle';
import type {ManifoldToplevel} from 'manifold-3d';
import type {WorkplaneShape} from '@/types/layerling';
import {restoreGroupedChildren} from '@/lib/editorBooleans';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
import {sideDriveGrip,sideDriveMountCount,sideDrivePostCount,sideDriveMeasures,sideDriveMotion,sideDriveMechanism,type SideDriveState} from './sideDriveModel';
import {solvePlanetary,outerPlanetaryState} from './model';
export const sideInputRoles=new Set(['shaft','arm','arm-nut','grip','grip-cap','coupler','clamp-screw','transfer-wheel','transfer-wheel-bolt','transfer-input','transfer-idler-1','transfer-idler-2','transfer-idler-3']);
const gcd=(a:number,b:number):number=>b?gcd(b,a%b):a;
export function sideDriveRepeat(s:SideDriveState){
 const d=sideDriveMeasures(s),q=solvePlanetary(sideDriveMechanism(s));
 const f=(n:number,d:number):[number,number]=>{const g=gcd(Math.abs(n),d);return [n/g,d/g];},mul=(a:[number,number],n:number,d=1)=>f(a[0]*n,a[1]*d),add=(a:[number,number],b:[number,number])=>f(a[0]*b[1]+b[0]*a[1],a[1]*b[1]);
 const ring=f(-(s.concentric?d.innerPinionTeeth:s.pinionTeeth),s.concentric?d.innerWheelTeeth:d.wheelTeeth),carrier=mul(ring,q.ring,q.sun+q.ring),planet=mul(carrier,q.sun+q.planet,q.planet),ratios=[ring,carrier,planet];
 if(s.concentric){const o=solvePlanetary(outerPlanetaryState(sideDriveMechanism(s))),outer=f(-s.pinionTeeth,d.wheelTeeth),oc=mul(add(mul(ring,o.sun),mul(outer,o.ring)),1,o.sun+o.ring),op=add(mul(oc,o.planet+o.sun,o.planet),mul(ring,-o.sun,o.planet));ratios.push(outer,oc,op);}
 const repeat=ratios.reduce((a,b)=>a/gcd(a,b[1])*b[1],1);if(!Number.isSafeInteger(repeat))throw Error('Drive repeat exceeds exact integer range. Choose different tooth counts.');return repeat;
}
export function inspectSideDrive(shape:WorkplaneShape,r:ManifoldToplevel,samples=97){
 if(!shape.sideDrive||shape.sideDrive.layout!=='assembled')throw Error('Use the assembled drive for motion inspection.');
 if(!planetaryHasNativeScale(shape))throw Error('Restore generated size before motion inspection; scaled gear geometry is not a valid transmission.');
 // A rigid placement or reflection cannot change collisions. Inspect in the native local frame.
 const frame={...shape,x:0,z:0,elevation:0,rotation:0,rotationX:0,rotationZ:0,mirrorX:false,mirrorY:false,mirrorZ:false};
 const s=shape.sideDrive,d=sideDriveMeasures(s),q=solvePlanetary(sideDriveMechanism(s)),outerQ=s.concentric?solvePlanetary(outerPlanetaryState(sideDriveMechanism(s))):undefined,children=restoreGroupedChildren(frame),mechanism=children.find(p=>p.sideDriveRole==='mechanism')!;
 const parts=[...restoreGroupedChildren(mechanism),...children.filter(p=>p!==mechanism)],bodies=parts.map(p=>mountObjectSolid(p,r)),axis=[frame.sideDriveAxis?.[0]??0,frame.sideDriveAxis?.[1]??0];
 const repeat=sideDriveRepeat(s),collisions:{sample:number;a:string;b:string;volume:number}[]=[],flexContacts:{sample:number;a:string;b:string;volume:number}[]=[],count=Math.max(8,Math.min(256,samples));
 try{for(let i=0;i<count;i++){
  const angle=motionSampleTurns(i,count,repeat)*2*Math.PI,m=sideDriveMotion(s,angle,d,q,outerQ),posed=bodies.map((body,index)=>{
   if(index===0)return body.translate([0,0,0]);
   if(index>=2&&index<s.planets+2){const a=(index-2)*2*Math.PI/s.planets,x=axis[0]+q.orbit*Math.cos(a),z=axis[1]+q.orbit*Math.sin(a),centered=body.translate([-x,0,-z]),turned=centered.rotate([0,-m.planet*180/Math.PI,0]);try{return turned.translate([axis[0]+q.orbit*Math.cos(a+m.carrier),0,axis[1]+q.orbit*Math.sin(a+m.carrier)]);}finally{centered.delete();turned.delete();}}
   if(outerQ&&index>s.planets+2&&index<s.planets+3+s.outerPlanets){
    const a=(index-s.planets-3)*2*Math.PI/s.outerPlanets,x=axis[0]+outerQ.orbit*Math.cos(a),z=axis[1]+outerQ.orbit*Math.sin(a),centered=body.translate([-x,0,-z]),turned=centered.rotate([0,-m.outer!.planet*180/Math.PI,0]);try{return turned.translate([axis[0]+outerQ.orbit*Math.cos(a+m.outer!.carrier),0,axis[1]+outerQ.orbit*Math.sin(a+m.outer!.carrier)]);}finally{centered.delete();turned.delete();}
   }
   if(s.upperStory){
    const role=parts[index].sideDriveRole,pose=carrierMotionPose(upperStoryAngle(s,m),s.upperStory.motion,s.upperStory.cam),neutral=carrierMotionPose(0,s.upperStory.motion,s.upperStory.cam);
    if(role==='upper-wave-arm'||role==='upper-second-wave-arm'){const pivot=role==='upper-second-wave-arm'?-40:8,direction=role==='upper-second-wave-arm'&&s.upperStory.secondWave==='opposed'?-1:1;const y=sideDriveStoryMeasures(s).deck+44+(s.crankArrangement==='under-base'?22:0),a=body.translate([-axis[0]-pivot,-y,-axis[1]]),b=a.rotate([0,0,direction*(wavingArmAngle(pose.slider)-wavingArmAngle(neutral.slider))*180/Math.PI]);try{return b.translate([axis[0]+pivot,y,axis[1]]);}finally{a.delete();b.delete();}}
    if(role==='upper-slider')return body.translate([pose.slider-neutral.slider,0,0]);
    if(role==='upper-rod'){const a=body.translate([-axis[0]-neutral.x,0,-axis[1]-neutral.z]),b=a.rotate([0,-pose.rodAngle*180/Math.PI,0]);try{return b.translate([axis[0]+pose.x,0,axis[1]+pose.z]);}finally{a.delete();b.delete();}}
    if(role==='upper-cap'){const ordinal=parts.slice(0,index).filter(p=>p.sideDriveRole==='upper-cap').length;if(ordinal>0)return body.translate([pose.slider-neutral.slider,0,0]);const a=body.translate([-axis[0]-neutral.x,0,-axis[1]-neutral.z]),b=a.rotate([0,-upperStoryAngle(s,m)*180/Math.PI,0]);try{return b.translate([axis[0]+pose.x,0,axis[1]+pose.z]);}finally{a.delete();b.delete();}}
   }
   const input=sideInputRoles.has(parts[index].sideDriveRole??'');if(index!==1&&!(s.concentric&&index===s.planets+2)&&!input)return body.translate([0,0,0]);
   const x=axis[0]+(input?transferAxis(s,parts[index].sideDriveRole??''):0),z=axis[1],centered=body.translate([-x,0,-z]),turned=centered.rotate([0,-(input?angle*transferDirection(parts[index].sideDriveRole??''):s.concentric&&index===s.planets+2?m.outer!.ring:m.ring)*180/Math.PI,0]);try{return turned.translate([x,0,z]);}finally{centered.delete();turned.delete();}
  });
  try{for(let a=0;a<posed.length;a++)for(let b=a+1;b<posed.length;b++){
   const x=posed[a].boundingBox(),y=posed[b].boundingBox();if(x.max.some((v,k)=>v<=y.min[k])||y.max.some((v,k)=>v<=x.min[k]))continue;
   const hit=posed[a].intersect(posed[b]);try{if(hit.volume()>.005){const record={sample:i,a:parts[a].name,b:parts[b].name,volume:hit.volume()};if(expectedSideDriveClickerContact(s,parts[a],parts[b],hit.boundingBox(),axis))flexContacts.push(record);else collisions.push(record);}}finally{hit.delete();}
  }}finally{posed.forEach(p=>p.delete());}
 }}finally{bodies.forEach(p=>p.delete());}
 return {samples:count,inputTurns:repeat,repeatInputTurns:repeat,drive:'side-input' as const,flexContacts,ringTurns:repeat*s.pinionTeeth/d.wheelTeeth,collisions,scope:`${count} distributed sampled poses over ${repeat} input turns (full integer-orientation repeat). Not continuous clearance, load or motor certification; bearings and motor hardware are not included in the mesh check.${s.clicker?` ${flexContacts.length} designed clicker-tip contact samples recorded separately; elastic deflection, force, sound and spring life are not simulated.`:''}`};
}
export function sideDrivePartsList(s:SideDriveState){
 const d=sideDriveMeasures(s),mechanism=s.planets+2+(s.concentric?s.outerPlanets+1:0),printed=(s.crankArrangement==='under-base'?12:0)+(s.upperStory?.secondWave?2:0)+mechanism+(s.motor?14:12)-(d.b.purchased?2:0)+sideDrivePostCount(s)+2*sideDriveMountCount(s)+(s.clicker?3:0)+(s.upperStory?.cam&&s.upperStory.motion==='cam'?3:0)+(s.upperStory?.wave&&s.upperStory.motion==='cam'?2:0)+(s.upperStory?2+5*sideDriveStoryMeasures(s).count+(s.upperStory.motion==='none'?0:s.upperStory.motion==='cam'?(isFaceCam(s.upperStory.cam)?4:5):7):0);
 return [
  `${printed} printed bodies total (planetary mechanism kept registered as one print object)`,
  `Planetary mechanism: 1 sun, ${s.concentric?'1 coupled inner ring / outer sun, 1 outer ring':'1 ring'}, ${s.planets} inner planets${s.concentric?`, ${s.outerPlanets} outer planets`:''}`,
  ...(s.display?[`Integrated stationary backdrop: ${s.display.width} × ${s.display.height} × ${s.display.thickness} mm, four 4.5 mm holes; no separate panel hardware is included`]:[]),
  ...(s.upperStory?[`Upper story: rotating cage integrated into driven ring, 1 removable mounting flange with ${sideDriveStoryMeasures(s).count} M3 × 5.2 screws, 1 removable upper deck, ${sideDriveStoryMeasures(s).count} D-keyed replaceable columns, ${2*sideDriveStoryMeasures(s).count} M4 × 7.6 foot screws and ${sideDriveStoryMeasures(s).count} M4 deck screws; ${s.upperStory.rise} mm rise; ${s.upperStory.motion} output, ${s.concentric?s.upperStory.ring??'inner':'inner'} ring driven`,...(s.upperStory.motion==='none'?[]:['1 removable fixed follower guide and 2 M4 dock screws, 1 slider, '+(s.upperStory.motion==='cam'?'1 eccentric retaining cap':'1 rod and 2 journal caps')])]:[]),
  ...(s.upperStory?.cam&&s.upperStory.motion==='cam'?[`Interchangeable cam: ${2*s.upperStory.cam.eccentric} mm stroke, ${s.upperStory.cam.phase}° phase; ${s.upperStory.cam.profile??'eccentric'} profile; 1 keyed cartridge and 2 recessed M3 × 8 mm screws; six receiver positions`]:[]),
  ...(s.upperStory?.wave&&s.upperStory.motion==='cam'?['Waving module: fixed figure/shoulder support integrated with guide, pin integrated with slider, 1 slotted rocker hand and 1 native M3 journal cap']:[]),
  ...(s.crankArrangement==='under-base'?['Under-base transfer: separate D-keyed wheel and cross screw, 3 equal 20-tooth idlers and 3 M4 caps, outboard geared input shaft, removable journal support and 2 M4 × 8 screws; four 1:1 spur meshes, 96 mm extension, 22 mm chassis rise']:[]),
  ...(s.upperStory?.secondWave?[`Second articulated dancer: ${s.upperStory.secondWave} timing via matched carriage drive pin and rocker slot; 1 additional rocker and 1 M3 shoulder cap. Upper orbiting badge parked.`]:[]),
  '1 fixed keyed base, 1 removable upper shaft support, 1 input shaft with pinion gear'+(s.concentric?'s':''),
  s.support==='printed'?'2 printed slip bushings':`2 purchased ${s.support==='custom'?`${d.b.bore} × ${d.b.od} × ${d.b.width} mm`:s.support} bearings (not printed)`,
  '1 printed sun retaining screw: 6 mm nominal thread, 8.1 mm engagement length',
  ...(s.artwork?.some(a=>a.target==='centerpiece')?['Stationary centerpiece: keyed post integrated into sun retaining screw; separate removable socket and M4 cross screw (included in artwork count)']:[]),
  '2 printed upper-support screws: 6 mm nominal thread, 11.6 mm engagement length',
  ...(s.motor?[
   '1 keyed motor coupling and 1 motor faceplate',
   '2 printed faceplate support screws: 6 mm nominal thread, 11.6 mm engagement length',
   '2 printed radial coupling clamp screws: 4 mm nominal thread; lengths follow the selected shaft flats',
   `Motor (purchased): ${s.motorShaft} mm shaft, ${s.motorFlat} mm across flat; ${s.motorPattern} mm square hole pattern${s.motorPatternAdjustment?` ±${s.motorPatternAdjustment} mm slotted adjustment`:''}; ${s.motorPilot} mm pilot`,
   'Motor mounting screws: 4 purchased screws matched to the selected motor (not supplied); choose length from its actual thread depth'
  ]:[
   `1 removable keyed crank, 1 retaining nut (${d.threadDiameter} mm nominal printed thread)`,
   `1 free-turning grip sleeve and 1 printed shoulder cap (${sideDriveGrip(s).screw} mm nominal thread, ${sideDriveGrip(s).length} mm engagement length)`,
   'No purchased rotating hardware required with printed bushings'
  ]),
  `External gear pair${s.concentric?`s: ${d.innerPinionTeeth}:${d.innerWheelTeeth} intermediate, `:': '}${s.pinionTeeth}:${d.wheelTeeth}; module ${s.module} mm; input and ring rotate in opposite directions`,
  ...(sideDriveMountCount(s)?[`${sideDriveMountCount(s)} removable artwork socket bodies and ${sideDriveMountCount(s)} native 4 mm cross screws (5.2 mm threaded length); 8 mm across-flats keyed posts locate the ornaments`]:[]),
  ...(sideDrivePostCount(s)?[`${sideDrivePostCount(s)} separate M4 × 6 screw-in planet artwork posts; fit after printing the concentric cage gear cluster upside-down`]:[]),
  ...(s.clicker?[`Removable native flat-spring clicker + 2 printed 4 mm × 9 mm retaining screws; 3 mm disengagement slide; ${d.wheelTeeth} external teeth per ring revolution`]:[]),
  'Printed fasteners use the native printable thread profile. Nominal diameter alone does not specify interchangeable commercial screws.'
 ];
}
