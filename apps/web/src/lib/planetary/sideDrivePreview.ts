import {sideDriveAssemblySteps} from './sideDriveAssembly';
import {upperStoryAngle,sideDriveStoryMeasures} from './sideDriveModel';
import {sideDriveInputAxis,transferDirection} from './sideDriveTransmission';
import {wavingArmAngle} from './wavingArm';
import {carrierMotionPose} from './carrierDisplayModel';
import {createFootprints,sideDriveFootprintCircles} from './footprints';
import {Group,BufferGeometry,LineSegments,LineBasicMaterial,Vector3,type Mesh,type Material,type Object3D} from 'three';
import type {SideDriveState} from './sideDriveModel';
import {outerPlanetaryState} from './model';
import {solvePlanetary} from './model';
import {sideDriveMeasures,sideDriveMechanism,sideDriveMotion} from './sideDriveModel';
export function wrapSideInput(child:Object3D,x:number,z:number){const group=new Group();group.position.set(x,0,z);child.position.x-=x;child.position.z-=z;child.updateMatrix();group.add(child);return group;}
export function bindSideDrive(object:Object3D,id:string,state:SideDriveState,mechanism:Object3D|undefined,inputs:Group[],nodes:Object3D[]=[],footprint?:{parent:Object3D;axis:[number,number];parts?:readonly import('@/types/layerling').WorkplaneShape[]}){
 const d=sideDriveMeasures(state),circles=sideDriveFootprintCircles(state,footprint?.axis??[0,0],footprint?.parts);
 const footprints=createFootprints(circles,footprint?.parent);
 const motionGuides=new Group();motionGuides.name='Drive motion arrows';motionGuides.visible=false;
 const pointer=(name:string,x:number,radius:number,color:number)=>{
  const tip=radius,head=Math.min(5,radius*.25),geometry=new BufferGeometry().setFromPoints([
   new Vector3(radius*.25,.5,0),new Vector3(tip,.5,0),new Vector3(tip,.5,0),new Vector3(tip-head,.5,-head),new Vector3(tip,.5,0),new Vector3(tip-head,.5,head)]);
  const line=new LineSegments(geometry,new LineBasicMaterial({color,depthTest:false,depthWrite:false}));line.name=name;line.position.set(x,0,footprint?.axis[1]??0);line.renderOrder=25;line.raycast=()=>{};motionGuides.add(line);return line;
 };
 const axis=footprint?.axis[0]??0;
 const inputArrow=pointer('Input crank rotation',axis+sideDriveInputAxis(state),d.pinionPitch*.85,0xff8b20),ringArrow=pointer('Driven ring rotation',axis,d.wheelPitch*.85,0x00c7ff),carrierArrow=pointer('Planet orbit rotation',axis,solvePlanetary(sideDriveMechanism(state)).orbit,0x6cdb62);
 (footprint?.parent??object).add(motionGuides);
 const materials:{role:string;material:Material;opacity:number;transparent:boolean;depthWrite:boolean}[]=[],explodeParts:{object:Object3D;y:number;factor:number}[]=[];
 const inspect=(o:Object3D,inherited='')=>{const own=o.userData.sideDriveRole as string|undefined,role=own??inherited;if(own&&own!==inherited&&['upper-flange','upper-flange-bolt','artwork-post','upper-column','upper-column-bolt','upper-deck','upper-deck-bolt','upper-cam','upper-cam-bolt','artwork','artwork-screw'].includes(own))explodeParts.push({object:o,y:o.position.y,factor:own.includes('bolt')||own.includes('screw')?3:2});const mesh=o as Mesh;if(mesh.material){const clone=(source:Material)=>{const material=source.clone();delete material.userData.cached;delete material.userData.sharedShapeMaterialKey;materials.push({role,material,opacity:material.opacity,transparent:material.transparent,depthWrite:material.depthWrite});return material;};mesh.material=Array.isArray(mesh.material)?mesh.material.map(clone):clone(mesh.material);}o.children.forEach(c=>inspect(c,role));};nodes.filter(n=>n!==motionGuides&&n!==footprints).forEach(n=>inspect(n));
 object.userData.sideDriveMotion={materials,explodeParts,footprints,motionGuides,inputArrow,ringArrow,carrierArrow,id,state,mechanism,inputs,stationary:nodes.filter(p=>p!==motionGuides&&p!==footprints&&!inputs.includes(p as Group)).map(p=>({object:p,x:p.position.x,z:p.position.z,y:p.position.y,role:p.userData.sideDriveRole})),measures:sideDriveMeasures(state),solution:solvePlanetary(sideDriveMechanism(state)),outerSolution:state.concentric?solvePlanetary(outerPlanetaryState(sideDriveMechanism(state))):undefined};}
