import {PRINTER_PRESETS} from '@/lib/printerPresets.generated';
import {PRINT_MATERIAL_DENSITY} from '@/lib/printEstimate';
import {planetaryFingerprint} from './fingerprint';
import type {PlanetaryState} from './model';
export type PlanetaryPrintProfile={name:string;printerId:string;material:'pla'|'matte-pla'|'petg'|'petg-hf'|'custom';nozzle:number;layerHeight:number;tested:boolean;testedOn?:{geometry:string;diameter:number;height:number};notes:string;normalGap:number;axialAllowance?:number;sunGap?:number;ringGap?:number;helix:number;firstLayerRelief:number;edgeRelief:number};
export const planetaryPrinters=PRINTER_PRESETS.filter(p=>['bambu-lab-a1','bambu-lab-x1-carbon','bambu-lab-h2d','bambu-lab-h2c'].includes(p.id));
export const defaultPlanetaryPrint=():PlanetaryPrintProfile=>({name:'My fit profile',printerId:'generic',material:'pla',nozzle:.4,layerHeight:.2,tested:false,notes:'',normalGap:.16,helix:25,firstLayerRelief:.18,edgeRelief:.25});
export function validatePlanetaryPrint(p:PlanetaryPrintProfile){
 if(!p||typeof p.name!=='string'||!p.name.trim()||p.name.length>100||typeof p.printerId!=='string'||p.printerId.length>100||!['pla','matte-pla','petg','petg-hf','custom'].includes(p.material)||typeof p.tested!=='boolean'||typeof p.notes!=='string'||p.notes.length>2000)throw Error('Invalid manufacturing profile.');
 for(const [key,min,max]of [['nozzle',.15,1.2],['layerHeight',.06,.5],['normalGap',.12,.35],['helix',18,35],['firstLayerRelief',0,.3],['edgeRelief',.1,.5]] as const)if(!Number.isFinite(p[key])||p[key]<min||p[key]>max)throw Error(`Invalid profile ${key}.`);
 if(p.testedOn&&(!/^\d+-\d+-\d+$/.test(p.testedOn.geometry)||!Number.isFinite(p.testedOn.diameter)||p.testedOn.diameter<40||p.testedOn.diameter>300||!Number.isFinite(p.testedOn.height)||p.testedOn.height<6||p.testedOn.height>20))throw Error('Invalid physical test geometry record.');
 if(p.layerHeight>p.nozzle*.8)throw Error('Layer height should not exceed 80% of the nozzle diameter.');
 if(p.axialAllowance!==undefined&&(!Number.isFinite(p.axialAllowance)||p.axialAllowance<0||p.axialAllowance>.2))throw Error('Invalid axial allowance.');
 for(const v of [p.sunGap,p.ringGap])if(v!==undefined&&(!Number.isFinite(v)||v<.12||v>.35))throw Error('Invalid independent mesh gap.');
}
/** Evidence follows the tested recipe, independently of where its clearances are reused. */
export function planetaryTestGeometry(s:PlanetaryState){
 const {manufacturing,generatedFor,colors,...geometry}=s;void manufacturing;void generatedFor;void colors;
 return planetaryFingerprint(Object.fromEntries(Object.entries(geometry).filter(([,v])=>v!==undefined).sort(([a],[b])=>a.localeCompare(b))));
}
export function profileFromPlanetary(state:PlanetaryState,meta:PlanetaryPrintProfile):PlanetaryPrintProfile{
 const p={...meta,testedOn:meta.tested?(meta.testedOn??{geometry:planetaryTestGeometry(state),diameter:state.diameter,height:state.height}):undefined,axialAllowance:state.axialAllowance,normalGap:state.normalGap,sunGap:state.sunGap,ringGap:state.ringGap,helix:state.helix,firstLayerRelief:state.firstLayerRelief,edgeRelief:state.edgeRelief};validatePlanetaryPrint(p);return p;
}
export function applyPlanetaryPrint(s:PlanetaryState,p:PlanetaryPrintProfile):PlanetaryState{
 validatePlanetaryPrint(p);return {...s,axialAllowance:p.axialAllowance,normalGap:p.normalGap,sunGap:p.sunGap,ringGap:p.ringGap,helix:p.helix,firstLayerRelief:p.firstLayerRelief,edgeRelief:p.edgeRelief,manufacturing:p,generatedFor:undefined};
}
const key='layerling.planetaryManufacturingProfiles.v1';
export function readPlanetaryPrintProfiles(storage:Pick<Storage,'getItem'>){
 try{const profiles=JSON.parse(storage.getItem(key)??'[]');if(!Array.isArray(profiles)||profiles.length>20)return [];return profiles.filter(p=>{try{validatePlanetaryPrint(p);return true;}catch{return false;}}) as PlanetaryPrintProfile[];}catch{return [];}
}
export function savePlanetaryPrintProfile(storage:Pick<Storage,'getItem'|'setItem'>,profile:PlanetaryPrintProfile){
 validatePlanetaryPrint(profile);const profiles=[profile,...readPlanetaryPrintProfiles(storage).filter(p=>p.name!==profile.name)].slice(0,20);storage.setItem(key,JSON.stringify(profiles));return profiles;
}
export function planetaryPrintWarnings(s:PlanetaryState,p:PlanetaryPrintProfile){
 const warnings:string[]=[];const gap=Math.min(s.sunGap??s.normalGap,s.ringGap??s.normalGap);
 if(gap<p.layerHeight)warnings.push('The normal gap is smaller than the layer height. Use a captive coupon to verify release; layer height alone does not determine flank clearance.');
 if(s.profile==='round')warnings.push('Rounded teeth are experimental and not a standard conjugate involute.');
 if(s.attachments?.some(a=>a.face==='back'))warnings.push('Back-face artwork may require separate assembly, a changed print orientation or supports.');
 if(p.tested&&!p.testedOn)warnings.push('This legacy profile is marked tested, but its tested geometry was not recorded. Verify the current design with a coupon.');
 if(p.tested&&p.testedOn&&p.testedOn.geometry!==planetaryTestGeometry(s))warnings.push(`These settings were physically tested on a different recipe (${p.testedOn.diameter} mm diameter × ${p.testedOn.height} mm height). This design has not been verified by that result.`);
 if(!p.tested)warnings.push('This manufacturing profile has not been marked physically tested.');
 return warnings;
}
export function planetaryMaterialDensity(material:PlanetaryPrintProfile['material']){return material==='petg'||material==='petg-hf'?PRINT_MATERIAL_DENSITY.petg:PRINT_MATERIAL_DENSITY.pla;}
