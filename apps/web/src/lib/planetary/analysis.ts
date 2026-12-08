import {planetaryMotionCycle,motionSampleTurns,type PlanetaryDrive} from './motionCycle';
import type {WorkplaneShape} from '@/types/layerling';
import type {ManifoldToplevel,Manifold} from 'manifold-3d';
import {meshForShape} from '@/lib/editorMeshCore';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
import {planetaryMotion,planetaryStageMotion,outerPlanetaryState,solvePlanetary} from './model';
/** Shared sampled axial translation probe; never a measured free-play result. */
export function probeAxialTranslation(body:Manifold,neighbors:readonly Manifold[],distances:readonly number[]){
 if(!distances.length||distances.length>32||distances.some(d=>!Number.isFinite(d)||d<0))throw Error('Choose 1–32 nonnegative axial probe distances.');
 return ([-1,1] as const).map(direction=>{
  const probes=distances.map(distance=>{
   const moved=body.translate([0,direction*distance,0]);
   try{let overlapVolume=0;for(const neighbor of neighbors){const overlap=moved.intersect(neighbor);try{overlapVolume+=overlap.volume();}finally{overlap.delete();}}return {distance,overlapVolume,blocked:overlapVolume>.005};}finally{moved.delete();}
  });
  return {direction,probes,firstBlocked:probes.find(p=>p.blocked)?.distance??null};
 });
}
/** Straight axial displacement at the manufacturing pose; no tilt or escape proof. */
export function inspectPlanetaryAxial(shape:WorkplaneShape,r:ManifoldToplevel){
 if(!shape.planetary||!shape.groupedShapes?.length)throw Error('Generate a planetary mechanism first.');
 const state=shape.planetary,parts=shape.groupedShapes,bodies=parts.map(p=>mountObjectSolid(p,r));
 const outerStart=state.planets+2,distances=[0,.1,.25,.5,1,2];
 try{
  const planets=parts.flatMap((part,index)=>{
   const inner=index>=2&&index<outerStart,outer=Boolean(state.outerStage)&&index>outerStart;if(!inner&&!outer)return [];
   return [{id:part.id,name:part.name,directions:probeAxialTranslation(bodies[index],(outer?[1,outerStart]:[0,1]).map(i=>bodies[i]),distances)}];
  });
  return {planets,distances,scope:'Manufacturing pose only; straight axial offsets against each stage’s sun and ring. First blocked sample is not measured free play. No tilt, full escape path or physical retention proof.'};
 }finally{bodies.forEach(b=>b.delete());}
}
/** Uniform CAD-solid estimates, not slicer mass or a spin-duration prediction. */
export function planetaryMass(shape:WorkplaneShape,density=1.24){
 if(!shape.planetary||!shape.groupedShapes?.length||!Number.isFinite(density)||density<.1||density>10)throw Error('Choose a generated mechanism and material density (0.1–10 g/cm³).');
 const q=solvePlanetary(shape.planetary),speed=planetaryMotion(q,1),axis=shape.planetaryAxis??[0,0];
 const outerState=shape.planetary.outerStage?outerPlanetaryState(shape.planetary):undefined,outerQ=outerState?solvePlanetary(outerState):undefined,outerSpeed=outerQ?planetaryStageMotion(outerQ,1,0):undefined,outerStart=shape.planetary.planets+2;
 const components=shape.groupedShapes.map((part,index)=>{
  const mesh=meshForShape(part);let volume=0,mx=0,my=0,mz=0,iY=0;
  for(const f of mesh.faces){
   const [a,b,c]=f.map(i=>mesh.vertices[i]);
   const v=(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;
   volume+=v;mx+=v*(a[0]+b[0]+c[0])/4;my+=v*(a[1]+b[1]+c[1])/4;mz+=v*(a[2]+b[2]+c[2])/4;
   for(const k of [0,2])iY+=v*(a[k]**2+b[k]**2+c[k]**2+a[k]*b[k]+a[k]*c[k]+b[k]*c[k])/10;
  }
  if(Math.abs(volume)<1e-9)throw Error(`${part.name}: mass needs a closed solid.`);
  const x=mx/volume,y=my/volume,z=mz/volume,mass=Math.abs(volume)*density/1000;
  const inertia=Math.max(0,Math.abs(iY/volume)-x*x-z*z)*mass;
  const outer=outerQ&&index>=outerStart,partQ=outer?outerQ:q,partSpeed=outer?outerSpeed!:speed,ordinal=outer?index-outerStart-1:index-2,count=outer?outerState!.planets:shape.planetary!.planets;
  const alpha=ordinal*2*Math.PI/count,ox=partQ.orbit*Math.cos(alpha)+axis[0],oz=partQ.orbit*Math.sin(alpha)+axis[1];
  const reflected=index===0||outer&&index===outerStart?0:index===1?inertia+mass*((x-axis[0])**2+(z-axis[1])**2):inertia*partSpeed.planet**2+mass*((partSpeed.carrier*(ox-axis[0])+partSpeed.planet*(x-ox))**2+(partSpeed.carrier*(oz-axis[1])+partSpeed.planet*(z-oz))**2);
  return {name:part.name,volume:Math.abs(volume),mass,center:[x,y,z],inertia,reflected};
 });
 const mass=components.reduce((v,p)=>v+p.mass,0),center=[0,1,2].map(k=>components.reduce((v,p)=>v+p.center[k]*p.mass,0)/mass);
 return {components,mass,volume:components.reduce((v,p)=>v+p.volume,0),center,imbalance:Math.hypot(center[0]-axis[0],center[2]-axis[1]),reflectedInertia:components.reduce((v,p)=>v+p.reflected,0),density};
}
export type PlanetaryMotionCheckResult={samples:number;ringTurns:number;collisions:{sample:number;a:string;b:string;volume:number}[];scope:string;inputTurns?:number;repeatInputTurns?:number;drive?:PlanetaryDrive|'side-input'};
export type PlanetaryMotionCheckOptions={drive?:PlanetaryDrive;cycle?:'revolution'|'repeat';samples?:number};
/** Sampled selected-input trajectory; independent unused inputs are held fixed. */
export function inspectPlanetaryMotion(shape:WorkplaneShape,r:ManifoldToplevel,samples=16,options:PlanetaryMotionCheckOptions={}):PlanetaryMotionCheckResult{
 if(!shape.planetary||!shape.groupedShapes?.length)throw Error('Generate a planetary mechanism first.');
 const q=solvePlanetary(shape.planetary),axis=shape.planetaryAxis??[0,0];
 const outerState=shape.planetary.outerStage?outerPlanetaryState(shape.planetary):undefined,outerQ=outerState?solvePlanetary(outerState):undefined,outerStart=shape.planetary.planets+2;
 const drive=options.drive??(outerQ&&shape.planetary.crank?'outer-ring':'ring');
 const repeat=planetaryMotionCycle(shape.planetary,drive),turns=options.cycle==='repeat'?repeat:1;
 const count=options.samples??samples;if(!Number.isInteger(count)||count<1||count>256)throw Error('Choose 1–256 motion samples.');
 if(options.cycle!==undefined&&!['revolution','repeat'].includes(options.cycle))throw Error('Unsupported motion inspection cycle.');
 const bodies=shape.groupedShapes.map(p=>mountObjectSolid(p,r));
 const collisions:{sample:number;a:string;b:string;volume:number}[]=[];
 try{
  for(let sample=0;sample<count;sample++){
   const angle=motionSampleTurns(sample,count,turns)*2*Math.PI;
   const motion=planetaryStageMotion(q,drive==='sun'?angle:0,drive==='ring'?angle:0),outerMotion=outerQ?planetaryStageMotion(outerQ,motion.ring,drive==='outer-ring'?angle:0):undefined,posed=bodies.map((body,i)=>{
    if(i===0||i===1||outerQ&&i===outerStart){const centered=body.translate([-axis[0],0,-axis[1]]),turned=centered.rotate([0,-(i===0?motion.sun:i===1?motion.ring:outerMotion!.ring)*180/Math.PI,0]);try{return turned.translate([axis[0],0,axis[1]]);}finally{centered.delete();turned.delete();}}
    const outer=outerQ&&i>outerStart,partQ=outer?outerQ:q,partMotion=outer?outerMotion!:motion,count=outer?outerState!.planets:shape.planetary!.planets;
    const a=(outer?i-outerStart-1:i-2)*2*Math.PI/count,x=partQ.orbit*Math.cos(a)+axis[0],z=partQ.orbit*Math.sin(a)+axis[1];
    const centered=body.translate([-x,0,-z]),turned=centered.rotate([0,-partMotion.planet*180/Math.PI,0]);
    try{return turned.translate([partQ.orbit*Math.cos(a+partMotion.carrier)+axis[0],0,partQ.orbit*Math.sin(a+partMotion.carrier)+axis[1]]);}finally{centered.delete();turned.delete();}
   });
   try{for(let i=0;i<posed.length;i++)for(let j=i+1;j<posed.length;j++){
    const a=posed[i].boundingBox(),b=posed[j].boundingBox();if(a.max.some((v,k)=>v<=b.min[k])||b.max.some((v,k)=>v<=a.min[k]))continue;
    const overlap=posed[i].intersect(posed[j]);try{if(overlap.volume()>.005)collisions.push({sample,a:shape.groupedShapes[i].name,b:shape.groupedShapes[j].name,volume:overlap.volume()});}finally{overlap.delete();}
   }}finally{posed.forEach(p=>p.delete());}
  }
  return {samples:count,ringTurns:drive==='ring'?turns:0,inputTurns:turns,repeatInputTurns:repeat,drive,collisions,scope:`${count} ${turns===1?'evenly spaced':'distributed'} poses over ${turns} ${drive} input turn${turns===1?'':'s'}; ${options.cycle==='repeat'?'full integer-orientation repeat interval':'one input revolution'}. ${drive==='sun'?'Inner ring fixed':drive==='outer-ring'?'Intermediate ring and inner sun fixed':'Inner sun fixed'}${outerQ&&drive!=='outer-ring'?'; outer ring held fixed':''}. Sampled, not continuous or exhaustive; narrow collision windows and other independent-input combinations may be missed.`};
 }finally{bodies.forEach(p=>p.delete());}
}
