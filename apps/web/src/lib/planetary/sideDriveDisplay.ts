import type {ManifoldToplevel} from 'manifold-3d';
import type {WorkplaneShape} from '@/types/layerling';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
import {kitPrimitive,kitBody,kitMesh} from './crankMount';
import {sideDriveMeasures,type SideDriveState} from './sideDriveModel';
/** Fixed rear panel, tied into the existing base with a broad landing and two ribs. */
export function addSideDriveDisplay(base:WorkplaneShape,s:SideDriveState,r:ManifoldToplevel){
 if(!s.display)return base;
 const {width,height,thickness}=s.display,R=sideDriveMeasures(s).R,z=-(R+(s.upperStory?20:12));
 const pieces=[base,kitPrimitive('box',width,18,6,0,-(R+8)),kitPrimitive('box',width,thickness,height,0,z,5.9),...[-1,1].map(sign=>kitPrimitive('box',8,12,16,sign*(width/2-6),z,0))];
 const holes=[-1,1].flatMap(sign=>[18,height-8].map(y=>mountObjectSolid({...kitPrimitive('cylinder',4.5,4.5,thickness+4,sign*(width/2-12),z,6+y-(thickness+4)/2),rotationX:90},r)));
 const body=kitBody(r,pieces,holes);try{return kitMesh(body,base.id,'Fixed base with stationary display backdrop',base.color);}finally{body.delete();}
}
