import {camCartridge,isFaceCam,type CamSettings} from './camCartridge';
import type {Manifold,ManifoldToplevel} from 'manifold-3d';
import type {WorkplaneShape} from '@/types/layerling';
import type {AxialCartridgeState} from './axialCartridgeModel';
import {carrierDisplayMeasures,carrierMotionPose} from './carrierDisplayModel';
import {carrierGearboxMeasures} from './carrierGearbox';
import {kitPrimitive as p,kitBody,kitMesh,kitHex,kitBore,kitFastener} from './crankMount';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
import {makeSideDriveMount} from './sideDriveMounts';
import {applyPlanetaryAttachments} from './attachments';
import {defaultPlanetary,solvePlanetary} from './model';
const geometry=(r:ManifoldToplevel,parts:WorkplaneShape[],cuts:Manifold[],id:string,name:string,color:string)=>{const body=kitBody(r,parts,cuts);try{return kitMesh(body,id,name,color);}finally{body.delete();}};
export function carrierTower(carrier:WorkplaneShape,s:AxialCartridgeState,orbit:number,r:ManifoldToplevel,id:string,stack=false){
 const m=carrierDisplayMeasures(s),d=carrierGearboxMeasures(s,orbit),top=stack?m.stageRise-4:m.deck-3;
 const additions:WorkplaneShape[]=[carrier];
 for(let i=0;i<s.planets;i++){
  const a=(i+.5)*2*Math.PI/s.planets,inner=d.plateRadius-2,outer=m.towerRadius,length=outer-inner;
  additions.push({...p('box',length+2,5,3,(inner+outer)/2*Math.cos(a),(inner+outer)/2*Math.sin(a),d.plateTop-1),rotation:-a*180/Math.PI},p('cylinder',8,8,top-d.plateTop+2,outer*Math.cos(a),outer*Math.sin(a),d.plateTop-1));
 }
 additions.push(p('cylinder',2*m.deckRadius,2*m.deckRadius,3,0,0,top));
 if(stack)additions.push({...kitHex(8,12,m.stageRise-4.1),x:0,z:0});
 return geometry(r,additions,[],carrier.id,stack?'Carrier with keyed interstage output tower':'Carrier with raised display deck','#39a1bb');
}
/** Display features are driven by the actual carrier; all scenery support is stationary. */
export function addCarrierDisplay(parts:WorkplaneShape[],s:AxialCartridgeState,orbit:number,r:ManifoldToplevel,id:string,options?:{cam?:CamSettings;skipTower?:boolean;measures?:ReturnType<typeof carrierDisplayMeasures>}){
 if(!(s.displayDeck||s.outputMotion&&s.outputMotion!=='none'||s.artwork?.length))return parts;
 const m=options?.measures??carrierDisplayMeasures(s),mode=s.outputMotion??'none',faceCam=mode==='cam'&&isFaceCam(options?.cam),lift=faceCam?7:0,next=[...parts],index=next.findIndex(p=>p.axialCartridgeRole==='carrier');
 if(!options?.skipTower)next[index]={...carrierTower(next[index],s,orbit,r,id),axialCartridgeRole:'carrier'};
 // Broad base, rear panel and overhead slide guide remain one fixed printable body.
 const guideParts:WorkplaneShape[]=[],guideCuts:Manifold[]=[];
 const frameParts=[p('box',s.diameter+100,20,4,0,m.backZ),p('box',20,Math.abs(m.backZ)-m.R-3,3.3,0,(m.backZ-m.R-7)/2,12),p('cylinder',6,6,11.5,0,-m.R-7,3.8),p('box',s.diameter+100,4,m.deck+42,0,m.backZ,0)];
 if(mode!=='none'){
  const center=mode==='cam'?0:32,halfDepth=mode==='cam'?16:6,guideBottom=m.deck+.5+lift;
  // Two rails with retaining roofs capture the follower, with 0.3 mm lateral allowance.
  for(const z of [-halfDepth-1.8,halfDepth+1.8])guideParts.push(p('box',mode==='cam'?50:48,3,9,center+(mode==='cam'?0:1),z,guideBottom),p('box',mode==='cam'?50:48,5,2,center+(mode==='cam'?0:1),z,guideBottom+7));
  if(faceCam){guideParts.push(p('box',3,40,9,-24,0,guideBottom));for(const z of [-13,13])guideParts.push(p('box',3,14,9,center+24,z,guideBottom));guideParts.push(p('box',8,Math.abs(m.backZ)-27,4,center+28,(m.backZ+10-18)/2,m.deck+30),p('box',4,5,33.5,center+28,-38,m.deck+.5),p('box',8,24,4,center+24,-28,guideBottom));}
  else guideParts.push(p('box',3,2*halfDepth+8,9,center+24,0,guideBottom),p('box',8,Math.abs(m.backZ)-halfDepth-11,4,center+28,(m.backZ+10-halfDepth-3)/2,m.deck+30),p('box',4,5,33.5,center+28,-halfDepth-2,m.deck+.5),p('box',8,5,4,center+25,-halfDepth-2,m.deck+.5));
  frameParts.push(p('box',40,18,4,center+28,m.backZ+9,m.deck+26));
  guideParts.push(p('box',40,16,4,center+28,m.backZ+10,m.deck+30));
  for(const [i,x]of [center+16,center+40].entries()){
   guideCuts.push(mountObjectSolid(p('cylinder',4.8,4.8,6,x,m.backZ+10,m.deck+29),r));
   // Keep the receiver in the stationary dock; the guide foot has a clearance hole.
   // Dock bores are subtracted after the frame is fused below.
   next.push({...kitFastener(`${id}-guide-bolt-${i}`,4,8.8,10),x,z:m.backZ+10,elevation:m.deck+34-8.8,rotationX:180,axialCartridgeRole:'guide-bolt'});
  }
 }
 const lidIndex=next.findIndex(p=>p.axialCartridgeRole==='lid');
 const rearClearances=[mountObjectSolid(p('cylinder',7,7,5,0,-m.R-7,11.5),r),mountObjectSolid(p('box',21,Math.abs(m.backZ)-m.R-2,5,0,(m.backZ-m.R-7)/2,11.5),r)];
 next[lidIndex]={...geometry(r,[next[lidIndex]],rearClearances,next[lidIndex].id,'Retaining lip with backdrop bridge clearance',next[lidIndex].color),axialCartridgeRole:'lid'};
 const housingIndex=next.findIndex(p=>p.axialCartridgeRole==='housing');
 next[housingIndex]={...geometry(r,[next[housingIndex],...frameParts],mode==='none'?[]:[(mode==='cam'?0:32)+16,(mode==='cam'?0:32)+40].map(x=>kitBore(r,4,9,m.deck+34,x,m.backZ+10)),next[housingIndex].id,'Fixed housing, backdrop and motion guide','#8b68bd'),axialCartridgeRole:'housing'};
 if(mode!=='none')next.push({...geometry(r,guideParts,guideCuts,`${id}-motion-guide`,'Removable captured-follower guide','#586f83'),axialCartridgeRole:'guide'});
 if(mode!=='none'){
  const cam=mode==='cam',rise=m.deck,neutral=carrierMotionPose(0,mode,options?.cam),pinTop=rise+(cam?(options?.cam?6.2:5.4):14.4),sliderX=neutral.slider;
  const cartridge=cam&&options?.cam?camCartridge(next[index],rise,options.cam,r,id):undefined;
  const drive=cartridge?.mounted??geometry(r,[next[index],p('cylinder',cam?12:6,cam?12:6,cam?5.5:14.5,6,0,rise-.1)],[kitBore(r,3,5.5,pinTop,6),mountObjectSolid(p('cylinder',3.5,3.5,.5,6,0,pinTop-.15),r)],next[index].id,cam?'Carrier deck with eccentric cam':'Carrier deck with crank pin','#39a1bb');
  next[index]={...drive,axialCartridgeRole:'carrier'};
  if(cartridge)next.push({...cartridge.puck,axialCartridgeRole:'cam-cartridge'},...cartridge.bolts.map(b=>({...b,axialCartridgeRole:'cam-bolt' as const})));
  const sliderCuts=faceCam?[]:cam?[mountObjectSolid(p('box',12.6,options?.cam?28.6:24.6,7,sliderX,0,rise),r)]:[kitBore(r,3,5.5,pinTop,sliderX),mountObjectSolid(p('cylinder',3.5,3.5,.5,sliderX,0,pinTop-.15),r)];
  const sliderParts=[p('box',20,cam?32:12,4,sliderX,0,rise+1+lift),p('box',2,8,19.2-lift,sliderX+9,0,rise+4.8+lift),p('box',16,16,3,sliderX+8,0,rise+21)];
  if(faceCam)sliderParts.push(p('box',30,6,3,sliderX+14,0,rise+9),p('cylinder',6,6,9.1,sliderX+28,0,rise+2.9));
  if(!cam)sliderParts.push(p('cylinder',6,6,10,sliderX,0,rise+4.4));
  next.push({...geometry(r,sliderParts,sliderCuts,`${id}-motion-slider`,cam?'Captured eccentric-cam follower':'Guided connecting-rod slider','#e8b76c'),axialCartridgeRole:'motion-slider'});
  if(!cam){
   // The rod runs above the deck; its two journals are positively retained.
   const rod=geometry(r,[p('box',32,10,3,22,0,rise+10),p('cylinder',12,12,3,6,0,rise+10),p('cylinder',12,12,3,38,0,rise+10)],[6,38].map(x=>mountObjectSolid(p('cylinder',6.6,6.6,5,x,0,rise+9),r)),`${id}-motion-rod`,'Connecting rod with two journal bores','#805638');
   next.push({...rod,axialCartridgeRole:'motion-rod'});
  }
  for(const [i,x] of (faceCam?[]:cam?[neutral.x]:[6,38]).entries())next.push({...kitFastener(`${id}-motion-cap-${i}`,3,5.3,10),x,z:cam?neutral.z:0,rotationX:180,elevation:pinTop-5.3,axialCartridgeRole:'motion-cap'});
 }
 const occupied=new Set<string>();
 for(const a of s.artwork??[]){
  if(a.unresolved)throw Error(`${a.name}: ${a.unresolved}. Restore the source or make the artwork independent.`);
  const role=a.target==='housing'?'housing':a.target==='slider'?'motion-slider':'carrier',i=next.findIndex(p=>p.axialCartridgeRole===role);if(i<0)throw Error('Choose an available artwork target.');
  const x=a.x+(a.target==='slider'?carrierMotionPose(0,mode,options?.cam).slider+8:0),z=a.z+(a.target==='housing'?m.backZ:0),face=a.target==='housing'?m.deck+42:a.target==='slider'?m.deck+24:m.deck;
  if(a.target==='output'&&mode!=='none'&&Math.hypot(a.x,a.z)<24)throw Error('Keep output artwork at least 24 mm from the cam/link mechanism.');
  if(a.target==='slider'&&Math.hypot(a.x,a.z)>3)throw Error('Keep slider artwork centered on its guided carriage.');
  const proxy={...a,target:'base' as const,operation:'union' as const,face:'front' as const,x,z,offset:0,connector:{kind:'hex-screw' as const,clearance:s.journalClearance??.25}};
  if(a.removable){
   const key=`${role}/${x}/${z}`;if(occupied.has(key))throw Error('Artwork mounts cannot share the same position.');occupied.add(key);
   const mount=makeSideDriveMount(next[i],proxy,x,z,face,r,`${id}-${a.id}`);next[i]={...mount.mounted,axialCartridgeRole:role};
   next.push({...mount.cap,sideDriveRole:undefined,sideDriveAttachmentKey:a.id,axialCartridgeRole:'artwork'},{...mount.bolt,sideDriveRole:undefined,sideDriveAttachmentKey:a.id,axialCartridgeRole:'artwork-screw'});
  }else{
   const state={...defaultPlanetary(),height:face,attachments:[{...proxy,target:'sun' as const,connector:undefined}]};
   next[i]={...applyPlanetaryAttachments([next[i]],state,solvePlanetary(defaultPlanetary()),r)[0],axialCartridgeRole:role};
  }
 }
 // All added interfaces must remain separate from other parts in the neutral pose.
 const moving=next.filter(p=>['carrier','motion-slider','motion-rod','artwork','artwork-screw'].includes(p.axialCartridgeRole!));
 const fixed=next.filter(p=>['housing','lid','display-frame','guide','guide-bolt','input-knob','crank-grip','planet-cap'].includes(p.axialCartridgeRole!));
 // These stationary meshes do not change during the check. Retain the exact
 // reconstructed solids (not pre-mesh CSG intermediates) for this invocation.
 // Lazy mounting preserves pair/error order; only this scope owns the handles.
 const fixedBodies:Manifold[]=[];
 try{
  for(const a of moving){const body=mountObjectSolid(a,r);try{for(let i=0;i<fixed.length;i++){
   const other=fixedBodies[i]??(fixedBodies[i]=mountObjectSolid(fixed[i],r)),overlap=body.intersect(other);
   try{if(overlap.volume()>.03)throw Error(`${a.name} intersects ${fixed[i].name}; change artwork position or recipe.`);}finally{overlap.delete();}
  }}finally{body.delete();}}
 }finally{fixedBodies.forEach(body=>body.delete());}
 return next;
}
/** The exposed outer rim of the interstage bridge is a second physical artwork output. */
export function addIntermediateArtwork(parts:WorkplaneShape[],s:AxialCartridgeState,r:ManifoldToplevel,id:string){
 const next=[...parts],face=carrierDisplayMeasures(s).stageRise-1,index=next.findIndex(p=>p.axialCartridgeRole==='carrier'),stage=next.find(p=>p.axialCartridgeRole==='stage');
 const occupied=new Set<string>();
 for(const a of s.artwork?.filter(a=>a.target==='intermediate')??[]){
  const key=`${a.x}/${a.z}`;if(occupied.has(key))throw Error('Intermediate artwork mounts cannot share a position.');occupied.add(key);
  if(a.unresolved)throw Error(`${a.name}: ${a.unresolved}`);
  const proxy={...a,target:'base' as const,face:'front' as const,operation:'union' as const,offset:0,connector:{kind:'hex-screw' as const,clearance:s.journalClearance??.25}};
  if(a.removable){const mount=makeSideDriveMount(next[index],proxy,a.x,a.z,face,r,`${id}-${a.id}`);next[index]={...mount.mounted,axialCartridgeRole:'carrier'};next.push({...mount.cap,sideDriveRole:undefined,sideDriveAttachmentKey:a.id,axialCartridgeRole:'artwork'},{...mount.bolt,sideDriveRole:undefined,sideDriveAttachmentKey:a.id,axialCartridgeRole:'artwork-screw'});}
  else {const state={...defaultPlanetary(),height:face,attachments:[{...proxy,target:'sun' as const,connector:undefined}]};next[index]={...applyPlanetaryAttachments([next[index]],state,solvePlanetary(defaultPlanetary()),r)[0],axialCartridgeRole:'carrier'};}
 }
 if(stage&&s.artwork?.some(a=>a.target==='intermediate')){const upper=mountObjectSolid(stage,r);try{for(const p of next.filter(p=>p.axialCartridgeRole==='carrier'||p.axialCartridgeRole==='artwork'||p.axialCartridgeRole==='artwork-screw')){const body=mountObjectSolid(p,r);try{const overlap=body.intersect(upper);try{if(overlap.volume()>.03)throw Error('Intermediate artwork intersects the upper stage. Use the exposed outer rim and smaller artwork.');}finally{overlap.delete();}}finally{body.delete();}}}finally{upper.delete();}}
 return next;
}
