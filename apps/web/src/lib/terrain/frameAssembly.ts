import { validateCube, cubeJointInset, type CubeCornerSettings } from './frameCube';
import { MIN_CORNER_EXTENSION, MIN_BLOCK_RAIL_LENGTH } from './frameInterfaces';
import type { TerrainFrameSettings } from './model';

export type CornerAssembly = 'mitered' | 'blocks';
export type CornerStyle = 'square' | 'rounded' | 'chamfered' | 'raised' | 'cube';
export type CornerBlockSettings = {
 cube?:CubeCornerSettings;
 style:CornerStyle; extension:number; radius:number; chamfer:number;
 raisedOffset:number; seamGap:number; seamChamfer:number;
};
export const DEFAULT_CORNER_BLOCK:CornerBlockSettings={style:'square',extension:MIN_CORNER_EXTENSION,radius:8,chamfer:8,raisedOffset:1.2,seamGap:.3,seamChamfer:.4};
export const DEFAULT_MITER_RELIEF={enabled:false,depth:.25,contactBand:1.2};
export function miterRelief(f:TerrainFrameSettings){return {...DEFAULT_MITER_RELIEF,...f.miterRelief};}
export const CORNER_ASSEMBLIES=[{value:'mitered',label:'Mitered'},{value:'blocks',label:'Dedicated Corner Blocks'}] as const;
export const CORNER_STYLES=[{value:'square',label:'Flush Square'},{value:'rounded',label:'Rounded'},{value:'chamfered',label:'Chamfered'},{value:'raised',label:'Raised'},{value:'cube',label:'Cube'}] as const;
export function cornerBlock(f:TerrainFrameSettings):CornerBlockSettings{return {...DEFAULT_CORNER_BLOCK,...f.cornerBlock};}
/** End-loaded straight pockets reach 27.5 mm into each component. Keep two
 * perpendicular tunnels separate, with solid material between their ends. */
export function frameAssembly(f:TerrainFrameSettings){
 const type=f.cornerAssembly??'mitered',block=cornerBlock(f);
 return {type,block,cornerLength:type==='blocks'?f.profileWidth+(block.style==='cube'?-cubeJointInset(f):block.extension):0,
  railMinimum:type==='blocks'?MIN_BLOCK_RAIL_LENGTH:80,clipKind:type==='blocks'?'straight':'corner'} as const;
}
export function validateFrameAssembly(f:TerrainFrameSettings){
 if(!CORNER_ASSEMBLIES.some(a=>a.value===(f.cornerAssembly??'mitered')))throw Error('Unknown corner assembly type.');
 if((f.cornerAssembly??'mitered')!=='blocks'){
  const r=miterRelief(f);
  if(typeof r.enabled!=='boolean'||!Number.isFinite(r.depth)||r.depth<.1||r.depth>.5||!Number.isFinite(r.contactBand)||r.contactBand<1||r.contactBand>3)throw Error('Miter relief needs 0.1–0.5 mm depth per face and a 1–3 mm contact band.');
  return;
 }
 const b=cornerBlock(f),limit=f.profileWidth-(f.rimWidth+f.clearance)-3;
 if(!CORNER_STYLES.some(s=>s.value===b.style)||![b.extension,b.radius,b.chamfer,b.raisedOffset,b.seamGap,b.seamChamfer].every(Number.isFinite))throw Error('Invalid corner block settings.');
 if(b.extension<MIN_CORNER_EXTENSION||b.extension>100)throw Error('Corner extension must be 28–100 mm to leave room for the unchanged straight connector pockets.');
 if(b.seamGap<0||b.seamGap>.6||b.seamChamfer<0||b.seamChamfer>1)throw Error('Use a seam gap of 0–0.6 mm and seam chamfer of 0–1 mm. Connector fit is adjusted separately.');
 if(b.style==='rounded'&&(b.radius<1||b.radius>limit)||b.style==='chamfered'&&(b.chamfer<1||b.chamfer>limit))throw Error(`Corner radius/chamfer must be 1–${limit.toFixed(1)} mm to preserve the grooves and connector walls.`);
 if(b.style==='raised'&&(b.raisedOffset<.4||b.raisedOffset>4))throw Error('Raised corner offset must be 0.4–4 mm.');
 if(b.style==='cube'){validateCube(f);return;}
 if(f.profileWidth+b.extension+3>f.maxRailLength)throw Error('Corner block exceeds the maximum printable rail length. Increase the length limit or reduce its extension.');
}
