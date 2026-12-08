import type { WorkplaneShape } from '@/types/layerling';
import { threadNaturalFootprint, threadSettings } from '@/lib/threadGeometry';
import type { FrameMountingSettings } from './model';
/** Native Layerling thread objects: the same mesh/CAD profiles as the Thread tile. */
export function frameFastener(m:Pick<FrameMountingSettings,'screwDiameter'|'threadPitch'|'threadClearance'>,id:string,length:number,role:'screw'|'bore'='screw'):WorkplaneShape{
 const headHeight=Math.max(2.4,m.screwDiameter*.4);
 const fields={threadRole:role,threadHead:'hex' as const,threadHand:'right' as const,threadProfile:'custom' as const,threadDiameter:m.screwDiameter,threadPitch:m.threadPitch,threadStarts:1,threadDepth:m.threadPitch*.4,threadFlankAngle:90,threadClearance:role==='bore'?m.threadClearance:0,threadAxialClearance:role==='bore'?Math.min(.1,m.threadPitch*.1):0,threadBoltClearance:0,threadHeadHeight:headHeight,threadHeadDiameter:m.screwDiameter*1.6,threadDrive:'none' as const,threadChamfer:role==='screw'?m.threadPitch*.35:0,threadChamferBottom:0,threadHeadChamfer:role==='screw'?.25:0,threadQuality:48};
 const footprint=threadNaturalFootprint(threadSettings(fields));
 return {id,name:role==='screw'?`Printed screw ${m.screwDiameter} × ${Number(length.toFixed(2))} mm, pitch ${m.threadPitch}`:'Matching threaded socket cutter',kind:'thread',color:'#555555',...fields,...footprint,height:length+(role==='screw'?headHeight:0),size:Math.max(footprint.width,footprint.depth),x:0,z:0,elevation:0,rotation:0};
}
