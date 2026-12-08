import type {AxialCartridgeState} from './axialCartridgeModel';
import {carrierDisplayMeasures} from './carrierDisplayModel';
export function carrierUsesOutsideCrank(s:AxialCartridgeState){return Boolean(s.carrierOutput&&s.inputDrive==='crank'&&(s.outsideCrank??(s.stages===2||s.displayDeck||s.outputMotion&&s.outputMotion!=='none'||s.artwork?.length)));}
/** A design keep-out, not an anthropometric certification. Four equal pairs keep hand input 1:1. */
export function carrierHandDriveMeasures(s:AxialCartridgeState){
 const m=carrierDisplayMeasures(s),handRadius=18,margin=10,radius=s.crankRadius??30,module=1.2,keepout=s.stages===2?m.frameRadius+6:m.deckRadius;
 const teeth=Math.max(24,2*Math.ceil((keepout+radius+handRadius+margin)/(8*module))),step=module*teeth;
 return {module,teeth,step,axis:4*step,handRadius,margin,keepout,lift:22,gearBottom:-14,gearTop:-8};
}
