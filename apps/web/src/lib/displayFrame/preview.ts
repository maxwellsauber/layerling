import { Vector3 } from 'three';
import { quaternionForShape } from '@/lib/geometryRotation';
import { bundle } from '@/lib/terrain/manufacturing';
import type { WorkplaneShape } from '@/types/layerling';
export type DisplayFramePreviewLayout={positions:{x:number;z:number;elevation:number;rotation?:number;rotationX?:number;rotationZ?:number}[];width:number;depth:number;height:number;offsetX:number;offsetZ:number};
/** Inspection transforms only: canonical manufacturing geometry stays in the generator result. */
export function displayFramePreview(shape:WorkplaneShape):WorkplaneShape{
 const state=shape.displayFrame,parts=shape.groupedShapes;
 if(!state||!parts?.length)return shape;
 const old=shape.displayFramePreviewLayout;
 const layout:DisplayFramePreviewLayout=old??{positions:parts.map(p=>({x:p.x,z:p.z,elevation:p.elevation??0,rotation:p.rotation,rotationX:p.rotationX,rotationZ:p.rotationZ})),width:shape.groupedBaseWidth??shape.width,depth:shape.groupedBaseDepth??shape.depth,height:shape.groupedBaseHeight??shape.height,offsetX:0,offsetZ:0};
 if(layout.positions.length!==parts.length)throw Error('Frame parts changed. Regenerate before changing the inspection view.');
 const gap=Math.max(20,Math.min(layout.width,layout.depth)*.12),screwIndices=parts.flatMap((p,i)=>p.kind==='thread'&&p.threadRole==='screw'&&p.id.includes('-assembled-screw-')?[i]:[]);
 const children=parts.map((part,i)=>{
  const base=layout.positions[i],p={...part,...base};
  const screwIndex=screwIndices.indexOf(i);
  if(screwIndex>=0&&(state.showLooseScrews??true)){
   const maxWidth=Math.max(...screwIndices.map(j=>parts[j].width)),spacing=maxWidth+8;
   return {...p,x:(screwIndex%2===0?-1:1)*(layout.width/2+gap+maxWidth/2),z:(Math.floor(screwIndex/2)-(Math.ceil(screwIndices.length/2)-1)/2)*spacing,elevation:0,rotationX:0,rotationZ:0,rotation:0};
  }
  if(!state.exploded)return p;
  if(part.name.startsWith('Acrylic cover'))p.elevation+=gap*4;
  else if(part.name==='Backing board')return p;
  else if(part.name.includes(' rail ')){
   if(part.name.startsWith('North'))p.z-=gap;
   else if(part.name.startsWith('South'))p.z+=gap;
   else if(part.name.startsWith('East'))p.x+=gap;
   else p.x-=gap;
  }else if(part.name.includes(' corner block (')){p.x+=Math.sign(base.x)*gap;p.z+=Math.sign(base.z)*gap;}else if(part.name.endsWith(' clip')){p.x+=Math.sign(base.x)*gap*1.8;p.z+=Math.sign(base.z)*gap*1.8;p.elevation+=gap*.5;}
  else if(part.name==='Folding easel leg'){p.z+=layout.depth*.8;p.elevation+=gap;}
  else if(part.name.startsWith('Easel hinge pin')){p.x+=Math.sign(base.x)*gap;p.z+=layout.depth*.8;p.elevation+=gap;}
  else if(part.name.startsWith('Retaining tab'))p.elevation+=gap*2;
  else if(screwIndex>=0)p.elevation+=gap*3;
  else p.elevation+=gap*1.5;
  return p;
 });
 const built=bundle(children,shape.id,shape.name);
 const scaleX=shape.width/(shape.groupedBaseWidth??shape.width),scaleZ=shape.depth/(shape.groupedBaseDepth??shape.depth),scaleY=shape.height/(shape.groupedBaseHeight??shape.height);
 const delta=new Vector3((built.x-layout.offsetX)*scaleX,(built.height-(shape.groupedBaseHeight??shape.height))*scaleY/2,(built.z-layout.offsetZ)*scaleZ).applyQuaternion(quaternionForShape(shape));
 const height=built.height*scaleY;
 return {...shape,...built,width:built.width*scaleX,depth:built.depth*scaleZ,height,size:Math.max(built.width*scaleX,built.depth*scaleZ),x:shape.x+delta.x,z:shape.z+delta.z,elevation:(shape.elevation??0)+shape.height/2+delta.y-height/2,rotation:shape.rotation,rotationX:shape.rotationX,rotationZ:shape.rotationZ,displayFramePreviewLayout:{...layout,offsetX:built.x,offsetZ:built.z}};
}

/** Recover the assembled anchor before regenerating an inspected/rotated frame. */
export function displayFrameAssemblyPose(shape:WorkplaneShape){
 const layout=shape.displayFramePreviewLayout;
 if(!layout)return {x:shape.x,z:shape.z,elevation:shape.elevation??0,rotation:shape.rotation,rotationX:shape.rotationX,rotationZ:shape.rotationZ};
 const sx=shape.width/(shape.groupedBaseWidth??shape.width),sz=shape.depth/(shape.groupedBaseDepth??shape.depth),sy=shape.height/(shape.groupedBaseHeight??shape.height);
 const h=layout.height*sy,delta=new Vector3(-layout.offsetX*sx,(layout.height-(shape.groupedBaseHeight??shape.height))*sy/2,-layout.offsetZ*sz).applyQuaternion(quaternionForShape(shape));
 return {x:shape.x+delta.x,z:shape.z+delta.z,elevation:(shape.elevation??0)+shape.height/2+delta.y-h/2,rotation:shape.rotation,rotationX:shape.rotationX,rotationZ:shape.rotationZ};
}
