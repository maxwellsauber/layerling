import type {SideDriveState,SideDriveArtwork} from './sideDriveModel';
import type {WorkplaneShape} from '@/types/layerling';
import {sasquatchIllustration} from './sasquatchSources';
import {makePlanetaryAttachment} from './attachments';
import {kitPrimitive} from './crankMount';
export const FOREST_SCENERY_IDS=['forest-backdrop-mountains','forest-backdrop-pine-left','forest-backdrop-pine-right','forest-backdrop-title'];
/** Add scenery snapshots through the existing artwork recipe; keep user sources/attachments intact. */
export function withForestScenery(s:SideDriveState):SideDriveState{
 const diameter=s.concentric?s.outerDiameter:s.diameter,z=-(diameter/2+12)+2.5,width=Math.min(220,diameter+40),span=Math.min(70,width/2-20);
 const mountains={...sasquatchIllustration('mountains',width-24,1.6,'forest-mountains'),rotationX:90,color:'#93a5b1'};
 const pine={...sasquatchIllustration('pine',18,1.6,'forest-backdrop-pine'),rotationX:90,color:'#336c4c'};
 const title:WorkplaneShape={...kitPrimitive('box',width-20,8,1.5),kind:'text',text:'APPLIED SASQUATCH FORESTRY',font:'Sans',rotationX:90,id:'forest-title',name:'Applied Sasquatch Forestry title',color:'#eeeeee'};
 const attach=(source:WorkplaneShape,id:string,x:number,offset:number):SideDriveArtwork=>({...makePlanetaryAttachment(source,id),sourceId:undefined,sourceKey:undefined,target:'backdrop',x,z:0,offset});
 const additions=[attach(mountains,FOREST_SCENERY_IDS[0],0,30),attach(pine,FOREST_SCENERY_IDS[1],-span,6),attach(pine,FOREST_SCENERY_IDS[2],span,6),attach(title,FOREST_SCENERY_IDS[3],0,82)];
 const artwork=[...(s.artwork??[]),...additions.filter(a=>!s.artwork?.some(old=>old.id===a.id))];
 if(artwork.length>24)throw Error('Make room for four backdrop artwork attachments (24 maximum).');
 return {...s,generatedFor:undefined,display:{width:Math.max(s.display?.width??0,width),height:Math.max(s.display?.height??0,100),thickness:s.display?.thickness??4},artwork};
}
