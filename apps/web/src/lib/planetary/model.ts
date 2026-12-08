import {validatePlanetaryPrint,type PlanetaryPrintProfile} from "./manufacturing";
import {planetaryFingerprint} from "./fingerprint";
import type {WorkplaneShape} from "@/types/layerling";
import {gearAddendum,gearDedendum} from "@/lib/gearGeometry";
/** Transverse-module, unshifted involute planetary stage. Clearances stay in millimetres. */
export type PlanetaryAttachment = {
 id:string; name:string; target:'sun'|'ring'|`planet-${number}`|'all-planets'|'outer-ring'|`outer-planet-${number}`|'all-outer-planets';
 face:'front'|'back'|'middle'; operation:'union'|'subtract'|'separate';
 sourceId?:string; source:WorkplaneShape; sourceKey?:string;
 x:number; z:number; offset:number; rotation:number; scale:number; unresolved?:string;
};
export type PlanetaryState = {
 diameter:number; opening:number; height:number; planets:number; rim:number;
 normalGap:number; helix:number; firstLayerRelief:number; edgeRelief:number;
 axialAllowance?:number; // Added total axial design window, not measured free play.
 profile?:'involute'|'round'; pressureAngle?:number; sunGap?:number; ringGap?:number;
 sunTeeth?:number; planetTeeth?:number; ringTeeth?:number; lockedModule?:number; ratio?:number;
 grip?:'smooth'|'fluted'|'spiral'|'scalloped'|'faceted'; gripDepth?:number; gripCount?:number; pinchRise?:number;
 crank?:{reach:number;gripDiameter:number;gripHeight:number;kit?:{radialClearance:number;axialClearance:number}};
 outerStage?:{diameter:number;planets:number;rim:number};
 manufacturing?:PlanetaryPrintProfile;
 colors?:Record<string,string>;
 attachments?:PlanetaryAttachment[];
 center:'finger'|'solid'|'pinch'; preset:'balanced'|'easy-release'|'heavy-rim';
 generatedFor?:string;
};
export type PlanetarySolution = {sun:number;planet:number;ring:number;module:number;orbit:number;planetGap:number;sunWall:number;backlash:number;retentionTravel:number;sunBacklash:number;ringBacklash:number;ratio:number};
export const defaultPlanetary=():PlanetaryState=>({diameter:70,opening:23,height:10,planets:6,rim:3,normalGap:.16,helix:25,firstLayerRelief:.18,edgeRelief:.25,center:'finger',preset:'balanced'});
const attachmentMarkers=new WeakMap<WorkplaneShape,string>();
export function planetaryAttachmentMarker(source:WorkplaneShape){
 const old=attachmentMarkers.get(source);if(old)return old;
 const m=source.importedMesh;const key=planetaryFingerprint(m?{positions:m.positions.map(Math.fround),width:m.baseWidth,depth:m.baseDepth,height:m.baseHeight}:source);attachmentMarkers.set(source,key);return key;
}
export function planetaryKey(s:PlanetaryState){const {generatedFor,colors,manufacturing,...inputs}=s;void generatedFor;void colors;void manufacturing;return JSON.stringify(['planetary-1',{...inputs,...(inputs.attachments?{attachments:inputs.attachments.map(a=>({...a,source:planetaryAttachmentMarker(a.source)}))}:{})}]);}
export function validatePlanetary(s:PlanetaryState,allowSourceDescriptors=false){
 const ranges:Record<string,[number,number]>={diameter:[40,300],opening:[0,260],height:[6,20],planets:[3,8],rim:[2,10],normalGap:[.12,.35],helix:[18,35],firstLayerRelief:[0,.3],edgeRelief:[.1,.5]};
 for(const [key,[min,max]]of Object.entries(ranges)){const v=s[key as keyof PlanetaryState];if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)throw Error(`${key}: choose ${min}–${max}.`);}
 if(!Number.isInteger(s.planets)||!['finger','solid','pinch'].includes(s.center)||!['balanced','easy-release','heavy-rim'].includes(s.preset))throw Error('Invalid planetary configuration.');
 if(s.center==='finger'&&s.opening<12)throw Error('Finger opening must be at least 12 mm.');
 if(s.outerStage&&(!Number.isFinite(s.outerStage.diameter)||s.outerStage.diameter<s.diameter+30||s.outerStage.diameter>300||!Number.isInteger(s.outerStage.planets)||s.outerStage.planets<3||s.outerStage.planets>8||!Number.isFinite(s.outerStage.rim)||s.outerStage.rim<2||s.outerStage.rim>10))throw Error('Concentric stage: choose an outside diameter at least 30 mm larger (up to 300 mm), 3–8 planets and 2–10 mm rim.');
 if(s.crank!==undefined){
  if(!s.crank||typeof s.crank!=='object')throw Error('Invalid crank settings.');
  if(s.crank.kit!==undefined){
   if(!s.crank.kit||typeof s.crank.kit!=='object')throw Error('Invalid crank kit settings.');
   if(s.outerStage||s.center!=='solid'||s.crank.reach<20||s.crank.gripDiameter<14)throw Error('Crank kit needs a single stage, solid center, reach at least 20 mm and grip diameter at least 14 mm.');
   if(!Number.isFinite(s.crank.kit.radialClearance)||s.crank.kit.radialClearance<.15||s.crank.kit.radialClearance>.4||!Number.isFinite(s.crank.kit.axialClearance)||s.crank.kit.axialClearance<.2||s.crank.kit.axialClearance>.8)throw Error('Crank kit clearance: radial 0.15–0.4 mm, axial 0.2–0.8 mm.');
  }
  for(const [key,min,max]of [['reach',12,60],['gripDiameter',8,16],['gripHeight',8,30]] as const){const v=s.crank[key];if(!Number.isFinite(v)||v<min||v>max)throw Error(`Crank ${key}: choose ${min}–${max} mm.`);}
 }
 if(s.manufacturing)validatePlanetaryPrint(s.manufacturing);
 if(s.colors&&(Object.keys(s.colors).length>22||Object.values(s.colors).some(c=>typeof c!=='string'||!/^#[0-9a-f]{6}$/i.test(c))))throw Error('Invalid planetary component colors.');
 if(s.profile!==undefined&&!['involute','round'].includes(s.profile))throw Error('Unsupported gear profile.');
 if(s.grip!==undefined&&!['smooth','fluted','spiral','scalloped','faceted'].includes(s.grip))throw Error('Unsupported outer grip.');
 for(const [key,min,max]of [['axialAllowance',0,.2],['pressureAngle',20,30],['sunGap',.12,.35],['ringGap',.12,.35],['sunTeeth',8,180],['planetTeeth',8,90],['ringTeeth',24,360],['lockedModule',.4,3],['ratio',1.1,20],['gripDepth',0,1.5],['gripCount',8,80],['pinchRise',.5,3]] as const){
  const v=s[key];if(v!==undefined&&(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max||(key.endsWith('Teeth')||key==='gripCount')&&!Number.isInteger(v)))throw Error(`Invalid ${key}: choose ${min}–${max}.`);
 }
 if(s.attachments){
  if(!Array.isArray(s.attachments)||s.attachments.length>24)throw Error('At most 24 attachments.');const ids=new Set<string>();
  for(const a of s.attachments){
   if(!a||typeof a.id!=='string'||ids.has(a.id)||!['sun','ring','all-planets','outer-ring','all-outer-planets'].includes(a.target)&&!/^(?:outer-)?planet-[1-8]$/.test(a.target)||!['front','back','middle'].includes(a.face)||!['union','subtract','separate'].includes(a.operation)||!a.source||!a.source.importedMesh&&!allowSourceDescriptors)throw Error('Invalid attachment definition.');
   ids.add(a.id);if(![a.x,a.z,a.offset,a.rotation,a.scale].every(Number.isFinite)||Math.abs(a.x)>300||Math.abs(a.z)>300||Math.abs(a.offset)>100||Math.abs(a.rotation)>360||a.scale<.01||a.scale>10||(a.source.importedMesh&&(a.source.importedMesh.positions.length>1_800_000||a.source.importedMesh.positions.some(v=>!Number.isFinite(v)))))throw Error('Invalid attachment placement or source mesh.');
  }
 }
 if(s.generatedFor!==undefined&&typeof s.generatedFor!=='string')throw Error('Invalid planetary generation key.');
}
export function planetarySolutions(s:PlanetaryState,limit=8):PlanetarySolution[]{
 validatePlanetary(s);const candidates:{q:PlanetarySolution;score:number}[]=[];
 const profile=s.profile??'involute',pressure=(s.pressureAngle??20)*Math.PI/180;
 const minimum=profile==='round'?12:Math.ceil(2/Math.sin(pressure)**2);
 const sunFrom=s.sunTeeth??minimum,sunTo=s.sunTeeth??180,planetFrom=s.planetTeeth??minimum,planetTo=s.planetTeeth??64;
 for(let sun=sunFrom;sun<=sunTo;sun++)for(let planet=planetFrom;planet<=planetTo;planet++){
  if(sun<minimum||planet<minimum)continue;
  const ring=sun+2*planet;if((sun+ring)%s.planets||s.ringTeeth!==undefined&&ring!==s.ringTeeth)continue;
  const module=(s.diameter-2*s.rim)/(ring+2*gearDedendum(profile));if(module<.65||module>1.8||s.lockedModule!==undefined&&Math.abs(module-s.lockedModule)>1e-6)continue;
  const ratio=1+ring/sun;if(s.ratio!==undefined&&Math.abs(ratio-s.ratio)>1e-6)continue;
  const orbit=module*(sun+planet)/2,planetGap=2*orbit*Math.sin(Math.PI/s.planets)-module*(planet+2*gearAddendum(profile));
  const sunWall=(module*(sun-2*gearDedendum(profile))-(s.center==='finger'?s.opening:0))/2;
  const sunGap=s.sunGap??s.normalGap,ringGap=s.ringGap??s.normalGap;
  // A total axial window A means +/- A/2 at fixed phase. Helix motion
  // requires tangential room (A/2)*tan(beta) per flank. Native backlash
  // thins each gear by B/2, so adding A*tan(beta) to both gears supplies it.
  const axialBacklash=(s.axialAllowance??0)*Math.tan(s.helix*Math.PI/180);
  const baseBacklash=Math.min(sunGap,ringGap)/Math.cos(pressure);
  const backlash=baseBacklash+axialBacklash,sunBacklash=2*sunGap/Math.cos(pressure)-baseBacklash+axialBacklash,ringBacklash=2*ringGap/Math.cos(pressure)-baseBacklash+axialBacklash;
  if(planetGap<Math.max(.8,s.normalGap*2)||sunWall<2||Math.max(backlash,sunBacklash,ringBacklash)>module*.5)continue;
  if(ring-planet<20)continue;
  const retentionTravel=s.height/2*Math.tan(s.helix*Math.PI/180);
  if(retentionTravel<(Math.max(sunGap,ringGap)+axialBacklash*Math.cos(pressure))*3+s.edgeRelief)continue;
  const score=Math.abs(module-1)+.012*(sun+planet)+.08*Math.max(0,sunWall-3);
  candidates.push({q:{sun,planet,ring,module,orbit,planetGap,sunWall,backlash,retentionTravel,sunBacklash,ringBacklash,ratio},score});
 }
 return candidates.sort((a,b)=>a.score-b.score).slice(0,Math.max(1,Math.min(24,limit))).map(x=>x.q);
}
export function solvePlanetary(s:PlanetaryState):PlanetarySolution{
 const solution=planetarySolutions(s,1)[0];
 if(!solution)throw Error('No compatible unshifted gear set fits these dimensions and locks. Increase outside diameter, reduce the opening or planet count, or unlock tooth counts/module/ratio. Locked values were not changed.');
 return solution;
}
/** Angles are mathematical radians (+x towards +z), before mesh conversion. */
export function planetaryPhases(q:PlanetarySolution,index:number,count:number){
 const orbit=index*2*Math.PI/count,sun=-Math.PI/q.sun;
 const planet=((q.sun+q.planet)*orbit+q.planet*Math.PI-q.sun*sun-Math.PI)/q.planet;
 const ring=q.planet*Math.PI/q.ring;
 return {orbit,sun,planet,ring};
}
/** Fixed-sun spinner: ring angle drives orbital frame; planet includes orbital and self rotation. */
export function planetaryMotion(q:PlanetarySolution,ringAngle:number){
 const carrier=q.ring/(q.sun+q.ring)*ringAngle;
 return {sun:0,ring:ringAngle,carrier,planet:carrier*(1+q.sun/q.planet)};
}

/** Existing project variables/variants address these fields; no second evaluator. */
export const PLANETARY_PARAMETERS={planetaryDiameter:'diameter',planetaryOpening:'opening',planetaryHeight:'height',planetaryPlanets:'planets',planetaryGap:'normalGap',planetaryRim:'rim',planetaryHelix:'helix',planetarySunTeeth:'sunTeeth',planetaryPlanetTeeth:'planetTeeth',planetaryRingTeeth:'ringTeeth'} as const;
export function planetaryParameterPatch(shape:WorkplaneShape,field:string,value:number):Partial<WorkplaneShape>{
 if(!shape.planetary||!(field in PLANETARY_PARAMETERS))throw Error('Unsupported planetary variable field.');
 const next={...shape.planetary,[PLANETARY_PARAMETERS[field as keyof typeof PLANETARY_PARAMETERS]]:value,generatedFor:undefined};
 solvePlanetary(next);return {planetary:next};
}


/** Rigid coupling: the inner ring is also the external sun of the outer stage. */
export function outerPlanetaryState(s:PlanetaryState):PlanetaryState{
 if(!s.outerStage)throw Error('No concentric stage.');
 return {...s,diameter:s.outerStage.diameter,planets:s.outerStage.planets,rim:s.outerStage.rim,center:'finger',opening:s.diameter-2*Math.min(s.rim/2,1.5),sunTeeth:undefined,planetTeeth:undefined,ringTeeth:undefined,lockedModule:undefined,ratio:undefined,outerStage:undefined,crank:undefined,generatedFor:undefined,
  colors:s.colors?{sun:s.colors.ring??'#8b68bd',ring:s.colors['outer-ring']??'#487b93',planets:s.colors['outer-planets']??'#edbb70',...Object.fromEntries(Object.entries(s.colors).filter(([k])=>k.startsWith('outer-planet-')).map(([k,v])=>[k.slice(6),v]))}:undefined,
  attachments:s.attachments?.filter(a=>a.target.startsWith('outer-')||a.target==='all-outer-planets').map(a=>({...a,target:a.target==='outer-ring'?'ring':a.target==='all-outer-planets'?'all-planets':a.target.slice(6) as PlanetaryAttachment['target']}))};
}
export function planetaryStageMotion(q:PlanetarySolution,sun:number,ring:number){const carrier=(q.sun*sun+q.ring*ring)/(q.sun+q.ring);return {sun,ring,carrier,planet:carrier-q.sun/q.planet*(sun-carrier)};}
export function planetaryComponentCount(s:PlanetaryState){return s.planets+2+(s.outerStage?s.outerStage.planets+1:0);}
