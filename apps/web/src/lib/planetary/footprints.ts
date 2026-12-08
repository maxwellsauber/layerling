import {sideDriveInputAxis} from './sideDriveTransmission';
import {restoreGroupedChildren} from '@/lib/editorBooleans';
import {sideDriveMeasures,sideDriveGrip,sideDriveMechanism,type SideDriveState} from './sideDriveModel';
import {BufferGeometry,LineLoop,LineBasicMaterial,Vector3,Group,type Object3D} from 'three';
import type {WorkplaneShape} from '@/types/layerling';
import {meshForShape} from '@/lib/editorMeshCore';
import {involuteGearDiameter} from '@/lib/gearGeometry';
import {solvePlanetary,outerPlanetaryState,type PlanetaryState} from './model';
export type FootprintCircle={name:string;x:number;z:number;radius:number;color:number};
/** Non-pickable, projected viewport guides; never manufacturing geometry. */
export function createFootprints(circles:FootprintCircle[],parent?:Object3D){
 const group=new Group();group.name='Projected mechanism footprints';group.visible=false;
 for(const c of circles){
  const geometry=new BufferGeometry().setFromPoints(Array.from({length:128},(_,i)=>new Vector3(c.x+c.radius*Math.cos(i*2*Math.PI/128),.2,c.z+c.radius*Math.sin(i*2*Math.PI/128))));
  const line=new LineLoop(geometry,new LineBasicMaterial({color:c.color,transparent:true,opacity:.85,depthTest:false,depthWrite:false}));
  line.name=c.name;line.renderOrder=20;line.raycast=()=>{};group.add(line);
 }
 parent?.add(group);return group;
}
export function planetaryFootprintCircles(state:PlanetaryState,axis:[number,number],parts?:readonly WorkplaneShape[]):FootprintCircle[]{
 const stages=[{state,name:'Inner'},...(state.outerStage?[{state:outerPlanetaryState(state),name:'Outer'}]:[])];
 const nominal=stages.flatMap(({state:s,name})=>{
  const q=solvePlanetary(s),planetRadius=involuteGearDiameter(q.module,q.planet,s.profile)/2;
  const circle=(label:string,radius:number,color:number)=>({name:`${name} ${label}`,x:axis[0],z:axis[1],radius,color});
  return [circle('ring outside footprint',s.diameter/2,0x0098c7),circle('sun tooth footprint',involuteGearDiameter(q.module,q.sun,s.profile)/2,0x4c9b65),circle('planet sweep inner boundary',q.orbit-planetRadius,0xd97813),circle('planet sweep outer boundary',q.orbit+planetRadius,0xd97813)];
 });
 if(!parts||(!state.attachments?.length&&!state.crank))return nominal;
 const radial=(part:WorkplaneShape|undefined,x:number,z:number)=>{
  if(!part)return 0;let radius=0;for(const vertex of meshForShape(part).vertices)radius=Math.max(radius,Math.hypot(vertex[0]-x,vertex[2]-z));return radius;
 };
 const actual:FootprintCircle[]=[];
 for(const [stageIndex,{state:s,name}]of stages.entries()){
  const q=solvePlanetary(s),outer=stageIndex===1,sun=parts[outer?1:0],ring=parts[outer?state.planets+2:1],firstPlanet=outer?state.planets+3:2;
  const circle=(label:string,radius:number)=>actual.push({name:`${name} conservative ${label}`,x:axis[0],z:axis[1],radius,color:0x9b55c9});
  circle('sun/body radial bound',radial(sun,...axis));circle('ring/body radial bound',radial(ring,...axis));
  let radius=0;for(let i=0;i<s.planets;i++){const a=i*2*Math.PI/s.planets;radius=Math.max(radius,radial(parts[firstPlanet+i],axis[0]+q.orbit*Math.cos(a),axis[1]+q.orbit*Math.sin(a)));}
  circle('decorated planet sweep inner bound',Math.max(0,q.orbit-radius));circle('decorated planet sweep outer bound',q.orbit+radius);
 }
 return [...nominal,...actual];
}

/** Conservative radial sweep bounds from actual generated Cranky bodies, including connectors. */
export function sideDriveFootprintCircles(state:SideDriveState,axis:[number,number],parts?:readonly WorkplaneShape[]):FootprintCircle[]{
 const d=sideDriveMeasures(state),[x,z]=axis,circles:FootprintCircle[]=[
  {name:'Rotating ring footprint',x,z,radius:d.wheelPitch+state.module,color:0x0098c7},
  {name:'Input pinion footprint',x:x+d.axis,z,radius:Math.max(d.pinionPitch,state.concentric?d.innerPinionTeeth*state.module/2:0)+state.module,color:0xd97813},
  ...(!state.motor?[{name:'Crank and grip swept footprint',x:x+sideDriveInputAxis(state),z,radius:state.reach+sideDriveGrip(state).diameter/2,color:0xd97813}]:[])];
 if(!state.artwork?.length||!parts)return circles;
 const mechanism=parts.find(p=>p.sideDriveRole==='mechanism');if(!mechanism)return circles;
 const bodies=restoreGroupedChildren(mechanism),core=sideDriveMechanism(state),q=solvePlanetary(core);
 const radius=(p:WorkplaneShape,cx:number,cz:number)=>{let value=0;for(const v of meshForShape(p).vertices)value=Math.max(value,Math.hypot(v[0]-cx,v[2]-cz));return value;};
 const add=(name:string,value:number)=>circles.push({name,x,z,radius:value,color:0xbb65e4});
 const stage=(name:string,solution:ReturnType<typeof solvePlanetary>,count:number,ringIndex:number,planetStart:number)=>{
  if(bodies[ringIndex])add(`${name} ring and artwork radial bound`,radius(bodies[ringIndex],x,z));
  let size=0;for(let i=0;i<count;i++){const p=bodies[planetStart+i];if(p){const alpha=i*2*Math.PI/count;size=Math.max(size,radius(p,x+solution.orbit*Math.cos(alpha),z+solution.orbit*Math.sin(alpha)));}}
  add(`${name} decorated planet sweep inner bound`,Math.max(0,solution.orbit-size));add(`${name} decorated planet sweep outer bound`,solution.orbit+size);
 };
 stage('Inner',q,state.planets,1,2);
 if(state.concentric)stage('Outer',solvePlanetary(outerPlanetaryState(core)),state.outerPlanets,state.planets+2,state.planets+3);
 return circles;
}
