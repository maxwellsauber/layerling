import {SURFACE_TEXTURE_PATTERNS,type SurfaceTexturePattern} from '@/lib/surfaceTexture';
/** Native procedural patterns; image/text require the full editor placement tools. */
export const SHADOWBOX_TEXTURE_PATTERNS:readonly SurfaceTexturePattern[]=SURFACE_TEXTURE_PATTERNS.filter(p=>p!=='image'&&p!=='text');
export type ShadowboxTexture={enabled:boolean;pattern:SurfaceTexturePattern;spacing:number;depth:number;width:number;angle:number;direction:'inward'|'outward';seed:number};
export const defaultShadowboxTexture=():ShadowboxTexture=>({enabled:false,pattern:'knurl',spacing:6,depth:.3,width:.6,angle:30,direction:'inward',seed:1});
export function validateShadowboxTexture(value:ShadowboxTexture|undefined,thickness:number){
 if(value===undefined)return;
 if(!value||typeof value.enabled!=='boolean'||!SHADOWBOX_TEXTURE_PATTERNS.includes(value.pattern)||!['inward','outward'].includes(value.direction))throw Error('Invalid shadowbox surface texture settings.');
 for(const [key,min,max]of [['spacing',1,30],['depth',.05,.8],['width',.1,1],['angle',-90,90],['seed',1,9999]] as const)if(!Number.isFinite(value[key])||value[key]<min||value[key]>max)throw Error(`Texture ${key} must be ${min}–${max}.`);
 if(value.enabled&&value.direction==='inward'&&value.depth>thickness*.25+1e-8)throw Error('Texture depth must leave at least 75% of the wall or rear panel thickness. Reduce texture depth, choose raised relief, or increase the thickness.');
}
