import {solvePlanetary,outerPlanetaryState} from './model';
import {sideDriveMeasures,sideDriveMotion,sideDriveMechanism,validateSideDrive,type SideDriveState} from './sideDriveModel';
export type SideDriveRatioOption={pinionTeeth:number;inputTurnsPerRing:number;inputTurnsPerOrbit:number;shaftSpacing:number;ringRPM:number;orbitRPM:number;outerRingRPM?:number};
/** Existing even-tooth ring sizing and common module remain authoritative. */
export function sideDriveRatioOptions(state:SideDriveState,rpm=12):SideDriveRatioOption[]{
 const options:SideDriveRatioOption[]=[];
 let base:ReturnType<typeof sideDriveMeasures>,q:ReturnType<typeof solvePlanetary>,outerQ:ReturnType<typeof solvePlanetary>|undefined;
 try{base=sideDriveMeasures(state);const core=sideDriveMechanism(state);q=solvePlanetary(core);outerQ=state.concentric?solvePlanetary(outerPlanetaryState(core)):undefined;}catch{return options;}
 for(let teeth=18;teeth<=40;teeth++){
  try{const s={...state,pinionTeeth:teeth};if(s.motor&&(s.motorPatternAdjustment??0)>0)validateSideDrive(s);const d={...base,pinionPitch:teeth*s.module/2,axis:base.wheelPitch+teeth*s.module/2,innerPinionTeeth:base.wheelTeeth+teeth-base.innerWheelTeeth},m=sideDriveMotion(s,1,d,q,outerQ);
   options.push({pinionTeeth:teeth,inputTurnsPerRing:1/Math.abs(m.ring),inputTurnsPerOrbit:1/Math.abs(m.carrier),shaftSpacing:d.axis,ringRPM:Math.abs(m.ring)*rpm,orbitRPM:Math.abs(m.carrier)*rpm,...(m.outer?{outerRingRPM:Math.abs(m.outer.ring)*rpm}:{})});
  }catch{/* Exclude geometrically invalid candidate recipes rather than clamping. */}
 }
 return options;
}
export function sideDriveRatioPresets(options:readonly SideDriveRatioOption[]){
 if(!options.length)return [];
 const sorted=[...options].sort((a,b)=>b.inputTurnsPerRing-a.inputTurnsPerRing);
 return [{name:'Slow display',option:sorted[0]},{name:'Balanced drive',option:sorted[Math.floor((sorted.length-1)/2)]},{name:'Faster display',option:sorted[sorted.length-1]}];
}
