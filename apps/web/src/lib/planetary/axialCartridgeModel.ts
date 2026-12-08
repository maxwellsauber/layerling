import {carrierUsesOutsideCrank} from './carrierHandDriveModel';
import {containsPlanetary} from './attachments';
import {planetaryFingerprint} from './fingerprint';
import {planetaryAttachmentMarker,validatePlanetary} from './model';
import type {CarrierArtwork,CarrierMotion} from './carrierDisplayModel';
import {defaultPlanetary,solvePlanetary,type PlanetaryState} from './model';
export type AxialCartridgeState={version:1;outsideCrank?:boolean;carrierOutput?:boolean;inputDrive?:'knob'|'crank';crankRadius?:number;mountingEars?:boolean;stages?:1|2;displayDeck?:boolean;outputMotion?:CarrierMotion;artwork?:CarrierArtwork[];journalClearance?:number;carrierGap?:number;layout:'print'|'assembled';diameter:number;height:number;planets:number;opening:number;rim:number;normalGap:number;sunGap?:number;ringGap?:number;pressureAngle:number;sunTeeth?:number;planetTeeth?:number;ringTeeth?:number;lockedModule?:number;ratio?:number;totalAxialGap:number;generatedFor?:string};
export function axialCartridgeKey(s:AxialCartridgeState){const {generatedFor,...input}=s;void generatedFor;const normalized=Object.fromEntries(Object.entries({...input,...(carrierUsesOutsideCrank(s)?{outsideCrank:true}:{}),...(input.artwork?{artwork:input.artwork.map(a=>({...a,source:planetaryAttachmentMarker(a.source)}))}:{})}).filter(([,v])=>v!==undefined).sort(([a],[b])=>a.localeCompare(b)));return JSON.stringify(['axial-cartridge-1',input.artwork?.length?planetaryFingerprint(normalized):normalized]);}
/** Solver-only helix value satisfies the existing spinner solver; geometry is explicitly spur. */
export function cartridgeSolverState(s:AxialCartridgeState):PlanetaryState{
 return {...defaultPlanetary(),diameter:s.diameter,height:s.height,planets:s.planets,opening:s.opening,rim:s.rim,normalGap:s.normalGap,sunGap:s.sunGap,ringGap:s.ringGap,pressureAngle:s.pressureAngle,sunTeeth:s.sunTeeth,planetTeeth:s.planetTeeth,ringTeeth:s.ringTeeth,lockedModule:s.lockedModule,ratio:s.ratio,center:s.carrierOutput?'solid':'finger',profile:'involute',axialAllowance:0,helix:25,firstLayerRelief:0,edgeRelief:.1};
}
export function validateAxialCartridge(s:AxialCartridgeState){
 if(!s||!Number.isFinite(s.pressureAngle)||s.version!==1||!['print','assembled'].includes(s.layout)||!Number.isFinite(s.totalAxialGap)||s.totalAxialGap<.2||s.totalAxialGap>1)throw Error('Axial cartridge: choose print/assembled layout and a 0.20–1.00 mm total axial design gap.');
 if(s.generatedFor!==undefined&&(typeof s.generatedFor!=='string'||s.generatedFor.length>4000))throw Error('Invalid axial cartridge generation marker.');
 if(s.outsideCrank!==undefined&&typeof s.outsideCrank!=='boolean')throw Error('Invalid outside crank setting.');
 if(s.carrierOutput!==undefined&&typeof s.carrierOutput!=='boolean')throw Error('Invalid carrier output setting.');
 if(s.journalClearance!==undefined&&(!Number.isFinite(s.journalClearance)||s.journalClearance<.15||s.journalClearance>.4))throw Error('Journal radial clearance must be 0.15–0.40 mm.');
 if(s.carrierGap!==undefined&&(!Number.isFinite(s.carrierGap)||s.carrierGap<.2||s.carrierGap>.6))throw Error('Carrier running gap must be 0.20–0.60 mm.');
 if(s.inputDrive!==undefined&&!['knob','crank'].includes(s.inputDrive))throw Error('Choose knob or hand crank input.');
 if(s.crankRadius!==undefined&&(!Number.isFinite(s.crankRadius)||s.crankRadius<20||s.crankRadius>60))throw Error('Crank radius must be 20–60 mm.');
 if(s.mountingEars!==undefined&&typeof s.mountingEars!=='boolean')throw Error('Invalid housing mounting setting.');
 if(s.stages!==undefined&&s.stages!==1&&s.stages!==2)throw Error('Choose one or two coupled stages.');
 if(s.displayDeck!==undefined&&typeof s.displayDeck!=='boolean')throw Error('Invalid display deck setting.');
 if(s.outputMotion!==undefined&&!['none','cam','slider-crank'].includes(s.outputMotion))throw Error('Invalid output motion.');
 if(s.artwork!==undefined){if(!Array.isArray(s.artwork)||s.artwork.length>12)throw Error('Use at most 12 artwork attachments.');const ids=new Set<string>();for(const a of s.artwork){
  if(!a||typeof a.id!=='string'||typeof a.name!=='string'||!['output','intermediate','housing','slider'].includes(a.target)||typeof a.removable!=='boolean'||!a.source||typeof a.source!=='object'||['x','z','offset','rotation','scale'].some(k=>!Number.isFinite(a[k as keyof typeof a]))||a.scale<.01||a.scale>10||Math.abs(a.x)>150||Math.abs(a.z)>150||Math.abs(a.offset)>100)throw Error('Invalid carrier artwork.');
  if(ids.has(a.id)||containsPlanetary(a.source)||a.source.hole)throw Error('Choose unique artwork IDs and solid sources outside this mechanism.');ids.add(a.id);
  validatePlanetary({...defaultPlanetary(),attachments:[{...a,target:'sun',operation:'union',face:'front'}]},true);
  if(a.offset!==0)throw Error('Carrier artwork must seat on its attachment face (zero axial offset).');
  if(a.target==='intermediate'&&s.stages!==2)throw Error('Intermediate artwork needs two coupled stages.');
  if(a.target==='slider'&&(!s.outputMotion||s.outputMotion==='none'))throw Error('Choose an output motion before attaching slider artwork.');
 }}
 if(!carrierUsesOutsideCrank(s)&&(s.displayDeck||s.outputMotion&&s.outputMotion!=='none'||s.stages===2)&&s.inputDrive==='crank'&&(s.crankRadius??30)+10>=s.diameter/2+16)throw Error('Reduce crank radius or increase gearbox diameter to clear the output tower.');
 solvePlanetary(cartridgeSolverState(s));
}
export function cartridgeFromPlanetary(input:PlanetaryState,totalAxialGap=.3,layout:AxialCartridgeState['layout']='assembled'):AxialCartridgeState{
 if(input.outerStage||input.profile==='round')throw Error('The axial cartridge requires one stage with involute teeth.');
 const s:AxialCartridgeState={version:1,layout,diameter:input.diameter,height:input.height,planets:input.planets,opening:input.center==='finger'?input.opening:Math.min(23,input.diameter*.3),rim:input.rim,normalGap:input.normalGap,sunGap:input.sunGap,ringGap:input.ringGap,pressureAngle:input.pressureAngle??20,sunTeeth:input.sunTeeth,planetTeeth:input.planetTeeth,ringTeeth:input.ringTeeth,lockedModule:input.lockedModule,ratio:input.ratio,totalAxialGap};
 validateAxialCartridge(s);return s;
}
export const defaultAxialCartridge=()=>cartridgeFromPlanetary({...defaultPlanetary(),height:8});
export const defaultCarrierGearbox=():AxialCartridgeState=>({...defaultAxialCartridge(),diameter:90,carrierOutput:true,journalClearance:.25,carrierGap:.3});
export type AxialCartridgeRole='cam-cartridge'|'cam-bolt'|'drive-wheel'|'wheel-bolt'|'drive-pinion'|'drive-support'|'drive-bolt'|'drive-cap'|'drive-idler'|'idler-cap'|'input-spacer'|'guide'|'guide-bolt'|'stage'|'stage-bolt'|'display-frame'|'artwork'|'artwork-screw'|'motion-slider'|'motion-rod'|'motion-cap'|'crank-grip'|'grip-cap'|'carrier'|'planet-cap'|'input-knob'|'input-cap'|'housing'|'lid'|'sun'|'planet'|'bolt'|'label';
export function axialCartridgeIsComplete(shape:import('@/types/layerling').WorkplaneShape){
 const s=shape.axialCartridge,parts=shape.groupedShapes;if(!s||!parts)return false;
 const counts:Record<string,number>={};for(const p of parts){if(!p.axialCartridgeRole)return false;counts[p.axialCartridgeRole]=(counts[p.axialCartridgeRole]??0)+1;}
 if(s.carrierOutput&&(carrierUsesOutsideCrank(s)||s.stages===2||s.displayDeck||s.outputMotion&&s.outputMotion!=='none'||s.artwork?.length))return carrierAssemblyComplete(shape);
 if(s.carrierOutput)return counts.housing===1&&counts.lid===1&&counts.sun===1&&counts.planet===s.planets&&counts.bolt===3&&counts.carrier===1&&counts['planet-cap']===s.planets&&counts['input-knob']===1&&counts['input-cap']===1&&(counts['crank-grip']??0)===(s.inputDrive==='crank'?1:0)&&(counts['grip-cap']??0)===(s.inputDrive==='crank'?1:0)&&parts.length===2*s.planets+9+(s.inputDrive==='crank'?2:0);
 return counts.housing===1&&counts.lid===1&&counts.sun===1&&counts.planet===s.planets&&counts.bolt===3&&(counts.label??0)===(s.layout==='print'?1:0)&&parts.length===s.planets+(s.layout==='print'?7:6);
}

