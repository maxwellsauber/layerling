import {refreshCarrierArtwork,retainCarrierIds} from './carrierDisplayModel';
import type {AxialCartridgeState} from './axialCartridgeModel';
import {refreshSideDriveArtwork,retainSideDriveIds} from './sideDriveArtwork';
import type {SideDriveState} from './sideDriveModel';
import {placedPlanetary,placedSideDrive} from "./placement";
import type {WorkplaneShape} from '@/types/layerling';
import {refreshPlanetaryAttachments} from './attachments';
import type {PlanetaryState} from './model';
function allShapes(shapes:readonly WorkplaneShape[]):WorkplaneShape[]{return shapes.flatMap(p=>[p,...allShapes(p.groupedShapes??[])]);}
export function needsPlanetaryReferenceRefresh(shapes:readonly WorkplaneShape[]){
 const sources=allShapes(shapes);
 return sources.some(p=>p.axialCartridge?refreshCarrierArtwork(p.axialCartridge,sources)!==p.axialCartridge:p.sideDrive?refreshSideDriveArtwork(p.sideDrive,sources)!==p.sideDrive:p.planetary&&refreshPlanetaryAttachments(p.planetary,sources)!==p.planetary);
}
export async function refreshPlanetaryReferences(shapes:WorkplaneShape[],build:(s:PlanetaryState,id:string)=>Promise<WorkplaneShape>,buildDrive?:(s:SideDriveState,id:string)=>Promise<WorkplaneShape>,buildCarrier?:(s:AxialCartridgeState,id:string)=>Promise<WorkplaneShape>){
 const sources=allShapes(shapes);
 const visit=async(p:WorkplaneShape):Promise<WorkplaneShape>=>{
  if(p.axialCartridge){
   const state=refreshCarrierArtwork(p.axialCartridge,sources);if(state===p.axialCartridge)return p;
   if(state.artwork?.some(a=>a.unresolved)||!buildCarrier)return {...p,axialCartridge:state};
   const result=await buildCarrier(state,p.id);return {...p,...placedPlanetary(p,retainCarrierIds(result,p))};
  }
  if(p.sideDrive){
   const state=refreshSideDriveArtwork(p.sideDrive,sources);if(state===p.sideDrive)return p;
   if(state.artwork?.some(a=>a.unresolved)||!buildDrive)return {...p,sideDrive:state};
   const result=await buildDrive(state,p.id);return {...p,...placedSideDrive(p,retainSideDriveIds(result,p))};
  }
  if(p.planetary){
   const state=refreshPlanetaryAttachments(p.planetary,sources);if(state===p.planetary)return p;
   if(state.attachments?.some(a=>a.unresolved))return {...p,planetary:state};
   const result=await build(state,p.id);return {...p,...placedPlanetary(p,result)};
  }
  if(!p.groupedShapes)return p;
  const children=await Promise.all(p.groupedShapes.map(visit));return children.every((child,i)=>child===p.groupedShapes![i])?p:{...p,groupedShapes:children};
 };
 return Promise.all(shapes.map(visit));
}
