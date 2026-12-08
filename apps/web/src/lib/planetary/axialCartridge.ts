import {addCarrierHandDrive} from './carrierHandDrive';
import {carrierUsesOutsideCrank} from './carrierHandDriveModel';
import {restoreGroupedChildren} from '@/lib/editorBooleans';
import {addCarrierDisplay,addIntermediateArtwork} from './carrierDisplay';
import {addCarrierStack} from './carrierStack';
import {addCarrierOutput} from './carrierGearbox';
import {axialCartridgeKey,cartridgeSolverState,cartridgeFromPlanetary,validateAxialCartridge,type AxialCartridgeState} from './axialCartridgeModel';
import {probeAxialTranslation} from './analysis';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
import type {ManifoldToplevel} from 'manifold-3d';
import type {WorkplaneShape} from '@/types/layerling';
import {createGearGeometry,involuteGearDiameter,internalGearDiameter,gearDedendum} from '@/lib/gearGeometry';
import {positionsShape,bundle} from '@/lib/terrain/manufacturing';
import {boundsForShapesOfVertices} from '@/lib/editorMeshCore';
import {kitPrimitive,kitBody,kitMesh,kitBore,kitFastener} from './crankMount';
import {defaultPlanetary,planetaryPhases,solvePlanetary,type PlanetaryState} from './model';
export const CARTRIDGE_FLOOR=4,CARTRIDGE_LID=3;
/** Separate assembled architecture: spur teeth plus stationary planar axial stops. */
export function buildAxialCartridge(input:PlanetaryState,r:ManifoldToplevel,totalAxialGap=.3,id='axial-cartridge',solidSun=false){
 if(!Number.isFinite(totalAxialGap)||totalAxialGap<.2||totalAxialGap>1)throw Error('Cartridge total axial design gap: choose 0.20–1.00 mm.');
 if(input.profile==='round')throw Error('The axial cartridge currently requires native involute teeth.');
 if(input.outerStage)throw Error('The axial cartridge currently supports one stage.');
 const state:PlanetaryState={...defaultPlanetary(),...input,center:solidSun?'solid':'finger',opening:solidSun?0:input.center==='finger'?input.opening:Math.min(23,input.diameter*.3),helix:25,axialAllowance:0,firstLayerRelief:0,edgeRelief:.1,outerStage:undefined,crank:undefined,attachments:undefined,manufacturing:undefined,grip:'smooth'};
 const q=solvePlanetary(state),R=state.diameter/2,top=CARTRIDGE_FLOOR+state.height+totalAxialGap,aperture=solidSun?10.8:state.opening+.8;
 const sunRoot=q.module*(q.sun-2*gearDedendum(state.profile)),planetRoot=q.module*(q.planet-2*gearDedendum(state.profile));
 if(sunRoot-aperture<2.4||planetRoot<=0)throw Error('Increase the sun wall or mechanism size to leave a retaining lip.');
 const windows=Math.min(6,state.height*.5,planetRoot*.5),fasteners=Array.from({length:3},(_,i)=>({x:(R+5)*Math.cos(i*2*Math.PI/3),z:(R+5)*Math.sin(i*2*Math.PI/3)}));
 function gear(type:'sun'|'ring'|'planet',index=0){
  const ring=type==='ring',teeth=ring?q.ring:type==='sun'?q.sun:q.planet,h=ring?state.height+totalAxialGap+.05:state.height;
  const diameter=ring?internalGearDiameter(q.module,teeth,state.rim,state.profile):involuteGearDiameter(q.module,teeth,state.profile),phase=planetaryPhases(q,index,state.planets),angle=ring?phase.ring:type==='sun'?phase.sun:phase.planet;
  const geo=createGearGeometry({width:diameter,depth:diameter,height:h,teeth,gearType:ring?'internal':'spur',gearProfile:state.profile??'involute',gearPressureAngle:state.pressureAngle??20,gearBacklash:type==='sun'?q.sunBacklash:ring?q.ringBacklash:q.backlash,gearRim:state.rim,ringRackHelixAngle:0,ringRackHerringbone:false,centerHoleSize:type==='sun'?state.opening:0,...(type==='sun'?{centerHoleMinimumWall:2}:{})});
  try{const raw=geo.index?geo.toNonIndexed():geo;try{
   const a=Array.from(raw.getAttribute('position').array),c=Math.cos(angle),s=Math.sin(angle),x=type==='planet'?q.orbit*Math.cos(phase.orbit):0,z=type==='planet'?q.orbit*Math.sin(phase.orbit):0,y=ring?CARTRIDGE_FLOOR-.05:CARTRIDGE_FLOOR+totalAxialGap/2;
   return positionsShape(a.map((v,i)=>{const k=i-i%3;return i%3===0?a[k]*c-a[k+2]*s+x:i%3===2?a[k]*s+a[k+2]*c+z:v+y;}),`${id}-${type}-${index}`,type==='planet'?`Spur planet ${index+1}`:`Spur ${type}`,type==='planet'?'#e8b76c':'#7351ab');
  }finally{if(raw!==geo)raw.dispose();}}finally{geo.dispose();}
 }
 const sun=gear('sun'),planets=Array.from({length:state.planets},(_,i)=>gear('planet',i)),ring=gear('ring');
 const bore=(diameter:number,height:number,y:number,x=0,z=0)=>kitBody(r,[kitPrimitive('cylinder',diameter,diameter,height,x,z,y)]);
 const housing=kitBody(r,[ring,kitPrimitive('cylinder',(R+10)*2,(R+10)*2,CARTRIDGE_FLOOR),...fasteners.map(p=>kitPrimitive('cylinder',8,8,top,p.x,p.z))],[bore(aperture,top+2,-1),...fasteners.map(p=>kitBore(r,4,10.7,top+CARTRIDGE_LID,p.x,p.z))]);
 let base:WorkplaneShape;try{base=kitMesh(housing,`${id}-housing`,'Stationary spur ring and lower axial stop','#8b68bd');}finally{housing.delete();}
 const cover=kitBody(r,[kitPrimitive('cylinder',(R+10)*2,(R+10)*2,CARTRIDGE_LID,0,0,top)],[bore(aperture,CARTRIDGE_LID+2,top-1),...fasteners.map(p=>bore(4.8,CARTRIDGE_LID+2,top-1,p.x,p.z)),...Array.from({length:state.planets},(_,i)=>bore(windows,CARTRIDGE_LID+2,top-1,q.orbit*Math.cos(i*2*Math.PI/state.planets),q.orbit*Math.sin(i*2*Math.PI/state.planets)))]);
 let lid:WorkplaneShape;try{lid=kitMesh(cover,`${id}-lid`,'Removable upper axial stop and inspection windows');}finally{cover.delete();}
 const screws=fasteners.map((p,i)=>({...kitFastener(`${id}-lid-screw-${i}`,4,10.6,9),x:p.x,z:p.z,rotationX:180,elevation:top+CARTRIDGE_LID-10.6}));
 const moving=[sun,...planets],parts=[base,lid,...moving,...screws];
 return {parts,movingIds:moving.map(p=>p.id),stationaryIds:[base.id,lid.id],recipe:{architecture:'assembled spur cartridge',gearType:'spur',toothProfile:state.profile??'involute',pressureAngle:state.pressureAngle??20,rim:state.rim,lowerPlateThickness:CARTRIDGE_FLOOR,upperPlateThickness:CARTRIDGE_LID,screwCount:3,screwNominalDiameter:4,screwPitch:1.2,screwLength:10.6,diameter:state.diameter,gearHeight:state.height,totalAxialGap,normalGap:state.normalGap,sunGap:state.sunGap??state.normalGap,ringGap:state.ringGap??state.normalGap,opening:state.opening,module:q.module,sunTeeth:q.sun,planetTeeth:q.planet,ringTeeth:q.ring,planets:state.planets,lowerStopY:CARTRIDGE_FLOOR,upperStopY:top,windowDiameter:windows},solution:q};
}
export function axialCartridgePrintParts(parts:readonly WorkplaneShape[]){
 let x=0,z=0,row=0;
 return parts.map(source=>{
  const p={...source};if(p.kind==='thread'){p.rotationX=0;p.rotationZ=0;}
  const b=boundsForShapesOfVertices([p]),w=b.maxX-b.minX,d=b.maxZ-b.minZ;
  if(x&&x+w>240){x=0;z+=row+10;row=0;}
  p.x+=x-b.minX;p.z+=z-b.minZ;p.elevation=(p.elevation??0)-b.minY;x+=w+10;row=Math.max(row,d);return p;
 });
}

