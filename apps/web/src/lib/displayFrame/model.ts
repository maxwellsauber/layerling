import { canonicalizeShape } from '@/lib/workplaneShapes';
import { immutableResourceFingerprint } from '@/lib/editorHistory';
import type { WorkplaneShape } from '@/types/layerling';
import { DEFAULT_TERRAIN_FRAME, validateFrameSettings, type TerrainFrameSettings } from '@/lib/terrain/model';
export type FrameMountingSettings={mode:'none'|'bosses'|'tabs'|'pocket';fastener:'printed'|'purchased';threadPitch:number;threadClearance:number;bossDiameter:number;bossHeight:number;artworkOffset?:number;pocketDepth?:number;pocketClearance?:number;pilotDiameter:number;screwDiameter:number;inset:number;tabOverlap:number;tabWidth:number;tabThickness:number;clearance:number};
export const DEFAULT_FRAME_MOUNTING:FrameMountingSettings={mode:'none',fastener:'printed',threadPitch:1.5,threadClearance:.2,bossDiameter:12,bossHeight:8,pilotDiameter:2.6,screwDiameter:6,inset:12,tabOverlap:3,tabWidth:12,tabThickness:2.4,clearance:.2};
export function frameMounting(s:DisplayFrameState):FrameMountingSettings{return {...DEFAULT_FRAME_MOUNTING,...s.mounting,...(s.mounting&&!s.mounting.fastener?{fastener:'purchased' as const}:{})};}
export type DisplayFrameState={version:1;exploded?:boolean;showLooseScrews?:boolean;mounting?:FrameMountingSettings;width:number;depth:number;margin:number;boardThickness:number;backingEdgeClearance?:number;backingCornerRadius?:number;artworkX?:number;artworkY?:number;acrylic:boolean;frame:TerrainFrameSettings;stand:boolean;standOpen?:boolean;standAngle:number;content:WorkplaneShape[];contentHeight:number;contentWidth?:number;contentDepth?:number;generatedFor?:string};
export function defaultDisplayFrame():DisplayFrameState{return {version:1,exploded:false,showLooseScrews:true,mounting:{...DEFAULT_FRAME_MOUNTING},width:120,depth:180,margin:8,boardThickness:3,backingEdgeClearance:.2,backingCornerRadius:2,acrylic:true,frame:{...DEFAULT_TERRAIN_FRAME,enabled:true,maxRailLength:300,hangerEdges:['north']},stand:false,standOpen:false,standAngle:30,content:[],contentHeight:0};}
/** Position in the face of the frame: +X right, +Y toward the top. */
export function artworkPositionLimits(s:DisplayFrameState){
 const m=frameMounting(s),reserve=m.mode==='tabs'?m.tabWidth+2+m.clearance:m.mode==='pocket'?(m.pocketClearance??.25)+.8:0;
 const width=s.contentWidth??Math.max(0,...s.content.map(c=>c.width)),depth=s.contentDepth??Math.max(0,...s.content.map(c=>c.depth));
 return {x:Math.max(0,(s.width-width)/2-reserve),y:Math.max(0,(s.depth-depth)/2-reserve)};
}
/** Total free movement across either panel dimension, not per edge.
 * Legacy frames retain their previous doubled assembly-clearance sizing. */
export function backingEdgeClearance(s:DisplayFrameState){return s.backingEdgeClearance??4*s.frame.clearance;}
export function backingDimensions(s:DisplayFrameState){const extra=4*s.frame.clearance-backingEdgeClearance(s);return {width:s.width+2*s.frame.rimWidth+extra,depth:s.depth+2*s.frame.rimWidth+extra};}
/** Shared print/cut footprint. Radius rounds in the board plane, keeping its bounds. */
export function backingOutline(width:number,depth:number,radius:number):[number,number][]{
 if(radius===0)return [[-width/2,-depth/2],[width/2,-depth/2],[width/2,depth/2],[-width/2,depth/2]];
 const points:[number,number][]=[];
 for(let corner=0;corner<4;corner++){
  const cx=(corner===0||corner===3?1:-1)*(width/2-radius),cy=(corner<2?1:-1)*(depth/2-radius);
  for(let i=0;i<=16;i++){const a=(corner*90+i*90/16)*Math.PI/180;points.push([cx+radius*Math.cos(a),cy+radius*Math.sin(a)]);}
 }
 return points;
}
function stableResource(value:unknown):unknown{
 if(!value||typeof value!=='object')return value;
 if(Array.isArray(value))return !value.length||typeof value[0]==='number'?value:value.map(stableResource);
 return Object.fromEntries(Object.keys(value).sort().map(key=>[key,stableResource((value as Record<string,unknown>)[key])]));
}
const sourceFingerprints=new WeakMap<WorkplaneShape,string>();
function sourceFingerprint(source:WorkplaneShape){
 let key=sourceFingerprints.get(source);
 if(!key){key=immutableResourceFingerprint(stableResource(canonicalizeShape(source)) as object);sourceFingerprints.set(source,key);}
 return key;
}
export function displayFrameKey(s:DisplayFrameState){
 const {generatedFor,exploded,showLooseScrews,content,...settings}=s;void generatedFor;void exploded;void showLooseScrews;
 // Reuse the history engine's cached, streaming fingerprints. Mesh arrays
 // never become a second enormous JSON string in each generated marker.
 return `display-frame:${immutableResourceFingerprint(stableResource({geometryRevision:'straight-retaining-land-2',settings,sources:content.map(sourceFingerprint)}) as object)}`;
}
/** Preserve whether a legacy generated marker was current without retaining
 * its complete source mesh JSON. Applied at save time, including undo states. */
