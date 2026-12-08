import type {ManifoldToplevel} from 'manifold-3d';
import type {WorkplaneShape} from '@/types/layerling';
import {exportLylProject} from '@/lib/lylProject';
import {editorHistoryEntry} from '@/lib/editorHistory';
import {DEFAULT_WORKPLANE_WORKSPACE,DEFAULT_SNAP_GRID} from '@/lib/workplaneSettings';
import {loadTextFonts} from '@/lib/textFonts';
import {makePlanetaryAttachment} from './attachments';
import {defaultSideDrive,sideDriveMechanism,sideDriveMotion,type SideDriveArtwork} from './sideDriveModel';
import {solvePlanetary,outerPlanetaryState} from './model';
import {buildSideDrive} from './sideDrive';
import {sasquatchIllustration} from './sasquatchSources';
import {kitPrimitive} from './crankMount';
export const SASQUATCH_SCENE_INSTRUCTIONS='Applied Sasquatch Mechanics: six removable running-Sasquatch badges, mountains and pines on a fixed backdrop, geared side crank and a removable clicker initially slid into quiet mode. The supplied SVGs are imported through the native geometry path; separate source objects remain linked for resize, orientation or replacement. Edit an existing source or replace it with your own sketch/SVG in Artwork on this drive. Clicker mode updates the modeled physical slide; loosen both printed screws before moving the real module 3 mm, then retighten. Elasticity, sound and spring lifetime are not simulated or certified. Export the selected assembly using Export print copy 3MF; editing sources are not extra print parts. No measured fit or motor performance is claimed.';
export function buildSasquatchScene(r:ManifoldToplevel,counterRotating=false):WorkplaneShape[]{
 const settings={...defaultSideDrive(),concentric:counterRotating,outerDiameter:120},R=counterRotating?60:35,backdropZ=-(R+12)+2.5;
 const sasquatch={...sasquatchIllustration('sasquatch',14,2,'sasquatch-scene-source'),name:counterRotating?'Running Sasquatch · linked engraving source':'Running Sasquatch · linked badge source',x:220,color:'#805638'};
 const mountains={...sasquatchIllustration('mountains',counterRotating?100:80,1.6,'sasquatch-mountain-source'),name:'Mountains · linked backdrop source',x:250,rotationX:90,color:'#586f83'};
 const pine={...sasquatchIllustration('pine',14,1.6,'sasquatch-pine-source'),name:'Pine · linked backdrop source',x:310,rotationX:90,color:'#336c4c'};
 const title:WorkplaneShape={...kitPrimitive('box',counterRotating?125:77,7,1.5),kind:'text',text:'APPLIED SASQUATCH MECHANICS',font:'Sans',rotationX:90,id:'sasquatch-title-source',name:'Scene title · edit this text',x:350,color:'#eeeeee'};
 const artwork:SideDriveArtwork[]=[
  {...makePlanetaryAttachment(sasquatch,'running-sasquatches'),target:'all-planets' as const,connector:{kind:'hex-screw' as const,clearance:.25}},
  {...makePlanetaryAttachment(mountains,'mountain-backdrop'),target:'base' as const,z:backdropZ,offset:30},
  {...makePlanetaryAttachment(pine,'left-pine'),target:'base' as const,x:counterRotating?-50:-32,z:backdropZ,offset:6},
  {...makePlanetaryAttachment(pine,'right-pine'),target:'base' as const,x:counterRotating?50:32,z:backdropZ,offset:6},
  {...makePlanetaryAttachment(title,'sasquatch-title'),target:'base' as const,z:backdropZ,offset:66}
 ];
 if(counterRotating){
  const core=sideDriveMechanism(settings),q=solvePlanetary(core),outer=solvePlanetary(outerPlanetaryState(core)),motion=sideDriveMotion(settings,1);
  if(!motion.outer||motion.planet*motion.outer.planet>=0)throw Error('This scene requires opposite planet-spin directions.');
  const fit=(solution:typeof q)=>Math.min(1,2*(solution.module*(solution.planet-2.5)/2-1)/Math.hypot(sasquatch.width,sasquatch.depth??sasquatch.size));
  const original=artwork[0];artwork.splice(0,1,{...original,connector:undefined,operation:'subtract',scale:fit(q)},{...original,id:'outer-running-sasquatches',target:'all-outer-planets',connector:undefined,operation:'subtract',scale:fit(outer)});
 }
 const shape=buildSideDrive({...settings,display:{width:counterRotating?145:95,height:80,thickness:4},clicker:{mode:'free',engagement:.2,wire:1.2},artwork},r,counterRotating?'sasquatch-counterrotation':'sasquatch-scene');
 shape.name=counterRotating?'Counter-rotating Sasquatches':'Applied Sasquatch Mechanics';
 return [shape,sasquatch,mountains,pine,title];
}
export async function sasquatchSceneProject(r:ManifoldToplevel,counterRotating=false){
 await loadTextFonts();const shapes=buildSasquatchScene(r,counterRotating),history=[editorHistoryEntry(shapes,[shapes[0].id],[])];
 return exportLylProject({projectId:counterRotating?'counter-rotating-sasquatches':'applied-sasquatch-mechanics',projectName:shapes[0].name,description:counterRotating?'Two real mechanically coupled stages. Running Sasquatch silhouettes are engraved within the root faces of the two planet sets, whose body-spin directions oppose one another. The rings share a fixed side-input shaft and do not themselves counter-rotate. Engravings avoid above-face ornaments in the upper drive-pinion sweep. Sources stay linked and replaceable. Clicker starts disengaged. Prototype, not physically validated.':SASQUATCH_SCENE_INSTRUCTIONS,createdAt:Date.now(),modifiedAt:Date.now(),shapes,history,historyIndex:0,assets:[],workspace:DEFAULT_WORKPLANE_WORKSPACE,snapGrid:DEFAULT_SNAP_GRID,placementElevation:0});
}
