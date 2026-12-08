import {boundsForShapesOfVertices} from '@/lib/editorMeshCore';
import {bundle} from '@/lib/terrain/manufacturing';
import {Euler,MathUtils,Vector3} from 'three';
import type {WorkplaneShape} from '@/types/layerling';
/** Keep the mechanical axis/base fixed when asymmetric artwork changes bounding-box center. */
export function placedPlanetary(old:WorkplaneShape,next:WorkplaneShape):WorkplaneShape{
 const a=old.planetaryAxis??[0,0],b=next.planetaryAxis??[0,0];
 const delta=new Vector3((a[0]-b[0])*(old.mirrorX?-1:1),(next.height-old.height)/2*(old.mirrorY?-1:1),(a[1]-b[1])*(old.mirrorZ?-1:1));
 delta.applyEuler(new Euler(MathUtils.degToRad(old.rotationX??0),MathUtils.degToRad(old.rotation),MathUtils.degToRad(old.rotationZ??0)));
 return {...next,x:old.x+delta.x,z:old.z+delta.z,elevation:(old.elevation??0)+delta.y+(old.height-next.height)/2,rotation:old.rotation,rotationX:old.rotationX,rotationZ:old.rotationZ,mirrorX:old.mirrorX,mirrorY:old.mirrorY,mirrorZ:old.mirrorZ,locked:old.locked,hidden:old.hidden,name:old.name,parameterBindings:old.parameterBindings};
}

/** Side drives carry their own axis metadata; reuse the same rotated placement math. */
export function placedSideDrive(old:WorkplaneShape,next:WorkplaneShape):WorkplaneShape{
 const {planetaryAxis,...placed}=placedPlanetary({...old,planetaryAxis:old.sideDriveAxis},{...next,planetaryAxis:next.sideDriveAxis});void planetaryAxis;return placed;
}

/** Bundle world-positioned parts without treating empty space below them as material height. */
export function bundleAtDatums(children:WorkplaneShape[],id:string,name:string):WorkplaneShape{
 const b=boundsForShapesOfVertices(children),x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2,width=b.maxX-b.minX,depth=b.maxZ-b.minZ,height=b.maxY-b.minY;
 const made=bundle(children.map(p=>({...p,elevation:(p.elevation??0)-b.minY})),id,name);
 return {...made,x,z,width,depth,height,size:Math.max(width,depth),elevation:b.minY,groupedBaseWidth:width,groupedBaseDepth:depth,groupedBaseHeight:height,groupedShapes:made.groupedShapes!.map(p=>({...p,x:p.x+made.x-x,z:p.z+made.z-z}))};
}