/** Compare semantic identities against recipe expectations, including nested stages. */
function carrierAssemblyComplete(shape:import('@/types/layerling').WorkplaneShape):boolean{
 const s=shape.axialCartridge!,parts=shape.groupedShapes!,count=(role:string)=>parts.filter(p=>p.axialCartridgeRole===role).length;
 const extras=s.artwork?.length??0,removable=s.artwork?.filter(a=>a.removable&&(s.stages!==2||a.target==='intermediate')).length??0,motion=s.stages===2?'none':s.outputMotion??'none';
 const base={...s,outsideCrank:false,stages:1 as const,displayDeck:false,outputMotion:'none' as const,artwork:undefined};
 const ordinary=parts.filter(p=>!['drive-wheel','wheel-bolt','drive-pinion','drive-support','drive-bolt','drive-cap','drive-idler','idler-cap','input-spacer','guide','guide-bolt','stage','stage-bolt','display-frame','artwork','artwork-screw','motion-slider','motion-rod','motion-cap'].includes(p.axialCartridgeRole!));
 if(!axialCartridgeIsComplete({...shape,axialCartridge:base,groupedShapes:ordinary}))return false;
 const hand=carrierUsesOutsideCrank(s),handRoles={'drive-wheel':1,'wheel-bolt':1,'drive-pinion':1,'drive-support':1,'drive-bolt':2,'drive-cap':1,'drive-idler':3,'idler-cap':3,'input-spacer':1};
 if(Object.entries(handRoles).some(([role,n])=>count(role)!==(hand?n:0)))return false;
 const stages=parts.filter(p=>p.axialCartridgeRole==='stage');
 return stages.length===(s.stages===2?1:0)&&stages.every(axialCartridgeIsComplete)&&count('stage-bolt')===(s.stages===2?3:0)&&count('display-frame')===0&&count('artwork')===removable&&count('artwork-screw')===removable&&count('guide')===(motion==='none'?0:1)&&count('guide-bolt')===(motion==='none'?0:2)&&count('motion-slider')===(motion==='none'?0:1)&&count('motion-rod')===(motion==='slider-crank'?1:0)&&count('motion-cap')===(motion==='none'?0:motion==='cam'?1:2)&&parts.length===ordinary.length+(hand?14:0)+stages.length+count('stage-bolt')+count('display-frame')+2*removable+count('guide')+count('guide-bolt')+count('motion-slider')+count('motion-rod')+count('motion-cap')&&extras<=12;
}
