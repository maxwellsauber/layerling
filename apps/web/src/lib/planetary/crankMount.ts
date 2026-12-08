import type {ManifoldToplevel,Manifold} from 'manifold-3d';
import type {WorkplaneShape} from '@/types/layerling';
import {frameFastener} from '@/lib/displayFrame/fasteners';
import {threadNaturalFootprint,threadSettings} from '@/lib/threadGeometry';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
import {positionsShape} from '@/lib/terrain/manufacturing';
import {solvePlanetary,type PlanetaryState} from './model';
export const KIT_BASE=6,KIT_LIFT=4,KIT_DOCK=8,KIT_ARM=4;
export function kitPrimitive(kind:'box'|'cylinder',width:number,depth:number,height:number,x=0,z=0,elevation=0,sides=64):WorkplaneShape{
 return {id:'kit-tool',name:'Kit tool',kind,width,depth,height,x,z,elevation,sides,size:Math.max(width,depth),rotation:0,color:'#777777'};
}
export function kitHex(acrossFlats:number,height:number,elevation=0){const d=acrossFlats/Math.cos(Math.PI/6);return kitPrimitive('cylinder',d,d,height,0,0,elevation,6);}
export function kitFastener(id:string,diameter:number,length:number,headDiameter?:number):WorkplaneShape{
 const part=frameFastener({screwDiameter:diameter,threadPitch:diameter===6?2:1.2,threadClearance:.25},id,length);
 if(headDiameter){part.threadHeadDiameter=headDiameter;Object.assign(part,threadNaturalFootprint(threadSettings(part)));}
 return part;
}
/** Native thread cutter and screw share one mouth, hand, phase and pitch. */
export function kitBore(r:ManifoldToplevel,diameter:number,length:number,mouth:number,x=0,z=0){
 const cutter=frameFastener({screwDiameter:diameter,threadPitch:diameter===6?2:1.2,threadClearance:.25},'kit-bore',length,'bore');
 return mountObjectSolid({...cutter,x,z,elevation:mouth-length,rotationX:180},r);
}
export function kitMesh(body:Manifold,id:string,name:string,color='#777777'){
 const pieces=body.decompose();try{if(body.status()!=='NoError'||pieces.length!==1)throw Error(`${name}: expected one connected printable solid.`);}finally{pieces.forEach(p=>p.delete());}
 const mesh=body.getMesh(),positions=new Array<number>(mesh.triVerts.length*3);
 for(let i=0;i<mesh.triVerts.length;i++){const at=mesh.triVerts[i]*mesh.numProp;positions[i*3]=mesh.vertProperties[at];positions[i*3+1]=mesh.vertProperties[at+1];positions[i*3+2]=mesh.vertProperties[at+2];}
 return positionsShape(positions,id,name,color);
}
export function kitBody(r:ManifoldToplevel,parts:WorkplaneShape[],cuts:Manifold[]=[]):Manifold{
 let result:Manifold|undefined;
 try{
  for(const part of parts){const next=mountObjectSolid(part,r);if(!result)result=next;else{try{const joined=result.add(next);result.delete();result=joined;}finally{next.delete();}}}
  if(!result)throw Error('No kit geometry.');
  for(const cut of cuts){const next:Manifold=result!.subtract(cut);result!.delete();result=next;}
  return result!;
 }catch(e){result?.delete();throw e;}finally{cuts.forEach(c=>c.delete());}
}
/** A kit rotor keeps the existing gear body order and IDs; accessories stay separate. */
export function addCrankKitMounts(parts:WorkplaneShape[],s:PlanetaryState,r:ManifoldToplevel){
 if(!s.crank?.kit)return parts;
 if(s.outerStage||s.center!=='solid')throw Error('The assembled crank kit requires a single stage and solid center.');
 const q=solvePlanetary(s);if(q.module*(q.sun-2.5)/2<10)throw Error('Crank kit: increase sun size to leave a 2 mm wall around the keyed mount and cap.');
 const gap=s.crank.kit.radialClearance,R=s.diameter/2;
 const sun=kitBody(r,[parts[0]],[mountObjectSolid(kitHex(10+2*gap,s.height+2,-1),r)]);
 const cuts=[-6,6].map(z=>kitBore(r,6,12,12,R+6,z));
 const ring=kitBody(r,[parts[1],kitPrimitive('box',13.2,24,8,R+5.4)],cuts);
 try{return parts.map((p,i)=>i===0?kitMesh(sun,p.id,'Keyed stationary sun',p.color):i===1?kitMesh(ring,p.id,'Ring with removable crank dock',p.color):p);}finally{sun.delete();ring.delete();}
}
