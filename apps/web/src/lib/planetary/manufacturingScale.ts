import type {WorkplaneShape} from '@/types/layerling';
import {boundsForShapesOfVertices} from '@/lib/editorMeshCore';
type Dimensions={width:number;depth:number;height:number;size:number};
const dimensions=new WeakMap<WorkplaneShape[],Dimensions>();
/** Source geometry, excluding transient viewport guides and parent placement. */
export function planetaryNativeDimensions(shape:WorkplaneShape):Dimensions|undefined{
 const parts=shape.groupedShapes;if(!parts?.length)return undefined;
 let result=dimensions.get(parts);if(!result){const b=boundsForShapesOfVertices(parts),width=b.maxX-b.minX,depth=b.maxZ-b.minZ,height=b.maxY-b.minY;if(![width,depth,height].every(v=>Number.isFinite(v)&&v>0))return undefined;result={width,depth,height,size:Math.max(width,depth)};dimensions.set(parts,result);}
 return result;
}
export function planetaryHasNativeScale(shape:WorkplaneShape){
 const d=planetaryNativeDimensions(shape);return Boolean(d&&Math.abs((shape.width??shape.size)-d.width)<.001&&Math.abs((shape.depth??shape.size)-d.depth)<.001&&Math.abs(shape.height-d.height)<.001);
}
