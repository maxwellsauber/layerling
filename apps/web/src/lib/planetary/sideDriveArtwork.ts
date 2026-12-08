import {createLocalId} from '@/lib/localIds';
import type {WorkplaneShape} from '@/types/layerling';
import {defaultPlanetary} from './model';
import {refreshPlanetaryAttachments} from './attachments';
import type {SideDriveState} from './sideDriveModel';
/** Reuse native linked-source refresh, preserving the stationary-base target. */
export function refreshSideDriveArtwork(state:SideDriveState,sources:readonly WorkplaneShape[]):SideDriveState{
 if(!state.artwork?.length)return state;
 const proxy={...defaultPlanetary(),attachments:state.artwork.map(a=>({...a,target:a.target==='base'||a.target==='backdrop'||a.target==='centerpiece'||a.target.startsWith('upper-')?'sun' as const:a.target as import('./model').PlanetaryAttachment['target']}))};
 const next=refreshPlanetaryAttachments(proxy,sources);if(next===proxy)return state;
 return {...state,generatedFor:undefined,artwork:next.attachments!.map((a,i)=>({...a,target:state.artwork![i].target}))};
}

/** Preserve native component identities across linked refreshes and inspector edits. */
export function retainSideDriveIds(next:WorkplaneShape,old:WorkplaneShape):WorkplaneShape{
 const movable=new Map<string,WorkplaneShape>();const collect=(p:WorkplaneShape)=>{if(p.sideDriveAttachmentKey)movable.set(`${p.sideDriveRole}/${p.sideDriveAttachmentKey}`,p);p.groupedShapes?.forEach(collect);};collect(old);
 const logical=(p:WorkplaneShape)=>p.sideDriveRole??p.id.match(/-(outer-planet-[0-9]+|outer-ring|planet-[0-9]+|sun|ring)(?:-|$)/)?.[1]??p.name;
 const retain=(n:WorkplaneShape,o:WorkplaneShape|undefined):WorkplaneShape=>{const seen=new Map<string,number>();return {...n,id:(n.sideDriveAttachmentKey?movable.get(`${n.sideDriveRole}/${n.sideDriveAttachmentKey}`)?.id:undefined)??o?.id??n.id,groupedShapes:n.groupedShapes?.map(p=>{const key=logical(p),index=seen.get(key)??0;seen.set(key,index+1);return retain(p,o?.groupedShapes?.filter(c=>logical(c)===key)[index]);})};};
 const seen=new Set<string>();const unique=(p:WorkplaneShape):WorkplaneShape=>{const id=seen.has(p.id)?createLocalId('mechanism-part'):p.id;seen.add(id);return {...p,id,...(p.groupedShapes?{groupedShapes:p.groupedShapes.map(unique)}:{})};};return unique(retain(next,old));
}
