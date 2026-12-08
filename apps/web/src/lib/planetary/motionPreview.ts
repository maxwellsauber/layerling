import {CARRIER_ASSEMBLY_STEPS,carrierMotionPose,type CarrierMotion} from './carrierDisplayModel';
import type {WorkplaneShape} from '@/types/layerling';
import {createFootprints,planetaryFootprintCircles} from './footprints';
import {stepSideDrive} from './sideDrivePreview';
/** Ephemeral viewport state only: never part of WorkplaneShape, history or export. */
import {Group,type Object3D,type Material,type Mesh} from 'three';
import {planetaryMotion,planetaryStageMotion,solvePlanetary,type PlanetaryState,type PlanetarySolution} from './model';
export type MotionPreview={playing:boolean;rpm:number;reverse:boolean;angle:number;drive:'ring'|'sun'|'outer-ring';explode:number;outerRpm:number;outerAngle:number;footprints?:boolean;inspectHousing?:boolean;driveGuides?:boolean;focus?:'all'|'input'|'output'|'fixed';assemblyStep?:number};
const defaults:MotionPreview={playing:false,rpm:12,reverse:false,angle:0,drive:'ring',explode:0,outerRpm:0,outerAngle:0};
const tickTimes=new Map<string,number>();
const previews=new Map<string,MotionPreview>(),listeners=new Set<()=>void>();
export const subscribeMotionPreview=(listener:()=>void)=>{listeners.add(listener);return()=>{listeners.delete(listener);};};
export const getMotionPreview=(id:string)=>previews.get(id)??defaults;
export function setMotionPreview(id:string,patch:Partial<MotionPreview>){
 const next={...getMotionPreview(id),...patch};
 next.rpm=Math.max(1,Math.min(60,Number.isFinite(next.rpm)?next.rpm:12));
 next.outerRpm=Math.max(-60,Math.min(60,Number.isFinite(next.outerRpm)?next.outerRpm:0));
 next.explode=Math.max(0,Math.min(30,Number.isFinite(next.explode)?next.explode:0));
 previews.set(id,next);listeners.forEach(fn=>fn());
}
export function clearMotionPreview(id:string){previews.delete(id);tickTimes.delete(id);listeners.forEach(fn=>fn());}
type OuterBinding={solution:PlanetarySolution;ring?:Group;planets:{orbit:Group;spin:Group}[]};
type PreviewBinding={handInputs?:Group[];handIdlers?:{object:Group;direction:number}[];coupled?:Object3D[];roleMaterials?:{role:string;material:Material;opacity:number;transparent:boolean;depthWrite:boolean}[];outputAccessories?:Group[];mechanism?:{mode:CarrierMotion;slider:Object3D;sliderX:number;rod?:Group;caps:{object:Object3D;x:number;index:number}[];artwork?:{object:Object3D;x:number}[]};id:string;carrier?:Group;sunAccessories?:Group[];solution:PlanetarySolution;ring?:Group;sun?:Group;planets:{orbit:Group;spin:Group}[];angle:number;signature?:string;forcedDrive?:MotionPreview['drive'];extraLayers?:{object:Object3D;y:number;factor:number}[];footprints?:Group;inspectionMaterials?:{material:Material;opacity:number;transparent:boolean;depthWrite:boolean}[];outer?:OuterBinding};
/** Gear phase is already baked into the mesh; these wrappers add only relative motion. */
export function wrapPlanetaryPart(child:Object3D,index:number,count:number,q:PlanetarySolution,axis:readonly number[]=[0,0]){
 if(index===0){const sun=new Group();sun.position.set(axis[0],0,axis[1]);child.position.x-=axis[0];child.position.z-=axis[1];child.updateMatrix();sun.add(child);return {object:sun,sun};}
 const orbit=new Group();orbit.position.set(axis[0],0,axis[1]);
 if(index===1){child.position.x-=axis[0];child.position.z-=axis[1];child.updateMatrix();orbit.add(child);return {object:orbit,ring:orbit};}
 const spin=new Group(),alpha=(index-2)*2*Math.PI/count;
 const x=q.orbit*Math.cos(alpha),z=q.orbit*Math.sin(alpha);
 spin.position.set(x,0,z);child.position.x-=x+axis[0];child.position.z-=z+axis[1];
 // createShapeObject freezes matrices; update its translated base transform once.
 child.updateMatrix();spin.add(child);orbit.add(spin);
 return {object:orbit,planet:{orbit,spin}};
}
export function bindPlanetaryPreview(object:Object3D,id:string,state:PlanetaryState,ring:Group|undefined,planets:PreviewBinding['planets'],sun?:Group,outer?:OuterBinding,footprint?:{parent:Object3D;axis:[number,number];parts?:readonly WorkplaneShape[]}){
 const footprints=footprint?createFootprints(planetaryFootprintCircles(state,footprint.axis,footprint.parts),footprint.parent):undefined;
 object.userData.planetaryMotion={footprints,id,solution:solvePlanetary(state),ring,sun,planets,angle:NaN,outer} satisfies PreviewBinding;
}
/** Clone once: inspection must never fade another object using the shared material cache. */
export function bindHousingInspection(object:Object3D,layers:readonly Object3D[]){
 const binding=object.userData.planetaryMotion as PreviewBinding;
 binding.inspectionMaterials=[];
 for(const layer of layers)layer.traverse(child=>{
  const mesh=child as Mesh;if(!mesh.material)return;
  const clone=(source:Material)=>{const material=source.clone();delete material.userData.cached;delete material.userData.sharedShapeMaterialKey;
   binding.inspectionMaterials!.push({material,opacity:material.opacity,transparent:material.transparent,depthWrite:material.depthWrite});return material;};
  mesh.material=Array.isArray(mesh.material)?mesh.material.map(clone):clone(mesh.material);
 });
}
/** Called from the existing viewport RAF; no geometry creation or React updates per frame. */
export function stepPlanetaryPreviews(records:Iterable<{object:Object3D}>,seconds:number,now?:number){
 let changed=false;
 for(const {object}of records){
  const binding=object.userData.planetaryMotion as PreviewBinding|undefined;if(!binding&&!object.userData.sideDriveMotion)continue;
  const id=binding?.id??object.userData.sideDriveMotion.id;
  const preview=getMotionPreview(id);
  const previous=now===undefined?undefined:tickTimes.get(id);if(now!==undefined)tickTimes.set(id,now);
  const elapsed=now!==undefined&&previous!==undefined?(now-previous)/1000:seconds;
  if(preview.playing&&object.visible){preview.angle+=(preview.reverse?-1:1)*preview.rpm*2*Math.PI/60*Math.min(.1,Math.max(0,elapsed));preview.outerAngle+=(preview.reverse?-1:1)*preview.outerRpm*2*Math.PI/60*Math.min(.1,Math.max(0,elapsed));}
  if(object.userData.sideDriveMotion){changed=stepSideDrive(object,preview.angle,preview.explode,Boolean(preview.footprints),Boolean(preview.driveGuides),preview.assemblyStep??-1)||changed;continue;}
  if(!binding)continue;
  changed=posePlanetaryBinding(binding,preview)||changed;
 }
 return changed;
}

