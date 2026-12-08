import type {ManifoldToplevel} from 'manifold-3d';
import type {WorkplaneShape} from '@/types/layerling';
import {sasquatchIllustration} from './sasquatchSources';
import {makePlanetaryAttachment} from './attachments';
import {defaultCarrierGearbox} from './axialCartridgeModel';
import {buildAxialCartridgeShape} from './axialCartridge';
import {exportLylProject} from '@/lib/lylProject';
import {editorHistoryEntry} from '@/lib/editorHistory';
import {DEFAULT_WORKPLANE_WORKSPACE,DEFAULT_SNAP_GRID} from '@/lib/workplaneSettings';
export function buildCarrierScene(r:ManifoldToplevel):WorkplaneShape[]{
 const sasquatch={...sasquatchIllustration('sasquatch',20,2,'carrier-scene-sasquatch'),x:250,color:'#805638',name:'Editable running Sasquatch source'};
 const mountains={...sasquatchIllustration('mountains',80,2,'carrier-scene-mountains'),x:300,color:'#93a5b1',name:'Editable mountain backdrop source'};
 const pine={...sasquatchIllustration('pine',20,2,'carrier-scene-pine'),x:370,color:'#336c4c',name:'Editable pine source'};
 const artwork=[{...makePlanetaryAttachment(sasquatch,'carrier-running-sasquatch'),target:'output' as const,removable:true,x:-48},{...makePlanetaryAttachment(sasquatch,'carrier-cam-sasquatch'),target:'slider' as const,removable:true,scale:.7},{...makePlanetaryAttachment(mountains,'carrier-mountains'),target:'housing' as const,removable:true},{...makePlanetaryAttachment(pine,'carrier-pine-left'),target:'housing' as const,removable:true,x:-65},{...makePlanetaryAttachment(pine,'carrier-pine-right'),target:'housing' as const,removable:true,x:65}];
 const shape=buildAxialCartridgeShape({...defaultCarrierGearbox(),inputDrive:'crank',crankRadius:30,mountingEars:true,displayDeck:true,outputMotion:'cam',artwork},r,'applied-carrier-mechanics');shape.name='Applied Sasquatch Mechanics · carrier and cam';
 return [shape,sasquatch,mountains,pine];
}
export async function carrierSceneProject(r:ManifoldToplevel){const shapes=buildCarrierScene(r);return exportLylProject({projectId:'carrier-sasquatch-display',projectName:shapes[0].name,description:'Hand-cranked carrier-output scene with a captured eccentric-cam follower, removable Sasquatch badge, mountains and pines. Source artwork remains editable and linked. Build tab explains assembly; export the selected mechanism, not its editing sources. Prototype, not physically verified.',createdAt:Date.now(),modifiedAt:Date.now(),shapes,history:[editorHistoryEntry(shapes,[shapes[0].id],[])],historyIndex:0,assets:[],snapGrid:DEFAULT_SNAP_GRID,placementElevation:0,workspace:DEFAULT_WORKPLANE_WORKSPACE});}