export function compactDisplayFrameState(s:DisplayFrameState):DisplayFrameState{
 if(!s.generatedFor||s.generatedFor.startsWith('display-frame:'))return s;
 try{const legacy=JSON.parse(s.generatedFor);if(Array.isArray(legacy)&&legacy[0]==='display-frame-solid-hinge-neck-5'&&Array.isArray(legacy[1]?.content))return {...s,generatedFor:displayFrameKey(legacy[1])};}catch{ /* An unknown marker stays stale. */ }
 return {...s,generatedFor:undefined};
}
export function validateDisplayFrame(s:DisplayFrameState){
 if(!s||s.version!==1||!Array.isArray(s.content)||s.content.length>128||!s.frame)throw Error('Invalid display frame data.');
 validateFrameSettings(s.frame);
 if(![s.width,s.depth,s.margin,s.boardThickness,s.contentHeight,s.standAngle].every(Number.isFinite)||s.width<30||s.depth<40||s.width>1500||s.depth>1500||s.margin<0||s.margin>100||s.boardThickness<1||s.boardThickness>10||s.contentHeight<0||s.contentHeight>500||s.standAngle<25||s.standAngle>40)throw Error('Invalid display frame dimensions. Use an easel opening angle from 25 to 40 degrees.');
 if(!Number.isFinite(backingEdgeClearance(s))||backingEdgeClearance(s)<0||backingEdgeClearance(s)>2)throw Error('Backing edge clearance (total) must be 0–2 mm.');
 const dimensions=backingDimensions(s),radius=s.backingCornerRadius??2;
 if(!Number.isFinite(radius)||radius<0||radius>Math.min(dimensions.width,dimensions.depth)/2)throw Error('Backing corner radius must be between 0 and half the shorter backing dimension.');
 const m=frameMounting(s);
 if(!['none','bosses','tabs','pocket'].includes(m.mode)||!Object.entries(m).filter(([k])=>!['mode','fastener'].includes(k)).every(([,v])=>typeof v==='number'&&Number.isFinite(v))||m.bossDiameter<8||m.bossDiameter>24||(m.artworkOffset!==undefined&&(m.artworkOffset<0||m.artworkOffset>12))||m.bossHeight<3||m.bossHeight>12||m.pilotDiameter<1.5||m.pilotDiameter>=m.screwDiameter||m.screwDiameter<2||m.screwDiameter>12||m.bossDiameter<m.screwDiameter+4||m.inset<m.bossDiameter/2||m.inset>50||m.tabOverlap<1||m.tabOverlap>8||m.tabWidth<6||m.tabWidth>24||m.tabWidth<m.screwDiameter+3||m.tabThickness<1.6||m.tabThickness>4||m.clearance<.1||m.clearance>.6)throw Error('Invalid artwork mounting dimensions.');
 if(!['printed','purchased'].includes(m.fastener)||m.threadPitch<.6||m.threadPitch>(m.fastener==='printed'?Math.min(3,m.screwDiameter*.4):3)||m.threadClearance<.1||m.threadClearance>.4||(m.fastener==='printed'&&m.mode!=='none'&&(m.screwDiameter<4||m.bossDiameter<m.screwDiameter+2*m.threadClearance+4||(m.mode==='tabs'&&m.tabWidth<m.screwDiameter+2*m.threadClearance+4))))throw Error('Printed fasteners need diameter 4–12 mm, coarse pitch 0.6–3 mm, and at least 2 mm socket walls.');
 if(m.mode==='pocket'&&(!Number.isFinite(m.pocketDepth??.6)||!Number.isFinite(m.pocketClearance??.25)||(m.pocketDepth??.6)<.1||(m.pocketDepth??.6)>s.boardThickness-.8||(m.pocketClearance??.25)<0||(m.pocketClearance??.25)>2))throw Error('Glue pocket needs at least 0.8 mm of backing below it, depth at least 0.1 mm and clearance 0–2 mm.');
 if(m.mode!=='none'&&!s.content.length)throw Error('Select an object before adding a frame to generate artwork mounts.');
 const position=artworkPositionLimits(s);if(![s.artworkX??0,s.artworkY??0].every(Number.isFinite)||Math.abs(s.artworkX??0)>position.x+.001||Math.abs(s.artworkY??0)>position.y+.001)throw Error('Artwork position exceeds the available opening or mounting margin. Move it inward or increase the opening.');
 if(s.width<(s.contentWidth??0)||s.depth<(s.contentDepth??0))throw Error('The frame opening is smaller than its contents.');
 if(s.stand&&(s.depth<100||s.width<70))throw Error('The folding easel requires a frame opening at least 70 mm wide and 100 mm tall.');
}
/** Preserve native content geometry and turns; only translate onto the board. */
export function displayFrameForSelection(content:WorkplaneShape[],bounds:{min:{x:number;y:number;z:number};max:{x:number;y:number;z:number}}):DisplayFrameState{
 const s=defaultDisplayFrame(),x=(bounds.min.x+bounds.max.x)/2,z=(bounds.min.z+bounds.max.z)/2;
 return {...s,width:Math.max(30,bounds.max.x-bounds.min.x+2*s.margin),depth:Math.max(40,bounds.max.z-bounds.min.z+2*s.margin),contentHeight:bounds.max.y-bounds.min.y,contentWidth:bounds.max.x-bounds.min.x,contentDepth:bounds.max.z-bounds.min.z,content:content.map(c=>({...structuredClone(c),x:c.x-x,z:c.z-z,elevation:(c.elevation??0)-bounds.min.y}))};
}
