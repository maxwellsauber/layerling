import {carrierUsesOutsideCrank} from './carrierHandDriveModel';
import type {ManifoldToplevel} from 'manifold-3d';
import type {WorkplaneShape} from '@/types/layerling';
import type {AxialCartridgeState} from './axialCartridgeModel';
import type {buildAxialCartridge} from './axialCartridge';
import {kitPrimitive as primitive,kitBody,kitMesh,kitHex,kitBore,kitFastener} from './crankMount';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
import {gearDedendum} from '@/lib/gearGeometry';
export const CARRIER_THICKNESS=3,CARRIER_HUB_HEIGHT=4,PLANET_JOURNAL=7,SUN_JOURNAL=10;
export function carrierGearboxMeasures(s:AxialCartridgeState,orbit:number){
 const gap=s.carrierGap??.3,lidBottom=4+s.height+s.totalAxialGap,plateBottom=lidBottom+3+s.totalAxialGap/2+gap,plateTop=plateBottom+CARRIER_THICKNESS,hubTop=plateTop+CARRIER_HUB_HEIGHT;
 return {gap,lidBottom,plateBottom,plateTop,hubTop,planetTop:plateTop+gap,sunShoulder:hubTop+gap,plateRadius:orbit+6,lidOpeningRadius:orbit+PLANET_JOURNAL/2+.75,clearance:s.journalClearance??.25};
}
/** Full-height spur gears on real journals; the stationary outer lip captures their upper faces. */
export function addCarrierOutput(kit:ReturnType<typeof buildAxialCartridge>,s:AxialCartridgeState,r:ManifoldToplevel,id:string):WorkplaneShape[]{
 const q=kit.solution,d=carrierGearboxMeasures(s,q.orbit),gearTop=4+s.totalAxialGap/2+s.height;
 const planetRoot=q.module*(q.planet-2*gearDedendum('involute'));
 if(planetRoot<PLANET_JOURNAL+3.2)throw Error('Increase gearbox diameter to leave a 1.6 mm wall around the planet journals.');
 if(d.lidOpeningRadius>=s.diameter/2-1)throw Error('Planet journals leave too little upper retaining lip. Increase diameter or choose smaller planets.');
 const result:WorkplaneShape[]=[];
 for(const part of kit.parts){
  if(part.id===kit.stationaryIds[0]&&s.mountingEars){
   const R=s.diameter/2,ears=[-1,1].map(sign=>primitive('cylinder',18,18,4,sign*(R+15)));
   const cuts=[-1,1].map(sign=>mountObjectSolid(primitive('cylinder',4.5,4.5,6,sign*(R+15),0,-1),r));
   const body=kitBody(r,[part,...ears],cuts);
   try{result.push(kitMesh(body,part.id,'Fixed housing with mounting ears',part.color));}finally{body.delete();}
  }else if(part.id===kit.stationaryIds[1]){
   // Remove the center completely: fixed spokes/windows would obstruct orbiting journals.
   const body=kitBody(r,[part],[mountObjectSolid(primitive('cylinder',2*d.lidOpeningRadius,2*d.lidOpeningRadius,5,0,0,d.lidBottom-1),r)]);
   try{result.push(kitMesh(body,part.id,'Stationary outer retaining lip',part.color));}finally{body.delete();}
  }else if(kit.movingIds.includes(part.id)){
   const sun=part.id===kit.movingIds[0],index=kit.movingIds.indexOf(part.id)-1,angle=index*2*Math.PI/s.planets,x=sun?0:q.orbit*Math.cos(angle),z=sun?0:q.orbit*Math.sin(angle);
   const top=sun?d.sunShoulder+8:d.planetTop,diameter=sun?SUN_JOURNAL:PLANET_JOURNAL;
   const additions=[primitive('cylinder',diameter,diameter,(sun?d.sunShoulder:top)-gearTop+.2,x,z,gearTop-.2)];
   if(sun)additions.push(primitive('cylinder',18,18,d.plateBottom-gearTop+.2,0,0,gearTop-.2),{...kitHex(8,8.1,d.sunShoulder-.1),x:0,z:0});
   // Open the mouth beyond the meshed end face; an exactly coplanar cutter can leave a sealed sliver.
   const threadDiameter=sun?4:3;
   const body=kitBody(r,[part,...additions],[kitBore(r,threadDiameter,sun?7:5.5,top,x,z),mountObjectSolid(primitive('cylinder',threadDiameter+.5,threadDiameter+.5,.5,x,z,top-.15),r)]);
   try{result.push(kitMesh(body,part.id,sun?'Sun gear with keyed input shaft':`Planet ${index+1} with carrier journal`,part.color));}finally{body.delete();}
   if(!sun){const cap=kitFastener(`${id}-planet-cap-${index}`,3,5.4,10);result.push({...cap,x,z,rotationX:180,elevation:top-5.4,axialCartridgeRole:'planet-cap'});}
  }else result.push(part);
 }
 const cuts=[mountObjectSolid(primitive('cylinder',SUN_JOURNAL+2*d.clearance,SUN_JOURNAL+2*d.clearance,CARRIER_THICKNESS+CARRIER_HUB_HEIGHT+2,0,0,d.plateBottom-1),r)];
 for(let i=0;i<s.planets;i++){const a=i*2*Math.PI/s.planets;cuts.push(mountObjectSolid(primitive('cylinder',PLANET_JOURNAL+2*d.clearance,PLANET_JOURNAL+2*d.clearance,CARRIER_THICKNESS+2,q.orbit*Math.cos(a),q.orbit*Math.sin(a),d.plateBottom-1),r));}
 const mountRadius=(12+q.orbit-5)/2;
 if(mountRadius<17.5)throw Error('Increase gearbox diameter to leave room for the carrier output mounting holes.');
 for(let i=0;i<4;i++){const a=(i+.5)*Math.PI/2;cuts.push(mountObjectSolid(primitive('cylinder',4.5,4.5,CARRIER_THICKNESS+2,mountRadius*Math.cos(a),mountRadius*Math.sin(a),d.plateBottom-1),r));}
 const carrier=kitBody(r,[primitive('cylinder',2*d.plateRadius,2*d.plateRadius,CARRIER_THICKNESS,0,0,d.plateBottom),primitive('cylinder',18,18,CARRIER_HUB_HEIGHT+.1,0,0,d.plateTop-.1)],cuts);
 try{result.push({...kitMesh(carrier,`${id}-carrier`,'Carrier output plate and hollow hub','#39a1bb'),axialCartridgeRole:'carrier'});}finally{carrier.delete();}
 const crank=s.inputDrive==='crank'&&!carrierUsesOutsideCrank(s),radius=s.crankRadius??30,gripBase=d.sunShoulder+8;
 const inputParts=[primitive('cylinder',24,24,8,0,0,d.sunShoulder,12)];
 if(crank)inputParts.push(primitive('box',radius,14,5,radius/2,0,d.sunShoulder+3),primitive('cylinder',14,14,5,radius,0,d.sunShoulder+3),primitive('cylinder',8,8,22,radius,0,gripBase-.1));
 const inputCuts=crank?[kitBore(r,3,5.5,gripBase+21.9,radius),mountObjectSolid(primitive('cylinder',3.5,3.5,.5,radius,0,gripBase+21.75),r)]:[];
 const knob=kitBody(r,inputParts,[mountObjectSolid(kitHex(8+2*d.clearance,10,d.sunShoulder-1),r),...inputCuts]);
 try{result.push({...kitMesh(knob,`${id}-input-knob`,crank?'Removable keyed hand crank':'Removable keyed sun-input knob','#e8b76c'),axialCartridgeRole:'input-knob'});}finally{knob.delete();}
 const cap=kitFastener(`${id}-input-cap`,4,6.9,12);result.push({...cap,rotationX:180,elevation:d.sunShoulder+8-6.9,axialCartridgeRole:'input-cap'});
 if(crank){
  const grip=kitBody(r,[primitive('cylinder',16,16,20,radius,0,gripBase+d.gap)],[mountObjectSolid(primitive('cylinder',8+2*d.clearance,8+2*d.clearance,22,radius,0,gripBase+d.gap-1),r)]);
  try{result.push({...kitMesh(grip,`${id}-crank-grip`,'Free-spinning crank grip','#39a1bb'),axialCartridgeRole:'crank-grip'});}finally{grip.delete();}
  result.push({...kitFastener(`${id}-grip-cap`,3,5.4,12),x:radius,z:0,rotationX:180,elevation:gripBase+21.9-5.4,axialCartridgeRole:'grip-cap'});
 }
 return result;
}
export const CARRIER_GEARBOX_INSTRUCTIONS='Fixed ring, sun input, rotating carrier output. Seat the sun and planets on the housing floor, fit the stationary outer retaining lip and its three M4 screws, slide the carrier plate over the planet journals and central sun shaft, and fit each M3 journal cap. Caps tighten against journal ends, leaving the carrier free. The carrier rides on the sun\'s central thrust shoulder; its height allowance keeps it clear of the fixed retaining lip even when the gears settle onto the floor. For an outside-crank display, fit the separate D-keyed wheel under the housing before lowering the sun journal into it and fitting its cross screw. Fit the three transfer idlers and caps, the outboard input shaft, its removable bearing support and two M4 screws, and the outside keyed crank. The four equal spur meshes preserve input speed and direction. Fit the keyed input knob or crank and M4 retaining screw. For the crank, slide the separate grip over its journal and fit the M3 cap against the journal end; the grip must spin freely. Optional housing ears take two 4 mm mounting screws (not included). Turn the knob while holding the housing; the carrier plate and hollow output hub turn at the calculated reduced speed. Four 4.5 mm carrier holes accept an output attachment. Printed slip journals, prototype fit: no measured torque, wear or bearing rating. Print all parts separately; do not fuse gears to carrier. No slicer process profile is embedded.';
