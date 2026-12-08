import {isFaceCam} from './camCartridge';
import {sideDriveMountCount,sideDrivePostCount,sideDriveStoryMeasures} from './sideDriveModel';
import type {WorkplaneShape} from '@/types/layerling';
/** Structural completeness only; does not certify arbitrary hand-edited geometry. */
export function sideDriveIsComplete(shape:WorkplaneShape){
 const state=shape.sideDrive,parts=shape.groupedShapes;if(!state||!parts)return false;
 const expected:Record<string,number>={mechanism:1,base:1,'bearing-cap':1,shaft:1,'sun-cap':1,'cap-bolt':2};
 if(state.crankArrangement==='under-base')Object.assign(expected,{'transfer-wheel':1,'transfer-wheel-bolt':1,'transfer-input':1,'transfer-idler-1':1,'transfer-idler-2':1,'transfer-idler-3':1,'transfer-cap':3,'transfer-support':1,'transfer-bolt':2});
 const cam=Boolean(state.upperStory?.cam&&state.upperStory.motion==='cam');
 if(cam&&state.layout==='print'){expected['upper-cam']=1;expected['upper-cam-bolt']=2;}
 if(state.upperStory?.wave&&state.upperStory.motion==='cam'){expected['upper-wave-arm']=1;expected['upper-wave-cap']=1;}
 if(state.upperStory&&state.layout==='print'){expected['upper-deck']=1;expected['upper-flange']=1;expected['upper-flange-bolt']=sideDriveStoryMeasures(state).count;expected['upper-deck-bolt']=sideDriveStoryMeasures(state).count;expected['upper-column']=sideDriveStoryMeasures(state).count;expected['upper-column-bolt']=2*sideDriveStoryMeasures(state).count;}
 if(state.upperStory&&state.upperStory.motion!=='none'){expected['upper-guide']=1;expected['upper-bolt']=2;expected['upper-slider']=1;if(!isFaceCam(state.upperStory.cam)||state.upperStory.motion!=='cam')expected['upper-cap']=state.upperStory.motion==='cam'?1:2;if(state.upperStory.motion==='slider-crank')expected['upper-rod']=1;}
 if(state.clicker){expected.clicker=1;expected['clicker-bolt']=2;}
 if(state.support==='printed'){expected['lower-bushing']=1;expected['upper-bushing']=1;}
 if(state.motor){expected.coupler=1;expected['motor-plate']=1;expected['motor-bolt']=2;expected['clamp-screw']=2;}
 else{expected.arm=1;expected['arm-nut']=1;expected.grip=1;expected['grip-cap']=1;}
 if(state.upperStory?.secondWave){expected['upper-second-wave-arm']=1;expected['upper-second-wave-cap']=1;}
 const postCount=sideDrivePostCount(state);if(state.layout==='print'&&postCount)expected['artwork-post']=postCount;
 const mountCount=sideDriveMountCount(state);if(state.layout==='print'&&mountCount){expected.artwork=mountCount;expected['artwork-screw']=mountCount;}
 const actual:Record<string,number>={};for(const part of parts){if(!part.sideDriveRole)return false;actual[part.sideDriveRole]=(actual[part.sideDriveRole]??0)+1;}
 if(Object.keys(actual).length!==Object.keys(expected).length||Object.entries(expected).some(([role,count])=>actual[role]!==count))return false;
 if(state.upperStory&&state.layout==='assembled'){let deck=0,bolts=0,puck=0,camBolts=0,columns=0,columnBolts=0,flange=0,flangeBolts=0;const visit=(p:WorkplaneShape)=>{if(p.sideDriveRole==='upper-flange')flange++;if(p.sideDriveRole==='upper-flange-bolt')flangeBolts++;if(p.sideDriveRole==='upper-column')columns++;if(p.sideDriveRole==='upper-column-bolt')columnBolts++;if(p.sideDriveRole==='upper-cam')puck++;if(p.sideDriveRole==='upper-cam-bolt')camBolts++;if(p.sideDriveRole==='upper-deck')deck++;if(p.sideDriveRole==='upper-deck-bolt')bolts++;p.groupedShapes?.forEach(visit);};parts.forEach(visit);if(flange!==1||flangeBolts!==sideDriveStoryMeasures(state).count||columns!==sideDriveStoryMeasures(state).count||columnBolts!==2*sideDriveStoryMeasures(state).count||deck!==1||bolts!==sideDriveStoryMeasures(state).count||puck!==(cam?1:0)||camBolts!==(cam?2:0))return false;}
 const mechanism=parts.find(p=>p.sideDriveRole==='mechanism');
 if(state.clicker&&mechanism?.groupedShapes?.filter(p=>p.sideDriveContactTrack).length!==1)return false;
 if(state.layout==='assembled'&&mountCount){const counts={artwork:0,'artwork-screw':0,'artwork-post':0};const visit=(p:WorkplaneShape)=>{if(p.sideDriveRole==='artwork'||p.sideDriveRole==='artwork-screw'||p.sideDriveRole==='artwork-post')counts[p.sideDriveRole]++;p.groupedShapes?.forEach(visit);};parts.forEach(visit);if(counts.artwork!==mountCount||counts['artwork-screw']!==mountCount||counts['artwork-post']!==postCount)return false;}
 return mechanism?.groupedShapes?.length===state.planets+2+(state.concentric?state.outerPlanets+1:0);
}