export function stepSideDrive(object:Object3D,angle:number,explode:number,showFootprints=false,showDriveGuides=false,assemblyStep=-1){
 const b=object.userData.sideDriveMotion;if(!b)return false;
 const signature=`${angle}/${explode}/${showFootprints}/${showDriveGuides}/${assemblyStep}`;if(b.signature===signature)return false;
 if(b.footprints)b.footprints.visible=showFootprints;
 if(b.motionGuides)b.motionGuides.visible=showDriveGuides;
 const selected=sideDriveAssemblySteps(b.state)[assemblyStep]?.roles;
 for(const entry of b.materials??[]){const faded=selected&&!selected.includes(entry.role);entry.material.opacity=entry.opacity*(faded?.12:1);const transparent=Boolean(faded)||entry.transparent;if(entry.material.transparent!==transparent){entry.material.transparent=transparent;entry.material.needsUpdate=true;}entry.material.depthWrite=faded?false:entry.depthWrite;}
 for(const entry of b.explodeParts??[]){entry.object.position.y=entry.y+explode*entry.factor;entry.object.updateMatrix();}
 const m=sideDriveMotion(b.state,angle,b.measures,b.solution,b.outerSolution),p=b.mechanism?.userData.planetaryMotion;
 if(b.motionGuides){b.inputArrow.rotation.y=-angle;b.ringArrow.rotation.y=-m.ring;b.carrierArrow.rotation.y=-m.carrier;for(const arrow of [b.inputArrow,b.ringArrow,b.carrierArrow])arrow.updateMatrix();}
 for(const g of b.inputs as Group[]){g.rotation.y=-angle*transferDirection(g.userData.sideDriveRole);g.position.y=explode*(g.userData.sideDriveRole==='shaft'?.5:2);g.updateMatrix();}
 for(const n of b.stationary){const factor=n.role==='base'?0:n.role==='mechanism'?.3:n.role==='motor-plate'?3:1;n.object.position.y=n.y+explode*factor;n.object.updateMatrix();}
 if(p){if(p.ring){p.ring.rotation.y=-m.ring;p.ring.updateMatrix();}for(const planet of p.planets){planet.orbit.rotation.y=-m.carrier;planet.spin.rotation.y=-(m.planet-m.carrier);planet.orbit.updateMatrix();planet.spin.updateMatrix();}}
 if(p?.outer&&m.outer){const o=p.outer,v=m.outer;if(o.ring){o.ring.rotation.y=-v.ring;o.ring.updateMatrix();}for(const planet of o.planets){planet.orbit.rotation.y=-v.carrier;planet.spin.rotation.y=-(v.planet-v.carrier);planet.orbit.updateMatrix();planet.spin.updateMatrix();}}
 if(b.state.upperStory){
  const stageAngle=upperStoryAngle(b.state,m),pose=carrierMotionPose(stageAngle,b.state.upperStory.motion,b.state.upperStory.cam),neutral=carrierMotionPose(0,b.state.upperStory.motion,b.state.upperStory.cam);let cap=0;
  for(const n of b.stationary){const o=n.object;if(n.role==='upper-wave-arm'||n.role==='upper-second-wave-arm'){o.rotation.z=(n.role==='upper-second-wave-arm'&&b.state.upperStory.secondWave==='opposed'?-1:1)*(wavingArmAngle(pose.slider)-wavingArmAngle(neutral.slider));}
   else if(n.role==='upper-slider'){o.position.x=n.x+pose.slider-neutral.slider;}
   else if(n.role==='upper-rod'){o.position.x=n.x+pose.x-neutral.x;o.position.z=n.z+pose.z-neutral.z;o.rotation.y=-pose.rodAngle;}
   else if(n.role==='upper-cap'){if(cap++===0){o.position.x=n.x+pose.x-neutral.x;o.position.z=n.z+pose.z-neutral.z;o.rotation.y=-stageAngle;}else o.position.x=n.x+pose.slider-neutral.slider;}
   o.updateMatrix();
  }
 }
 b.signature=signature;return true;
}
