import {isFaceCam,camDisplacement} from './camCartridge';
import {restoreGroupedChildren} from '@/lib/editorBooleans';
import type {PlanetaryAttachment} from './model';
import {defaultPlanetary} from './model';
import {refreshPlanetaryAttachments} from './attachments';
import type {WorkplaneShape} from '@/types/layerling';
import type {AxialCartridgeState} from './axialCartridgeModel';
export type CarrierArtwork=Omit<PlanetaryAttachment,'target'|'connector'|'operation'|'face'> & {target:'output'|'intermediate'|'housing'|'slider';removable:boolean};
export type CarrierMotion='none'|'cam'|'slider-crank';
export const CARRIER_ASSEMBLY_STEPS=[
 {title:'Seat the gears',text:'For an outside input, place its D-keyed wheel under the housing before lowering the sun journal into it; fit its cross screw, then the three idlers and their retaining caps. Seat each sun and its planets in the fixed housing. Check that all teeth mesh before closing it.',roles:['housing','sun','planet','drive-wheel','wheel-bolt','drive-idler','idler-cap']},
 {title:'Close the retaining lip',text:'Fit the fixed outer lip and its three M4 screws. Keep all moving journals free.',roles:['lid','bolt']},
 {title:'Capture the carrier',text:'Slide the carrier onto the journals and fit the M3 caps against the journal ends. The carrier must remain free.',roles:['carrier','planet-cap']},
 {title:'Connect stages',text:'On two-stage builds, fit the upper sun underside onto the lower output key. Secure the upper housing to the stationary frame with its three M4 screws.',roles:['stage','stage-bolt','carrier','housing']},
 {title:'Fit the hand input',text:'For an outside input, seat the input shaft in the chassis, fit the removable bearing support and its two M4 screws, then fit the keyed crank and cap. For a center input, fit its knob/crank and M4 cap. Slide on the grip and tighten its matching cap against the journal, leaving the sleeve free.',roles:['input-knob','input-cap','crank-grip','grip-cap','drive-pinion','drive-cap','drive-support','drive-bolt','input-spacer']},
 {title:'Fit the display',text:'Fit removable artwork sockets and their cross screws. For motion modules, install the carrier first, place the follower/rod onto its journals, then slide the separate guide over the carriage from the open end and fasten its two M4 dock screws. Fit the eccentric/journal caps last. Turn slowly through complete cycles; nothing should bind.',roles:['artwork','artwork-screw','motion-slider','motion-rod','motion-cap','display-frame','guide','guide-bolt']}
] as const;
export function refreshCarrierArtwork(s:AxialCartridgeState,sources:readonly WorkplaneShape[]):AxialCartridgeState{
 if(!s.artwork?.length)return s;
 const proxy={...defaultPlanetary(),attachments:s.artwork.map(a=>({...a,target:'sun' as const,face:'front' as const,operation:'union' as const}))};
 const next=refreshPlanetaryAttachments(proxy,sources);return next===proxy?s:{...s,generatedFor:undefined,artwork:next.attachments!.map((a,i)=>({...a,target:s.artwork![i].target,removable:s.artwork![i].removable}))};
}
export function carrierMotionPose(angle:number,mode:CarrierMotion,cam?:import('./camCartridge').CamSettings){
 const eccentric=mode==='cam'?cam?.eccentric??6:6,length=32,phase=mode==='cam'?(cam?.phase??0)*Math.PI/180:0,x=eccentric*Math.cos(angle+phase),z=eccentric*Math.sin(angle+phase);
 const slider=mode==='cam'&&isFaceCam(cam)?camDisplacement(angle,cam!):mode==='slider-crank'?x+Math.sqrt(length*length-z*z):x;
 return {x,z,slider,rodAngle:Math.atan2(-z,slider-x),stroke:2*eccentric};
}
export function carrierDisplayMeasures(s:AxialCartridgeState){
 const R=s.diameter/2,deck=4+s.height+s.totalAxialGap+3+s.totalAxialGap/2+(s.carrierGap??.3)+3+4+(s.carrierGap??.3)+42;
 return {R,deck,towerRadius:R+20,deckRadius:R+24,stageRise:deck+14,frameRadius:R+40,backZ:-(R+55)};
}

export function retainCarrierIds(next:WorkplaneShape,old:WorkplaneShape):WorkplaneShape{
 const seen=new Map<string,number>();return {...next,id:old.id,groupedShapes:next.groupedShapes?.map(p=>{const key=`${p.axialCartridgeRole}/${p.sideDriveAttachmentKey??''}`,index=seen.get(key)??0;seen.set(key,index+1);const prior=old.groupedShapes?.filter(c=>`${c.axialCartridgeRole}/${c.sideDriveAttachmentKey??''}`===key)[index];return prior?retainCarrierIds(p,prior):p;})};
}
export function carrierPrintBodies(shape:WorkplaneShape):WorkplaneShape[]{return shape.groupedShapes?restoreGroupedChildren(shape).flatMap(carrierPrintBodies):[shape];}
