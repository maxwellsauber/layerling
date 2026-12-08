import type {ManifoldToplevel} from 'manifold-3d';
import {CAM_PROFILES,camCartridge} from './camCartridge';
import {kitPrimitive} from './crankMount';
import type {WorkplaneShape} from '@/types/layerling';
import {boundsForShapesOfVertices} from '@/lib/editorMeshCore';
/** Face family only: all six share the existing raised follower and deck. */
export function buildCamLibrary(r:ManifoldToplevel):WorkplaneShape[]{
 return CAM_PROFILES.filter(p=>p.id!=='eccentric').map((p,i)=>{
  const {puck}=camCartridge(kitPrimitive('cylinder',110,110,5,0,0,-5),0,{profile:p.id,eccentric:4,phase:0},r,`cam-library-${p.id}`);
  const b=boundsForShapesOfVertices([puck]);return {...puck,x:(i%3)*92,z:Math.floor(i/3)*92,elevation:(puck.elevation??0)-b.minY};
 });
}