export const AXIAL_CARTRIDGE_INSTRUCTIONS='Assembled spur-gear axial-clearance test cartridge, not a print-in-place herringbone spinner. Print the separate parts flat and keep the A-value marker with this kit. Seat the full-height sun and planets in the stationary ring/housing with their teeth meshed. Fit the upper stop plate onto the three posts and hand-tighten the three native printed 4 mm nominal screws. Hold the housing and turn the sun through its finger opening. The stationary floor and lid define a total axial design window; actual printed free play must be measured. No claim of tilt/escape proof, bearing load, lifetime or motor suitability. The inspection windows are smaller than the modeled planet root core and gear height, but combined escape paths have not been exhaustively analyzed. Assembled layout has illustrative fixed-ring/sun-input preview; use Separate print parts before slicing. Hide the lid or use native section view to inspect the stops. No source artwork or crank is copied. This geometry-only file supplies no slicer process profile.';
function cartridgeLabel(diameter:number,totalAxialGap:number):WorkplaneShape{
 return {id:'axial-cartridge-label',name:`Total axial design window ${totalAxialGap.toFixed(2)} mm`,kind:'text',text:`AX ${totalAxialGap.toFixed(2)}`,font:'Sans',width:30,depth:5,height:1.2,size:30,x:0,z:diameter/2+20,elevation:0,rotation:0,color:'#8b68bd'};
}
export async function axialCartridgeProject(input:PlanetaryState,r:ManifoldToplevel,totalAxialGap=.3,layout:'print'|'assembled'='print'){
 const {loadTextFonts}=await import('@/lib/textFonts');await loadTextFonts();
 const settings=cartridgeFromPlanetary(input,totalAxialGap,layout),shape=buildAxialCartridgeShape(settings,r),shapes=[shape];
 const {exportLylProject}=await import('@/lib/lylProject'),{editorHistoryEntry}=await import('@/lib/editorHistory'),{DEFAULT_WORKPLANE_WORKSPACE,DEFAULT_SNAP_GRID}=await import('@/lib/workplaneSettings');
 return exportLylProject({projectId:'axial-cartridge',projectName:`Axial cartridge ${totalAxialGap.toFixed(2)} mm ${layout}`,description:AXIAL_CARTRIDGE_INSTRUCTIONS+'\nExact generated recipe: '+JSON.stringify(settings),createdAt:Date.now(),modifiedAt:Date.now(),shapes,history:[editorHistoryEntry(shapes,shapes.map(p=>p.id),[])],historyIndex:0,assets:[],workspace:DEFAULT_WORKPLANE_WORKSPACE,snapGrid:DEFAULT_SNAP_GRID,placementElevation:0});
}
export async function axialCartridgePacket(input:PlanetaryState,r:ManifoldToplevel,totalAxialGap=.3){
 const {zipSync,strToU8}=await import('fflate'),{meshForShape}=await import('@/lib/editorMeshCore'),{exportMeshesTo3mfAsync}=await import('@/lib/threemfExport');
 const {loadTextFonts}=await import('@/lib/textFonts');await loadTextFonts();
 const kit=buildAxialCartridge(input,r,totalAxialGap),parts=axialCartridgePrintParts([...kit.parts,cartridgeLabel(input.diameter,totalAxialGap)]);
 const probes=inspectAxialCartridge(kit,r);
 const model=await exportMeshesTo3mfAsync(parts.map(p=>({...meshForShape(p),name:p.name,color:p.color})),{title:`Assembled spur axial cartridge ${totalAxialGap.toFixed(2)} mm`});
 return zipSync({'Axial-cartridge-print.3mf':model,'recipe.json':strToU8(JSON.stringify(kit.recipe,null,2)),'AXIAL-PROBES.json':strToU8(JSON.stringify(probes,null,2)),'ASSEMBLY.txt':strToU8(AXIAL_CARTRIDGE_INSTRUCTIONS),'RESULTS.csv':strToU8('printer,material,nozzle_mm,layer_height_mm,axial_design_window_mm,measured_sun_play_mm,measured_planet_play_mm,starting_resistance,binding,thread_fit,minutes_run,wear,notes\n'+[...Array(4).fill(''),totalAxialGap,...Array(8).fill('')].join(',')+'\n')});
}

