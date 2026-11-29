import type {WorkplaneShape} from '@/types/layerling';
import type { TerrainFrameSettings } from './model';
import { STRAIGHT_FRAME_INTERFACE as iface } from './frameInterfaces';
export type CubeCornerSettings={size?:number;slim?:boolean;independent?:boolean;width?:number;height?:number;depth?:number;frontOffset?:number;edge?:'sharp'|'chamfered'|'rounded';edgeSize?:number;recessDepth?:number;insideOverlap?:number};
// The mouths remain at the inside corner of the rails. Opposite pockets
// need a solid web where they pass one another, not shorter spring forks.
export const COPLANAR_CUBE_RAIL_WIDTH=Math.ceil(iface.halfLength+iface.centerFromOuter+iface.catchWidth/2+2);
export function cubeRecess(f:TerrainFrameSettings){return f.cornerBlock?.cube?.recessDepth??0;}
export function cubeJointInset(f:TerrainFrameSettings){const recess=cubeRecess(f);return recess+(recess>0?(f.cornerBlock?.seamGap??.3):0);}
export function cubeStaggered(f:TerrainFrameSettings){return f.profileWidth-cubeJointInset(f)<COPLANAR_CUBE_RAIL_WIDTH;}
/** Preserve the proven clips; slim layouts retain a 1.2 mm solid web. */
export function cubePocketStagger(f:TerrainFrameSettings){return f.cornerBlock?.cube?.slim?7.2:8;}
export function cubeRailMinimumHeight(f:TerrainFrameSettings){return cubeStaggered(f)?16.8+cubePocketStagger(f):18.1;}
export function cubeMinimumFootprint(f:TerrainFrameSettings){return Math.ceil(Math.max(f.profileWidth+2,iface.halfLength+cubeJointInset(f)+2-(f.cornerBlock?.seamGap??.3)/2)+(f.cornerBlock?.cube?.insideOverlap??0));}
/** Freeze the current decorative body size when the rail width is edited.
 * Narrowing rails must not silently shrink a cube the user already chose. */
export function preserveCubeSize(f:TerrainFrameSettings,shape?:WorkplaneShape):TerrainFrameSettings{
 if(f.cornerAssembly!=='blocks'||f.cornerBlock?.style!=='cube'||f.cornerBlock.cube?.size!==undefined)return f;
 const find=(p:WorkplaneShape|undefined):number|undefined=>{if(!p)return;if(p.name.includes(' corner block (cube)'))return p.height;for(const child of p.groupedShapes??[]){const result=find(child);if(result)return result;}};
 return {...f,cornerBlock:{...f.cornerBlock,cube:{...f.cornerBlock.cube,size:find(shape)??cubeDimensions(f).size}}};
}
export function cubeDimensions(f:TerrainFrameSettings,railFront=18.1){
 const c=f.cornerBlock?.cube??{},recessDepth=cubeRecess(f),minimumFootprint=cubeMinimumFootprint(f),size=c.size??Math.ceil(Math.max(f.profileWidth+8,railFront+5,minimumFootprint+2));
 const frontOffset=c.frontOffset??(c.slim?Math.max(1.6,f.clearance+1.2):Math.max(0,((c.independent?(c.height??size):size)-(railFront-3))/2)),top=railFront+frontOffset,minimumHeight=top-(recessDepth||c.insideOverlap?3-f.clearance-1.2:2);
 const width=c.independent?(c.width??size):size,depth=c.independent?(c.depth??size):size,height=c.independent?(c.height??size):c.slim?Math.max(18.1,Math.ceil(minimumHeight*5)/5+.2):size,bottom=top-height;
 return {size,width,depth,height,frontOffset,top,bottom,recessDepth,insideOverlap:c.insideOverlap??0,minimumFootprint,minimumHeight,staggered:cubeStaggered(f),independent:c.independent??false,edge:c.edge??'sharp',edgeSize:c.edgeSize??1,minimumSize:Math.ceil(Math.max(minimumFootprint,minimumHeight))};
}
export function validateCube(f:TerrainFrameSettings,railFront?:number){
 const raw=f.cornerBlock?.cube;
 if(raw?.slim!==undefined&&typeof raw.slim!=='boolean')throw Error('Invalid slim cube setting.');
 if(raw!==undefined&&(!raw||typeof raw!=='object'||Array.isArray(raw)||(raw.independent!==undefined&&typeof raw.independent!=='boolean')))throw Error('Invalid Cube corner settings.');
 const c=cubeDimensions(f,railFront);
 if(f.profileWidth<26)throw Error('Cube rails need at least 26 mm face width for the unchanged straight connector.');
 if(!Number.isFinite(c.recessDepth)||c.recessDepth<0||c.recessDepth>6||f.profileWidth-cubeJointInset(f)<iface.centerFromOuter+iface.catchWidth/2+2)throw Error('Rail recess depth must be 0–6 mm and leave 2 mm of material beyond the receiving pocket.');
 if(![c.size,c.width,c.height,c.depth,c.frontOffset,c.edgeSize].every(Number.isFinite)||c.width<c.minimumFootprint||c.depth<c.minimumFootprint||c.height<18.1||Math.max(c.size,c.width,c.height,c.depth)>500||c.frontOffset<0||c.frontOffset>200)throw Error(`Cube dimensions are too small or invalid. Width and depth must be at least ${c.minimumFootprint} mm; height must enclose the rail and connectors.`);
 if(!['sharp','chamfered','rounded'].includes(c.edge)||c.edgeSize<.2||c.edgeSize>Math.min(f.rimWidth+f.clearance-1.5,3))throw Error('Cube edge treatment must leave at least 1.5 mm of panel retention material (maximum 3 mm).');
 if(railFront!==undefined&&(c.bottom>(c.recessDepth||c.insideOverlap?3-f.clearance-1.2:2)||c.top<Math.max(17.1+(c.edge==='sharp'?0:c.edgeSize),railFront+(c.recessDepth||c.insideOverlap?f.clearance+1.2:0))))throw Error('Cube front offset/height leaves insufficient material around the alignment keys or rear of the pockets. Increase block height or adjust the front offset.');
 if(!Number.isFinite(c.insideOverlap)||c.insideOverlap<0||c.insideOverlap>6)throw Error('Inside corner overlap must be between 0 and 6 mm.');
 if(c.insideOverlap>0&&railFront!==undefined&&c.top<railFront+f.clearance+1.2)throw Error('Inside corner overlap needs at least 1.2 mm of material above the rail clearance. Increase front offset.');
 const gap=f.cornerBlock?.seamGap??.3;
 if(Math.max(c.width,c.depth)+3+gap/2>f.maxRailLength)throw Error('Cube corner exceeds the maximum printable rail length. Increase the length limit or reduce block dimensions.');
 return c;
}
