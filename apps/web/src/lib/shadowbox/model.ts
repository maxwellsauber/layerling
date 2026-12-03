import {validateShadowboxTexture,type ShadowboxTexture} from './textureSettings';
import {normalizeLoftSvgProfile} from '@/lib/loftSvgGeometry';
import type {PattiesSettings,WorkplaneShape,LoftSvgProfile} from '@/types/layerling';
export const SHADOWBOX_PRESETS=['heart','star','rounded-rectangle','crescent','ghost','guitar','flower','shield','blob'] as const;
export const BEZEL_STYLES=['flat','chamfered','rounded','stepped','raised-rim','recessed-window'] as const;
export type ShadowboxFit={depth:number;wall:number;gap:number;bumps:boolean;bumpHeight:number;maxBumps:number;positions?:number[]};
export type ShadowboxMount={id:string;x:number;y:number;offset:number;diameter:number;screwDiameter:number;pitch:number};
export type ShadowboxMountSettings=Omit<ShadowboxMount,'id'|'x'|'y'>;
export function shadowboxMountSettings(s:ShadowboxState):ShadowboxMountSettings{const m=s.mountSettings??s.mounts?.[0];return m?{offset:m.offset,diameter:m.diameter,screwDiameter:m.screwDiameter,pitch:m.pitch}:{offset:0,diameter:12,screwDiameter:6,pitch:1.5};}
export type ShadowboxInsert={mode:'solid'|'acrylic'|'pattern';acrylicBehind:boolean;thickness:number;border:number;pattern:'honeycomb'|'circles'|'diamonds'|'triangles';spacing:number;web:number};
export type ShadowboxMountObject={source:WorkplaneShape;x:number;y:number;rotation:number;mode:'screws'|'recess'|'both';pocketDepth:number;pocketClearance:number;engagement:number};
export type ShadowboxLayerOptions={mode:'acrylic'|'patties';thickness:number;patties?:Partial<PattiesSettings>};
export function shadowboxLayerThickness(s:ShadowboxState,index:number){const layer=s.layerOptions?.[index];return layer?.mode==='patties'?layer.thickness:s.acrylicThickness;}
export type ShadowboxState={version:1;frontSeating?:'raised'|'flush'|'on-top';topLip?:number;notchPosition?:number;hangerPlacement?:'auto'|'manual';hangerX?:number;hangerY?:number;stand?:boolean;standAngle?:number;standOpen?:boolean;standX?:number;standY?:number;mounts?:ShadowboxMount[];mountSettings?:ShadowboxMountSettings;mountObject?:ShadowboxMountObject;rearInsert?:ShadowboxInsert;autoUpdate?:boolean;preset:typeof SHADOWBOX_PRESETS[number];profile?:LoftSvgProfile;outlineMargin?:number;wallTexture?:ShadowboxTexture;rearTexture?:ShadowboxTexture;width:number;height:number;aspectLocked:boolean;rotation:number;mirrorX:boolean;mirrorY:boolean;depth:number;wall:number;seatWidth:number;bezelThickness:number;bezelWidth:number;style:typeof BEZEL_STYLES[number];edgeSize:number;acrylicThickness:number;cutClearance:number;axialClearance:number;kerf:number;backThickness:number;backType:'plug'|'cap';handle:'none'|'tab'|'notch';front:ShadowboxFit;rear:ShadowboxFit;linkedFits:boolean;doubleSided:boolean;layers:number[];layerOptions?:(ShadowboxLayerOptions|null)[];ledChannel:boolean;cableDiameter:number;hanger:boolean;hangerAngle:number;bodyColor:string;bezelColor:string;backColor:string;acrylicColor:string;view:'assembly'|'exploded'|'print';explode:number;showBody:boolean;showFront:boolean;showRear:boolean;showAcrylic:boolean;generatedFor?:string};
export const defaultShadowboxFit=():ShadowboxFit=>({depth:4,wall:1.6,gap:.2,bumps:true,bumpHeight:.4,maxBumps:0});
export function defaultShadowbox():ShadowboxState{return {version:1,frontSeating:'flush',topLip:1.2,autoUpdate:true,preset:'heart',width:120,height:110,aspectLocked:true,rotation:0,mirrorX:false,mirrorY:false,depth:35,wall:3,seatWidth:2,bezelThickness:3.6,bezelWidth:3.2,style:'flat',edgeSize:.8,acrylicThickness:3,cutClearance:.2,axialClearance:.15,kerf:0,backThickness:2.4,backType:'plug',handle:'tab',front:defaultShadowboxFit(),rear:defaultShadowboxFit(),linkedFits:true,doubleSided:false,layers:[],ledChannel:false,cableDiameter:0,hanger:false,hangerAngle:0,bodyColor:'#76543a',bezelColor:'#ae82c2',backColor:'#c3b092',acrylicColor:'#70cbe5',view:'assembly',explode:15,showBody:true,showFront:true,showRear:true,showAcrylic:true};}
/** Enough outward allowance to keep the window/seat offsets outside the source. */
export function shadowboxOutlineAllowance(s:ShadowboxState){return Math.ceil((Math.max(s.wall+s.front.gap+Math.max(s.front.wall,s.bezelWidth),s.wall+s.seatWidth)+.5)*10)/10;}
/** A blind keyhole needs a retaining rear skin, head pocket and unbroken display skin. */
export function normalizeShadowbox(s:ShadowboxState):ShadowboxState{
 if(s.frontSeating===undefined)s={...s,frontSeating:'flush',topLip:s.topLip??1.2};
 if(s.rearInsert&&s.rearInsert.mode!=='solid'&&s.linkedFits)s={...s,linkedFits:false};
 const common=shadowboxMountSettings(s);
 if(s.mounts?.some(m=>m.offset!==common.offset||m.diameter!==common.diameter||m.screwDiameter!==common.screwDiameter||m.pitch!==common.pitch))s={...s,mounts:s.mounts.map(m=>({...m,...common}))};
 let back=s.backThickness,rear=s.rear;
 if(s.stand)back=Math.max(back,4+Math.max(s.rearTexture?.enabled&&s.rearTexture.direction==='inward'?s.rearTexture.depth:0,s.mountObject&&s.mountObject.mode!=='screws'?s.mountObject.pocketDepth:0));
 if(s.hanger&&!s.doubleSided){const engraving=s.rearTexture?.enabled&&s.rearTexture.direction==='inward'?s.rearTexture.depth:0;back=Math.max(back,Math.ceil((4+Math.max(engraving,s.mountObject&&s.mountObject.mode!=='screws'?s.mountObject.pocketDepth:0))*100)/100);}

 if(s.rearInsert&&s.rearInsert.mode!=='solid'){
  const panel=s.rearInsert.mode==='acrylic'?s.acrylicThickness:s.rearInsert.thickness+(s.rearInsert.acrylicBehind?s.acrylicThickness:0);
  rear={...s.rear,depth:Math.max(s.rear.depth,9,panel+6)};
 }
 return back===s.backThickness&&rear===s.rear?s:{...s,backThickness:back,rear};
}
const mountingSourceKeys=new WeakMap<WorkplaneShape,string>();
function mountingSourceKey(source:WorkplaneShape){
 let key=mountingSourceKeys.get(source);if(key)return key;
 const text=JSON.stringify(source);let a=2166136261,b=5381;for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b,33)^c;}
 key=`${text.length}-${a>>>0}-${b>>>0}`;mountingSourceKeys.set(source,key);return key;
}
export function shadowboxKey(s:ShadowboxState){const {generatedFor,autoUpdate,view,explode,showBody,showFront,showRear,showAcrylic,mountObject,...geometry}=s;return JSON.stringify(['svg-shadowbox-17',{...geometry,...(mountObject?{mountObject:{...mountObject,source:mountingSourceKey(mountObject.source)}}:{})}]);}
export function validateShadowbox(s:ShadowboxState){
 if(s){validateShadowboxTexture(s.wallTexture,s.wall);validateShadowboxTexture(s.rearTexture,s.backThickness);}
 if(s?.outlineMargin!==undefined&&(!Number.isFinite(s.outlineMargin)||s.outlineMargin<0||s.outlineMargin>100))throw Error("Outline margin must be 0–100 mm.");
 if(!s||s.version!==1||!SHADOWBOX_PRESETS.includes(s.preset)||!BEZEL_STYLES.includes(s.style)||!['plug','cap'].includes(s.backType)||!['none','tab','notch'].includes(s.handle)||!['assembly','exploded','print'].includes(s.view))throw Error('Invalid SVG Shadowbox settings.');
 for(const [key,min,max]of [['width',35,1000],['height',35,1000],['depth',16,300],['wall',1.6,12],['seatWidth',1,8],['bezelThickness',1,15],['bezelWidth',1,15],['acrylicThickness',.5,10],['cutClearance',0,1],['axialClearance',0,.5],['kerf',-.5,.5],['backThickness',1.2,12],['edgeSize',0,4],['rotation',-360,360],['explode',0,150],['hangerAngle',-180,180],['cableDiameter',0,10]] as const){const v=s[key];if(!Number.isFinite(v)||v<min||v>max)throw Error(`${key} must be ${min}–${max} mm (angles in degrees).`);}
 for(const key of ['aspectLocked','mirrorX','mirrorY','linkedFits','doubleSided','ledChannel','hanger','showBody','showFront','showRear','showAcrylic'] as const)if(typeof s[key]!=='boolean')throw Error(`Invalid ${key} toggle.`);
 for(const f of [s.front,s.rear]){if(!f||typeof f.bumps!=='boolean'||![f.depth,f.wall,f.gap,f.bumpHeight,f.maxBumps].every(Number.isFinite)||f.depth<3||f.depth>((s.rearInsert?.mode&&s.rearInsert.mode!=='solid'&&f===s.rear)?24:12)||f.wall<1||f.wall>4||f.gap<.05||f.gap>.5||f.bumpHeight<.2||f.bumpHeight>.8||!Number.isInteger(f.maxBumps)||f.maxBumps<0||f.maxBumps>24)throw Error('Lid fit needs depth 3–12 (rear inserts up to 24), wall 1–4, gap 0.05–0.5 and bump 0.2–0.8 mm.');}
 if(s.bezelThickness<Math.max(s.frontSeating==='flush'?s.wall-(s.topLip??1.2):s.wall+s.front.gap,s.bezelWidth-s.front.wall))throw Error('Face-up bezel thickness must support its outward and inward 45° transitions. Increase bezel thickness or reduce wall / bezel width.');
 if(s.bezelWidth<s.front.wall||s.cutClearance>=Math.min(s.seatWidth,s.front.gap+s.front.wall)-.4)throw Error('Acrylic needs at least 0.4 mm of positive capture under the bezel and on the seat.');
 const rearFit=s.doubleSided||s.linkedFits&&(!s.rearInsert||s.rearInsert.mode==='solid')?s.front:s.rear;
 const frontRecess=s.frontSeating==='flush'||s.frontSeating==='on-top'?s.bezelThickness:0;
 if(s.depth<frontRecess+s.front.depth+s.acrylicThickness+s.axialClearance+s.seatWidth+rearFit.depth+2)throw Error('Body is too shallow for both lid zones, acrylic and its support ramp.');
 if(s.doubleSided&&s.depth<frontRecess+2*(s.front.depth+s.acrylicThickness+s.axialClearance+s.seatWidth)+2)throw Error('Double-sided acrylic needs more body depth for two seats.');
 if(s.ledChannel&&s.wall<2.4)throw Error('LED channel needs a wall at least 2.4 mm thick.');
 if(!Array.isArray(s.layers)||s.layers.length>6||s.layers.some((v,i)=>!Number.isFinite(v)||v<rearFit.depth+1||v>s.depth-frontRecess-s.front.depth-s.acrylicThickness-s.axialClearance-shadowboxLayerThickness(s,i)-1||(i>0&&v-s.layers[i-1]<shadowboxLayerThickness(s,i-1)+1)))throw Error('Acrylic layers must be ordered, separated by their thickness plus 1 mm, and clear of both lid zones.');
 if(s.layerOptions){if(!Array.isArray(s.layerOptions)||s.layerOptions.length>s.layers.length)throw Error('Layer options must match the internal layer list.');for(const layer of s.layerOptions)if(layer&&(!['acrylic','patties'].includes(layer.mode)||!Number.isFinite(layer.thickness)||layer.thickness<.8||layer.thickness>10||layer.patties&&typeof layer.patties!=='object'))throw Error('Patterned inserts need a thickness of 0.8–10 mm and valid Patties settings.');}
 if((s.doubleSided||s.rearInsert&&s.rearInsert.mode!=='solid')&&s.layers.length)throw Error('Extra layered acrylic panels require a solid rear lid. Remove the extra layers or select a solid rear panel.');
 if(s.hanger&&s.backThickness<3)throw Error('Hanging keyholes need a rear panel at least 3 mm thick.');
 if(s.profile&&!normalizeLoftSvgProfile(s.profile))throw Error('SVG outline must be closed, non-intersecting and non-degenerate.');
 if(s.profile&&(!Array.isArray(s.profile.points)||s.profile.points.length<3||s.profile.points.length>512||s.profile.points.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.z))))throw Error('SVG profile must contain 3–512 finite points.');
 if(s.frontSeating!==undefined&&!['raised','flush','on-top'].includes(s.frontSeating))throw Error('Invalid front seating mode.');
 if(s.topLip!==undefined&&(!Number.isFinite(s.topLip)||s.topLip<.8||s.topLip>s.wall-.4))throw Error('Top lip width must be at least 0.8 mm and leave 0.4 mm inside the wall.');
 for(const value of [s.notchPosition])if(value!==undefined&&(!Number.isFinite(value)||value<0||value>=100))throw Error('Perimeter positions must be 0–99.99%.');
 for(const fit of [s.front,s.rear])if(fit.positions!==undefined&&(!Array.isArray(fit.positions)||fit.positions.length>24||fit.positions.length<1||fit.positions.some((v,i,a)=>!Number.isFinite(v)||v<0||v>=100||a.indexOf(v)!==i)))throw Error('Custom bumps need 1–24 unique perimeter positions, 0–99.99%.');
 if(s.hangerPlacement!==undefined&&!['auto','manual'].includes(s.hangerPlacement))throw Error('Invalid hanger placement.');
 for(const v of [s.hangerX,s.hangerY,s.standX,s.standY])if(v!==undefined&&(!Number.isFinite(v)||Math.abs(v)>1000))throw Error('Placement must be within ±1000 mm.');
 if(s.standAngle!==undefined&&(!Number.isFinite(s.standAngle)||s.standAngle<25||s.standAngle>40))throw Error('Easel opening must be 25–40 degrees.');
 for(const v of [s.stand,s.standOpen,s.autoUpdate])if(v!==undefined&&typeof v!=='boolean')throw Error('Invalid shadowbox toggle.');
 if(s.mounts!==undefined&&(!Array.isArray(s.mounts)||s.mounts.length>12))throw Error('Use at most 12 mounting points.');
 for(const m of [...s.mounts??[],...(s.mountSettings?[{...s.mountSettings,id:'settings',x:0,y:0}]:[])])if(!m||typeof m.id!=='string'||![m.x,m.y,m.offset,m.diameter,m.screwDiameter,m.pitch].every(Number.isFinite)||Math.abs(m.x)>1000||Math.abs(m.y)>1000||m.offset<0||m.offset>30||m.screwDiameter<3||m.screwDiameter>10||m.diameter<m.screwDiameter+4||m.diameter>30||m.pitch<1||m.pitch>2.5)throw Error('Invalid mounting point: use a 3–10 mm screw, 1–2.5 mm pitch, and at least 2 mm of material around it.');
 const insert=s.rearInsert;
 if(insert){if(!['solid','acrylic','pattern'].includes(insert.mode)||typeof insert.acrylicBehind!=='boolean'||!['honeycomb','circles','diamonds','triangles'].includes(insert.pattern)||![insert.thickness,insert.border,insert.spacing,insert.web].every(Number.isFinite)||insert.thickness<1.2||insert.thickness>5||insert.border<2||insert.border>20||insert.spacing<4||insert.spacing>25||insert.web<1||insert.web>insert.spacing/2)throw Error('Invalid rear insert settings.');if(insert.mode!=='solid'&&s.doubleSided)throw Error('Use either double-sided acrylic or the rear insert assembly.');}
 const object=s.mountObject;
 if(object){if(!object.source?.importedMesh||!Array.isArray(object.source.importedMesh.positions)||object.source.importedMesh.positions.length>1_800_000||object.source.importedMesh.positions.some(v=>!Number.isFinite(v))||!['screws','recess','both'].includes(object.mode)||![object.x,object.y,object.rotation,object.pocketDepth,object.pocketClearance,object.engagement].every(Number.isFinite)||Math.abs(object.x)>1000||Math.abs(object.y)>1000||Math.abs(object.rotation)>360||object.pocketDepth<.1||object.pocketDepth>s.backThickness-1.2||object.pocketClearance<0||object.pocketClearance>1||object.engagement<3||object.engagement>30)throw Error('Invalid object mounting settings: keep at least 1.2 mm beneath a recess.');if(object.mode!=='recess'&&!s.mounts?.length)throw Error('Add at least one mounting point for screws, or choose recess only.');if(s.doubleSided||s.rearInsert&&s.rearInsert.mode!=='solid')throw Error('A mounted object requires a solid rear panel.');if(object.mode!=='screws'&&shadowboxMountSettings(s).offset>0)throw Error('Set object offset to zero when using a locating recess.');}
 for(const color of [s.bodyColor,s.bezelColor,s.backColor,s.acrylicColor])if(!/^#[\da-f]{6}$/i.test(color))throw Error('Invalid component colour.');
}

export function defaultShadowboxInsert():ShadowboxInsert{return {mode:'solid',acrylicBehind:false,thickness:2,border:4,pattern:'honeycomb',spacing:8,web:1.6};}
