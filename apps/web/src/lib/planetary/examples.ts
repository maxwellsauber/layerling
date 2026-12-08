import type {ManifoldToplevel} from 'manifold-3d';
import type {WorkplaneShape} from '@/types/layerling';
import {loadTextFonts} from '@/lib/textFonts';
import {exportLylProject} from '@/lib/lylProject';
import {editorHistoryEntry} from '@/lib/editorHistory';
import {DEFAULT_WORKPLANE_WORKSPACE,DEFAULT_SNAP_GRID} from '@/lib/workplaneSettings';
import {defaultPlanetary,type PlanetaryState} from './model';
import {buildPlanetary} from './geometry';
import {makePlanetaryAttachment} from './attachments';
import type {ProjectVariable} from '@/lib/projectVariables';
export type PlanetaryExample='sasquatch-afterparty'|'sasquatch-forest-carousel'|'carrier-sasquatch-display'|'cranky-sasquatch-counterrotation'|'cranky-sasquatch-display'|'cranky-kinetic-display'|'axial-cartridge'|'axial-cartridge-assembly'|'side-fit'|'classic'|'orbiting-artwork'|'kinetic-logo'|'product-family'|'concentric'|'hand-crank'|'full-crank-kit'|'crank-kit-assembly'|'side-crank'|'side-crank-print'|'side-motor'|'side-motor-print';
export async function planetaryExampleProject(example:PlanetaryExample,runtime?:ManifoldToplevel,kitState?:PlanetaryState,driveState?:import("./sideDriveModel").SideDriveState,cartridgeGap=.3){
 if(!['sasquatch-afterparty','sasquatch-forest-carousel','carrier-sasquatch-display','cranky-sasquatch-counterrotation','cranky-sasquatch-display','cranky-kinetic-display','axial-cartridge','axial-cartridge-assembly','side-fit','classic','orbiting-artwork','kinetic-logo','product-family','concentric','hand-crank','full-crank-kit','crank-kit-assembly','side-crank','side-crank-print','side-motor','side-motor-print'].includes(example))throw Error('Unknown planetary example.');
 await loadTextFonts();const {getManifoldRuntime}=await import('@/lib/editorMeshCore'),r=runtime??await getManifoldRuntime();
 if(example==='sasquatch-afterparty'){const {forestCarouselProject}=await import('./forestCarousel');return forestCarouselProject(r,true,true);}
 if(example==='sasquatch-forest-carousel'){const {forestCarouselProject}=await import('./forestCarousel');return forestCarouselProject(r);}
 if(example==='carrier-sasquatch-display'){const {carrierSceneProject}=await import('./carrierScene');return carrierSceneProject(r);}
 if(example==='axial-cartridge'||example==='axial-cartridge-assembly'){const {axialCartridgeProject}=await import('./axialCartridge');return axialCartridgeProject(kitState??defaultPlanetary(),r,cartridgeGap,example.endsWith('-assembly')?'assembled':'print');}
 if(example==='cranky-sasquatch-display'||example==='cranky-sasquatch-counterrotation'){const {sasquatchSceneProject}=await import('./sasquatchScene');return sasquatchSceneProject(r,example==='cranky-sasquatch-counterrotation');}
 if(example==='cranky-kinetic-display'){
  const {buildSideDrive}=await import('./sideDrive'),{defaultSideDrive}=await import('./sideDriveModel'),{kitPrimitive}=await import('./crankMount');
  const badge:WorkplaneShape={...kitPrimitive('cylinder',7,7,2),kind:'star',starPoints:5,starInnerSize:3.5,id:'cranky-star-source',name:'Edit this star or replace it with your artwork',x:220,color:'#efbe4c'};
  const title:WorkplaneShape={...kitPrimitive('box',48,9,1.5),kind:'text',text:'CRANKY',font:'Sans',rotationX:90,id:'cranky-title-source',name:'Edit this backdrop title',x:250,color:'#eeeeee'};
  const stars={...makePlanetaryAttachment(badge,'cranky-star-artwork'),target:'all-planets' as const,connector:{kind:'hex-screw' as const,clearance:.25}};
  const label={...makePlanetaryAttachment(title,'cranky-title-artwork'),target:'base' as const,z:-44.5,offset:44};
  const shape=buildSideDrive({...defaultSideDrive(),display:{width:80,height:60,thickness:4},artwork:[stars,label]},r,'cranky-kinetic-display');shape.name='Cranky orbiting stars';
  const shapes=[shape,badge,title],history=[editorHistoryEntry(shapes,[shape.id],[])];
  return exportLylProject({projectId:'cranky-kinetic-display',projectName:'Cranky kinetic display',description:'Editable working display: fixed side crank, orbiting star badges on keyed removable mounts and a stationary titled backdrop. Edit the separate native star/text sources or replace them through Artwork on this drive. Sources are editing references; export the selected Cranky kit in Separate print parts layout, not every source object. Fit and durability are not physically validated.',createdAt:Date.now(),modifiedAt:Date.now(),shapes,history,historyIndex:0,assets:[],workspace:DEFAULT_WORKPLANE_WORKSPACE,snapGrid:DEFAULT_SNAP_GRID,placementElevation:0});
 }
 if(example==='side-fit'){
  const {sideDriveFitCoupons}=await import('./calibration'),{defaultSideDrive}=await import('./sideDriveModel');
  const shapes=sideDriveFitCoupons(driveState??defaultSideDrive(),r),history=[editorHistoryEntry(shapes,shapes.map(p=>p.id),[])];
  return exportLylProject({projectId:'side-input-fit',projectName:'Cranky input fit coupons',description:'Actual input shaft, one printed bushing, keyed crank, retaining nut, sleeve and grip cap at 0.15 / 0.25 / 0.35 mm radial running clearances. Matching C labels are separate printed markers; keep each set identified. Threads retain their standard allowances; this sweep does not vary thread clearance. Base seats, purchased bearings, motor coupling and gear mesh are not tested. Use Tree supports and 0.30 mm top Z distance; process settings are not embedded. These detached native specimens do not regenerate as a coordinated drive.',createdAt:Date.now(),modifiedAt:Date.now(),shapes,history,historyIndex:0,assets:[],workspace:DEFAULT_WORKPLANE_WORKSPACE,snapGrid:DEFAULT_SNAP_GRID,placementElevation:0});
 }
 if(example.startsWith('side-')){
  const {buildSideDrive}=await import('./sideDrive');const {defaultSideDrive}=await import('./sideDriveModel');
  const state=driveState??{...defaultSideDrive(),motor:example.startsWith('side-motor'),layout:example.endsWith('-print')?'print' as const:'assembled' as const};
  const shape=buildSideDrive(state,r),history=[editorHistoryEntry([shape],[shape.id],[])];
  return exportLylProject({projectId:`planetary-${example}`,projectName:shape.name,description:'Fixed side input: native external ring gear and pinion, removable keyed hand crank or custom motor coupling, two journal supports, keyed stationary sun and printable base. Purchased bearings/motor and motor screws are not supplied. Separate print layout is required before slicing.',createdAt:Date.now(),modifiedAt:Date.now(),shapes:[shape],history,historyIndex:0,assets:[],workspace:DEFAULT_WORKPLANE_WORKSPACE,snapGrid:DEFAULT_SNAP_GRID,placementElevation:0});
 }
 if(example==='full-crank-kit'||example==='crank-kit-assembly'){
  const {buildCrankKit,defaultCrankKit,CRANK_KIT_INSTRUCTIONS}=await import('./crankKit');
  const shapes=buildCrankKit(kitState??defaultCrankKit(),r,example==='full-crank-kit'?'print':'assembled');
  const history=[editorHistoryEntry(shapes,[shapes[0].id],[])];
  return exportLylProject({projectId:`planetary-${example}`,projectName:example==='full-crank-kit'?'Printable full crank kit':'Crank kit assembly study',description:CRANK_KIT_INSTRUCTIONS,createdAt:Date.now(),modifiedAt:Date.now(),shapes,history,historyIndex:0,assets:[],workspace:DEFAULT_WORKPLANE_WORKSPACE,snapGrid:DEFAULT_SNAP_GRID,placementElevation:0});
 }
 let state:PlanetaryState=defaultPlanetary();if(example==='hand-crank')state={...state,crank:{reach:20,gripDiameter:10,gripHeight:18}};if(example==='concentric')state={...state,outerStage:{diameter:120,planets:6,rim:3}};const shapes:WorkplaneShape[]=[],variables:ProjectVariable[]=[];
 if(example==='orbiting-artwork'||example==='kinetic-logo'){
  const source:WorkplaneShape={id:`example-${example}-source`,name:'Source artwork — edit this text',kind:'text',text:example==='orbiting-artwork'?'!':'SPIN',font:'Sans',width:example==='orbiting-artwork'?3:8,depth:example==='orbiting-artwork'?4:2,height:2,size:8,x:90,z:0,elevation:0,rotation:0,color:'#e8b76c'};
  const a=makePlanetaryAttachment(source,'example-artwork');a.target=example==='orbiting-artwork'?'all-planets':'ring';
  if(a.target==='ring'){a.x=state.diameter/2-state.rim/2;a.rotation=90;}
  state={...state,attachments:[a]};shapes.push(source);
 }
 const mechanism=buildPlanetary(state,`example-${example}`,r);mechanism.name=example.replaceAll('-',' ');shapes.unshift(mechanism);
 if(example==='product-family'){
  variables.push({id:'planetary-size',name:'diameter',expression:'70',refs:{}},{id:'planetary-fit',name:'gap',expression:'0.16',refs:{}});
  mechanism.parameterBindings={planetaryDiameter:{expression:'diameter',refs:{diameter:'planetary-size'}},planetaryGap:{expression:'gap',refs:{gap:'planetary-fit'}}};
 }
 const history=[editorHistoryEntry(shapes,[mechanism.id],[],undefined,undefined,variables)];
 return exportLylProject({projectId:`planetary-${example}`,projectName:`Planetary — ${example.replaceAll('-',' ')}`,description:'Editable native planetary example. Artwork sources stay linked. Motion preview never alters manufacturing exports. Product family variables use the existing Variables and Design Variants tools.',createdAt:Date.now(),modifiedAt:Date.now(),shapes,history,historyIndex:0,assets:[],workspace:DEFAULT_WORKPLANE_WORKSPACE,snapGrid:DEFAULT_SNAP_GRID,placementElevation:0});
}
