import {planetaryFingerprint} from "./fingerprint";
import type {Manifold,ManifoldToplevel} from 'manifold-3d';
import type {WorkplaneShape} from '@/types/layerling';
import {copyMountObject,mountObjectSolid} from '@/lib/shadowbox/mountObject';
import {meshForShape} from '@/lib/editorMeshCore';
import {positionsShape} from '@/lib/terrain/manufacturing';
import type {PlanetaryAttachment,PlanetaryState,PlanetarySolution} from './model';
const sourceKeys=new WeakMap<WorkplaneShape,string>();
export function planetarySourceKey(shape:WorkplaneShape){
 const known=sourceKeys.get(shape);if(known)return known;
 // Original placement is excluded; copyMountObject uses centered, bottom-grounded production geometry.
 const {x,z,elevation,hidden,locked,name,id,...geometry}=shape;void x;void z;void elevation;void hidden;void locked;void name;void id;
 const key=planetaryFingerprint(geometry);sourceKeys.set(shape,key);return key;
}
export function containsPlanetary(source:WorkplaneShape):boolean{return Boolean(source.planetary||source.sideDrive||source.axialCartridge||source.groupedShapes?.some(containsPlanetary));}
export function makePlanetaryAttachment(source:WorkplaneShape,id:string):PlanetaryAttachment{
 if(containsPlanetary(source)||source.hole)throw Error('Choose a solid source outside this mechanism.');
 return {id,name:source.name,target:'sun',face:'front',operation:'union',sourceId:source.id,source:copyMountObject(source),sourceKey:planetarySourceKey(source),x:0,z:0,offset:0,rotation:0,scale:1};
}
export function refreshPlanetaryAttachments(s:PlanetaryState,sources:readonly WorkplaneShape[]):PlanetaryState{
 let changed=false;
 const attachments=s.attachments?.map(a=>{
  if(!a.sourceId)return a;
  const source=sources.find(p=>p.id===a.sourceId);
  if(!source){if(a.unresolved==='Source object is missing')return a;changed=true;return {...a,unresolved:'Source object is missing'};}
  if(containsPlanetary(source)){if(a.unresolved==='Planetary assemblies cannot reference one another')return a;changed=true;return {...a,unresolved:'Planetary assemblies cannot reference one another'};}
  const key=planetarySourceKey(source);if(key===a.sourceKey&&!a.unresolved)return a;
  if(key===a.sourceKey&&a.unresolved&&!['Source object is missing','Planetary assemblies cannot reference one another'].includes(a.unresolved))return a;
  changed=true;try{return {...a,source:copyMountObject(source),sourceKey:key,unresolved:undefined};}catch(error){return {...a,sourceKey:key,unresolved:error instanceof Error?error.message:String(error)};}
 });
 return changed?{...s,attachments,generatedFor:undefined}:s;
}
function solidPositions(body:Manifold){const mesh=body.getMesh();return Array.from(mesh.triVerts).flatMap(i=>Array.from(mesh.vertProperties.slice(i*mesh.numProp,i*mesh.numProp+3)));}
export function applyPlanetaryAttachments(parts:WorkplaneShape[],s:PlanetaryState,q:PlanetarySolution,r:ManifoldToplevel){
 if(!s.attachments?.length&&s.center!=='pinch')return parts;
 const bodies:(Manifold|undefined)[]=parts.map(()=>undefined),modified=new Set<number>();
 const body=(i:number)=>bodies[i]??(bodies[i]=mountObjectSolid(parts[i],r));
 try{
  if(s.center==='pinch'){modified.add(0);
   const radius=Math.min(8,q.module*(q.sun-2.5)/2-1.5),rise=s.pinchRise??1.5;
   // A gently tapered top pad, supported by the solid sun; rear face stays flat on the bed.
   const raw=r.Manifold.cylinder(rise+.15,radius,radius-.6,64),turned=raw.rotate([-90,0,0]),pad=turned.translate([0,s.height-.15,0]);
   try{const joined=body(0).add(pad);body(0).delete();bodies[0]=joined;}finally{raw.delete();turned.delete();pad.delete();}
  }
  for(const a of s.attachments??[]){
   if(a.unresolved)throw Error(`${a.name}: ${a.unresolved}. Restore or detach the source.`);
   const targets=a.target==='all-planets'?Array.from({length:s.planets},(_,i)=>i+2):[a.target==='sun'?0:a.target==='ring'?1:Number(a.target.slice(7))+1];
   if(targets.some(i=>!Number.isInteger(i)||i<0||i>=parts.length))throw Error(`${a.name}: target ${a.target} is unresolved. Change the target or restore the planet count.`);
   if(a.operation==='separate')throw Error('Separate ornaments need a physical connector; choose union or subtraction for now.');
   for(const index of targets){
    const alpha=(index-2)*2*Math.PI/s.planets,x=index<2?0:q.orbit*Math.cos(alpha),z=index<2?0:q.orbit*Math.sin(alpha);
    const raw=mountObjectSolid(a.source,r),scaled=raw.scale(a.scale),turned=scaled.rotate([0,a.rotation,0]);
    const attachmentHeight=a.source.height*a.scale;
    const y=a.face==='front'?s.height+a.offset-(a.operation==='union'?.2:attachmentHeight):a.face==='back'?-attachmentHeight-a.offset+(a.operation==='union'?.2:attachmentHeight):s.height/2-attachmentHeight/2+a.offset;
    const positioned=turned.translate([x+a.x,y,z+a.z]);
    try{
     const next=a.operation==='union'?body(index).add(positioned):body(index).subtract(positioned);
     try{const pieces=next.decompose();try{if(next.isEmpty()||next.status()!=='NoError'||pieces.length!==1)throw Error(`${a.name}: attachment must overlap its target and leave one connected printable body.`);}finally{pieces.forEach(p=>p.delete());}}
     catch(error){next.delete();throw error;}
     body(index).delete();bodies[index]=next;modified.add(index);
    }finally{raw.delete();scaled.delete();turned.delete();positioned.delete();}
   }
  }
  // Static collisions are rejected. Swept collision inspection is a separate explicitly sampled check.
  for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){
   if(!modified.has(i)&&!modified.has(j))continue;
   const a=body(i).boundingBox(),b=body(j).boundingBox();if(a.max.some((v,k)=>v<=b.min[k])||b.max.some((v,k)=>v<=a.min[k]))continue;
   const overlap=body(i).intersect(body(j));try{if(overlap.volume()>.005)throw Error(`Attachments collide between ${parts[i].name} and ${parts[j].name}. Move or resize the artwork.`);}finally{overlap.delete();}
  }
  return bodies.map((b,i)=>modified.has(i)?positionsShape(solidPositions(b!),parts[i].id,parts[i].name,parts[i].color):parts[i]);
 }finally{bodies.forEach(b=>b?.delete());}
}
