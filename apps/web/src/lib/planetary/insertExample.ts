import {axialCartridgeKey} from './axialCartridgeModel';
import {sideDriveKey} from './sideDriveModel';
import {boundsForShapes} from '@/lib/editorMeshCore';
import {placeCustomShape} from '@/lib/customShapePackage';
import {createLocalId} from '@/lib/localIds';
import {rewriteParameterNames,resolveProjectVariables,compileVariableDraft,type ProjectVariable} from '@/lib/projectVariables';
import type {WorkplaneShape} from '@/types/layerling';
import {planetaryKey} from './model';
import {planetarySourceKey} from './attachments';

/** Prepare insertion without mutating the current scene; editor commits once. */
export function preparePlanetaryExample(shapes:WorkplaneShape[],incomingVariables:ProjectVariable[],existing:WorkplaneShape[],variables:ProjectVariable[]){
 const box=boundsForShapes(shapes),old=existing.length?boundsForShapes(existing):undefined;
 const target={x:old?old.maxX+20+(box.maxX-box.minX)/2:0,y:0,z:old?(old.minZ+old.maxZ)/2:0};
 const placed=placeCustomShape({shapes},target,[]).shapes;
 const ids=new Map(shapes.map((s,i)=>[s.id,placed[i].id]));
 const variableIds=new Map(incomingVariables.map(v=>[v.id,createLocalId('planetary-variable')]));
 const names=new Set(variables.map(v=>v.name));
 const incoming=incomingVariables.map(v=>{
  let name=v.name;for(let n=2;names.has(name);n++)name=`${v.name}_${n}`;names.add(name);
  return {...v,id:variableIds.get(v.id)!,name,refs:Object.fromEntries(Object.entries(v.refs).map(([name,id])=>[name,variableIds.get(id)??id]))};
 });
 const remap=(s:WorkplaneShape):WorkplaneShape=>{
  const next={...s,...(s.parameterBindings?{parameterBindings:Object.fromEntries(Object.entries(s.parameterBindings).map(([key,b])=>[key,{...b,refs:Object.fromEntries(Object.entries(b.refs).map(([name,id])=>[name,variableIds.get(id)??id]))}]))}:{}),...(s.groupedShapes?{groupedShapes:s.groupedShapes.map(remap)}:{})};
  if(next.axialCartridge){const state={...next.axialCartridge,artwork:next.axialCartridge.artwork?.map(a=>{const sourceId=a.sourceId?ids.get(a.sourceId):undefined,source=placed.find(s=>s.id===sourceId);return {...a,...(source?{sourceId,sourceKey:planetarySourceKey(source)}:{})};})};next.axialCartridge={...state,generatedFor:axialCartridgeKey(state)};}
  if(next.sideDrive){
   const state={...next.sideDrive,artwork:next.sideDrive.artwork?.map(a=>{
    const sourceId=a.sourceId?ids.get(a.sourceId):undefined,source=placed.find(s=>s.id===sourceId);
    return {...a,...(source?{sourceId,sourceKey:planetarySourceKey(source)}:{})};
   })};next.sideDrive={...state,generatedFor:sideDriveKey(state)};
  }
  if(next.planetary){
   const state={...next.planetary,attachments:next.planetary.attachments?.map(a=>{
    const sourceId=a.sourceId?ids.get(a.sourceId):undefined,source=placed.find(s=>s.id===sourceId);
    return {...a,...(source?{sourceId,sourceKey:planetarySourceKey(source)}:{})};
   })};
   next.planetary={...state,generatedFor:planetaryKey(state)};
  }
  return next;
 };
 const allVariables=[...variables,...compileVariableDraft(incoming,incoming)];resolveProjectVariables(allVariables);
 return {shapes:rewriteParameterNames(placed.map(remap),allVariables),variables:allVariables};
}