export function inspectAxialCartridge(kit:ReturnType<typeof buildAxialCartridge>,r:ManifoldToplevel){
 const gap=kit.recipe.totalAxialGap,distances=[0,Math.max(0,gap/2-.02),gap/2+.02],bodies=new Map(kit.parts.map(p=>[p.id,mountObjectSolid(p,r)]));
 try{return {totalAxialDesignWindow:gap,distances,parts:kit.parts.filter(p=>kit.movingIds.includes(p.id)).map(p=>({id:p.id,name:p.name,directions:probeAxialTranslation(bodies.get(p.id)!,kit.stationaryIds.map(id=>bodies.get(id)!),distances)})),scope:'Sampled straight axial displacements of centered full-height spur gears against stationary housing/lid. Not measured printed free play, tilt/escape proof or durability validation.'};}finally{bodies.forEach(b=>b.delete());}
}

/** Native editable root; only gear wrappers move in assembled preview. */
export function buildAxialCartridgeShape(settings:AxialCartridgeState,r:ManifoldToplevel,id='axial-cartridge-native'):WorkplaneShape{
 validateAxialCartridge(settings);const kit=buildAxialCartridge(cartridgeSolverState(settings),r,settings.totalAxialGap,id,Boolean(settings.carrierOutput));
 let parts:WorkplaneShape[]=(settings.carrierOutput?addCarrierOutput(kit,settings,r,id):kit.parts).map(p=>({...p,axialCartridgeRole:p.axialCartridgeRole??(p.id===kit.stationaryIds[0]?'housing':p.id===kit.stationaryIds[1]?'lid':p.id===kit.movingIds[0]?'sun':kit.movingIds.includes(p.id)?'planet':'bolt') as import('./axialCartridgeModel').AxialCartridgeRole}));
 if(settings.carrierOutput){
  if(settings.stages===2){
   const upper=buildAxialCartridgeShape({...settings,stages:1,inputDrive:'knob',mountingEars:false,layout:'assembled',artwork:settings.artwork?.filter(a=>a.target!=='intermediate')},r,`${id}-stage-2`);
   parts=addIntermediateArtwork(addCarrierStack(parts,upper,settings,kit.solution.orbit,r,id),settings,r,id);
  }else parts=addCarrierDisplay(parts,settings,kit.solution.orbit,r,id);
 }
 if(carrierUsesOutsideCrank(settings))parts=addCarrierHandDrive(parts,settings,kit.solution.orbit,r,id);
 if(settings.layout==='print'){parts=parts.map(p=>p.axialCartridgeRole==='stage'?({...bundle(axialCartridgePrintParts(restoreGroupedChildren(p)),p.id,p.name),axialCartridgeRole:'stage' as const,axialCartridge:{...p.axialCartridge!,layout:'print' as const,generatedFor:axialCartridgeKey({...p.axialCartridge!,layout:'print'})}}):p);parts=axialCartridgePrintParts(settings.carrierOutput?parts:[...parts,{...cartridgeLabel(settings.diameter,settings.totalAxialGap),id:`${id}-label`,axialCartridgeRole:'label'}]);}
 // Text markers use measured glyph bounds rather than their nominal text box.
 const bounds=boundsForShapesOfVertices(parts),root=bundle(parts,id,settings.carrierOutput?'Planetary Carrier Gearbox':'Axial Gear Cartridge'),x=(bounds.minX+bounds.maxX)/2,z=(bounds.minZ+bounds.maxZ)/2;
 const width=bounds.maxX-bounds.minX,depth=bounds.maxZ-bounds.minZ;
 return {...root,x,z,width,depth,height:bounds.maxY-bounds.minY,size:Math.max(width,depth),groupedShapes:root.groupedShapes!.map(p=>({...p,x:p.x-(x-root.x),z:p.z-(z-root.z)})),planetaryAxis:[-x,-z],axialCartridge:{...settings,generatedFor:axialCartridgeKey(settings)}};
}