function posePlanetaryBinding(binding:PreviewBinding,preview:MotionPreview){
  const drive=binding.forcedDrive??preview.drive;
  const signature=`${preview.angle}/${drive}/${preview.explode}/${preview.outerAngle}/${Boolean(preview.footprints)}/${Boolean(preview.inspectHousing)}/${preview.focus}/${preview.assemblyStep}`;if(binding.signature===signature)return false;
  if(binding.footprints)binding.footprints.visible=Boolean(preview.footprints);
  for(const original of binding.inspectionMaterials??[]){
   const {material}=original,inspect=Boolean(preview.inspectHousing);
   material.opacity=inspect?original.opacity*.12:original.opacity;
   const transparent=inspect||original.transparent;
   if(material.transparent!==transparent){material.transparent=transparent;material.needsUpdate=true;}
   material.depthWrite=inspect?false:original.depthWrite;
  }
  for(const entry of binding.roleMaterials??[]){
   const role=entry.role,focus=preview.focus??'all',step=preview.assemblyStep??-1;
   const selected=step>=0?(CARRIER_ASSEMBLY_STEPS[step]?.roles as readonly string[]|undefined)?.includes(role):focus==='all'||(focus==='input'?['sun','input-knob','input-cap','crank-grip','grip-cap','drive-wheel','wheel-bolt','drive-pinion','drive-cap','drive-idler','idler-cap','input-spacer'].includes(role):focus==='output'?['carrier','artwork','artwork-screw','motion-slider','motion-rod','motion-cap'].includes(role):['housing','lid','bolt','stage-bolt','display-frame','guide','guide-bolt','drive-support','drive-bolt'].includes(role));
   const faded=!selected||Boolean(preview.inspectHousing)&&['housing','lid','display-frame'].includes(role),alpha=faded?.12:1;
   entry.material.opacity=entry.opacity*alpha;const transparent=faded||entry.transparent;if(entry.material.transparent!==transparent){entry.material.transparent=transparent;entry.material.needsUpdate=true;}entry.material.depthWrite=faded?false:entry.depthWrite;
  }
  const motion=planetaryPreviewMotion(binding.solution,preview.angle,drive);
  if(binding.sun){binding.sun.rotation.y=-motion.sun;binding.sun.position.y=preview.explode;binding.sun.updateMatrix();}
  for(const accessory of binding.sunAccessories??[]){accessory.rotation.y=-motion.sun;accessory.position.y=preview.explode;accessory.updateMatrix();}
  for(const input of binding.handInputs??[]){input.rotation.y=-motion.sun;input.position.y=preview.explode;input.updateMatrix();}
  for(const idler of binding.handIdlers??[]){idler.object.rotation.y=-motion.sun*idler.direction;idler.object.position.y=preview.explode;idler.object.updateMatrix();}
  if(binding.carrier){binding.carrier.rotation.y=-motion.carrier;binding.carrier.position.y=preview.explode*1.5;binding.carrier.updateMatrix();}
  for(const accessory of binding.outputAccessories??[]){accessory.rotation.y=-motion.carrier;accessory.position.y=preview.explode*1.5;accessory.updateMatrix();}
  if(binding.mechanism){
   const mech=binding.mechanism,pose=carrierMotionPose(motion.carrier,mech.mode),neutral=carrierMotionPose(0,mech.mode);
   mech.slider.position.x=mech.sliderX+pose.slider-neutral.slider;mech.slider.position.y=preview.explode*1.5;mech.slider.updateMatrix();
   for(const art of mech.artwork??[]){art.object.position.x=art.x+pose.slider-neutral.slider;art.object.position.y=preview.explode*1.5;art.object.updateMatrix();}
   if(mech.rod){mech.rod.position.x=mech.rod.userData.baseX+pose.x-6;mech.rod.position.z=mech.rod.userData.baseZ+pose.z;mech.rod.position.y=preview.explode*1.5;mech.rod.rotation.y=-pose.rodAngle;mech.rod.updateMatrix();}
   for(const cap of mech.caps){if(cap.index===0){cap.object.position.x=cap.x+pose.x-6;cap.object.position.z=cap.object.userData.baseZ+pose.z;}else cap.object.position.x=cap.x+pose.slider-neutral.slider;cap.object.position.y=preview.explode*1.5;cap.object.updateMatrix();}
  }
  for(const stage of binding.coupled??[]){const child=stage.userData.planetaryMotion as PreviewBinding|undefined;if(child)posePlanetaryBinding(child,{...preview,angle:preview.angle/binding.solution.ratio});}
  if(binding.ring){binding.ring.rotation.y=-motion.ring;binding.ring.updateMatrix();}
  for(const p of binding.planets){p.orbit.rotation.y=-motion.carrier;p.orbit.position.y=preview.explode*.5;p.spin.rotation.y=-(motion.planet-motion.carrier);p.orbit.updateMatrix();p.spin.updateMatrix();}
  if(binding.outer){
   const outer=planetaryStageMotion(binding.outer.solution,motion.ring,drive==='outer-ring'?preview.angle:preview.outerAngle);
   if(binding.outer.ring){binding.outer.ring.rotation.y=-outer.ring;binding.outer.ring.position.y=-preview.explode*.5;binding.outer.ring.updateMatrix();}
   for(const p of binding.outer.planets){p.orbit.rotation.y=-outer.carrier;p.orbit.position.y=preview.explode*.5;p.spin.rotation.y=-(outer.planet-outer.carrier);p.orbit.updateMatrix();p.spin.updateMatrix();}
  }
  for(const layer of binding.extraLayers??[]){layer.object.position.y=layer.y+preview.explode*layer.factor;layer.object.updateMatrix();}
  binding.angle=preview.angle;binding.signature=signature;return true;
}

/** Existing fixed-sun utility remains authoritative; the alternate mode applies Willis directly. */
export function planetaryPreviewMotion(q:PlanetarySolution,angle:number,drive:'ring'|'sun'|'outer-ring'){
 if(drive==='outer-ring')return planetaryStageMotion(q,0,0);
 if(drive==='ring')return planetaryMotion(q,angle);
 return planetaryStageMotion(q,angle,0);
}

/** Per-instance material clones keep focus/assembly feedback out of shared material caches. */
export function bindCarrierRoles(object:Object3D,layers:readonly {object:Object3D;role:string}[]){
 const binding=object.userData.planetaryMotion as PreviewBinding;binding.roleMaterials=[];binding.inspectionMaterials=[];
 for(const layer of layers)layer.object.traverse(child=>{const mesh=child as Mesh;if(!mesh.material)return;const clone=(source:Material)=>{const material=source.clone();delete material.userData.cached;delete material.userData.sharedShapeMaterialKey;binding.roleMaterials!.push({role:layer.role,material,opacity:material.opacity,transparent:material.transparent,depthWrite:material.depthWrite});return material;};mesh.material=Array.isArray(mesh.material)?mesh.material.map(clone):clone(mesh.material);});
}
