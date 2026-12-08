import type {ManifoldToplevel} from 'manifold-3d';
import type {WorkplaneShape} from '@/types/layerling';
import {sasquatchIllustration} from './sasquatchSources';
import {makePlanetaryAttachment} from './attachments';
import {withKineticShowcase} from './kineticShowcase';
import {withChoreography} from './choreography';
import {withUpperStory} from './sideDriveStory';
import {withForestScenery} from './forestScenery';
import {loadTextFonts} from '@/lib/textFonts';
import {individualDancers} from './danceFormation';
import {defaultSideDrive,type SideDriveArtwork} from './sideDriveModel';
import {buildSideDrive} from './sideDrive';
import {kitBody,kitMesh,kitPrimitive} from './crankMount';
import {copyMountObject} from '@/lib/shadowbox/mountObject';
import {exportLylProject} from '@/lib/lylProject';
import {editorHistoryEntry} from '@/lib/editorHistory';
import {DEFAULT_WORKPLANE_WORKSPACE,DEFAULT_SNAP_GRID} from '@/lib/workplaneSettings';
export const FOREST_CAROUSEL_INSTRUCTIONS='Applied Sasquatch Forestry: fixed tree on a removable keyed socket above the stationary sun retaining screw, six orbiting and individually spinning Sasquatches, a geared side crank, a stationary titled woodland backdrop with mountains and pines, and an optional rotating cage carrying an indexed interchangeable cam and articulated waving hand. Cam presets share the same sinusoidal law; stroke and relative phase change physically. The guided artwork becomes a fixed figure beside its pivoting hand when waving is enabled. Tighten the sun screw before fitting the tree and its M4 cross screw. Tree and dancers detach independently; do not glue the moving planets to the base. Artwork controls change individual starting directions, sources and scale; these do not change the physical gear ratios. Inspect a full cycle after artwork edits. Export only the selected assembly using its print-copy action, not the separate linked editing sources. No slicer profile is embedded. Prototype: physical fit, comfort and durability remain unverified.';
export function buildForestCarousel(r:ManifoldToplevel,upperStory=true,showcase=false):WorkplaneShape[]{
 const figure={...sasquatchIllustration('sasquatch',14,2,'forest-sasquatch-source'),rotationX:90,x:230,color:'#805638',name:'Woodland dancer · editable Sasquatch source'};
 const pine=copyMountObject({...sasquatchIllustration('pine',24,2,'forest-pine-profile'),rotationX:90});
 const treeBody=kitBody(r,[pine,{...pine,rotation:90},kitPrimitive('cylinder',12,12,2)]);
 let tree:WorkplaneShape;try{tree={...kitMesh(treeBody,'forest-tree-source','Crossed pine · editable stationary tree','#336c4c'),x:260};}finally{treeBody.delete();}
 const dancer:SideDriveArtwork={...makePlanetaryAttachment(figure,'forest-dancers'),target:'all-planets',connector:{kind:'hex-screw',clearance:.25}};
 const centerpiece:SideDriveArtwork={...makePlanetaryAttachment(tree,'forest-centerpiece'),target:'centerpiece',connector:{kind:'hex-screw',clearance:.25}};
 const state={...defaultSideDrive(),diameter:100,module:2,pinionTeeth:40,artwork:[dancer,centerpiece]};
 const forest=withForestScenery({...state,artwork:individualDancers(state,dancer.id,'circle')});
 const full=upperStory?withUpperStory(forest):forest;
 if(upperStory)full.upperStory={...full.upperStory!,cam:{eccentric:6,phase:0},wave:true};
 const recipe=showcase?withChoreography(withKineticShowcase(full),'double-take'):full;
 const assembly=buildSideDrive(recipe,r,'sasquatch-forest-carousel');
 assembly.name=showcase?'Sasquatch Afterparty · concentric heartbeat show':'Applied Sasquatch Forestry · dancing carousel';
 return [assembly,figure,tree];
}
export async function forestCarouselProject(r:ManifoldToplevel,upperStory=true,showcase=false){await loadTextFonts();const shapes=buildForestCarousel(r,upperStory,showcase);return exportLylProject({projectId:'sasquatch-forest-carousel',projectName:shapes[0].name,description:FOREST_CAROUSEL_INSTRUCTIONS,createdAt:Date.now(),modifiedAt:Date.now(),shapes,history:[editorHistoryEntry(shapes,[shapes[0].id],[])],historyIndex:0,assets:[],snapGrid:DEFAULT_SNAP_GRID,placementElevation:0,workspace:DEFAULT_WORKPLANE_WORKSPACE});}
