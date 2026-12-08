import type {SideDriveState} from './sideDriveModel';
import type {CamProfile} from './camCartridge';
/** Physical cam and rocker choices; no invented animation-only gear ratios. */
export const CHOREOGRAPHIES=[
 {id:'woodland-wave',name:'Woodland wave',profile:'cycloidal-dwell',stroke:8,timing:'together'},
 {id:'sasquatch-rave',name:'Sasquatch rave',profile:'triple-bounce',stroke:8,timing:'opposed'},
 {id:'double-take',name:'The double take',profile:'heartbeat',stroke:8,timing:'opposed'},
 {id:'slow-reveal',name:'Slow reveal / quick retreat',profile:'quick-return',stroke:8,timing:'together'}
] as const;
export function withChoreography(s:SideDriveState,id:string):SideDriveState{
 const preset=CHOREOGRAPHIES.find(p=>p.id===id);if(!preset||!s.upperStory)throw Error('Enable the upper story before choosing choreography.');
 return {...s,generatedFor:undefined,upperStory:{...s.upperStory,motion:'cam',wave:true,secondWave:preset.timing,cam:{eccentric:preset.stroke/2,phase:s.upperStory.cam?.phase??0,profile:preset.profile as CamProfile}}};
}
