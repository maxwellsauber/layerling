import type {ManifoldToplevel} from 'manifold-3d';
import type {WorkplaneShape} from '@/types/layerling';
import {threadNaturalFootprint,threadSettings} from '@/lib/threadGeometry';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
import {bundleAtDatums as bundle} from './placement';
import {applyPlanetaryAttachments} from './attachments';
import {kitPrimitive,kitHex,kitBody,kitMesh,kitBore,kitFastener} from './crankMount';
import {solvePlanetary,outerPlanetaryState,defaultPlanetary} from './model';
import {sideDriveMechanism,sideDriveMeasures,type SideDriveState,type SideDriveArtwork} from './sideDriveModel';
/** One keyed, cross-screw retained connector. Dimensions are fixed so ornaments interchange. */
export function makeSideDriveMount(part:WorkplaneShape,a:SideDriveArtwork,x:number,z:number,face:number,r:ManifoldToplevel,id:string,detachable=false){
 const gap=a.connector!.clearance,postTop=face+7,capBottom=face+.25,capTop=face+9.25,level=face+4;
 const post={...kitHex(8,7.2,face-.2),x,z};
 // Shared native thread mouth at x+8; receiver spans cap wall and keyed post.
 const cutter=kitBore(r,4,5.5,8),turned=cutter.rotate([0,0,-90]),receiver=turned.translate([x,level,z]);cutter.delete();turned.delete();
 let mounted:WorkplaneShape,detachablePost:WorkplaneShape|undefined;
 if(detachable){
  const screw=kitFastener(`${id}-keyed-post`,4,6,8);screw.threadHeadHeight=7;screw.threadHeadDiameter=4;screw.height=13;Object.assign(screw,threadNaturalFootprint(threadSettings(screw)),{rotationX:180,x,z,elevation:face-6});
  const postBody=kitBody(r,[screw,{...kitHex(8,7,face),x,z}],[receiver]);try{detachablePost={...kitMesh(postBody,screw.id,'Screw-in keyed artwork post',part.color),sideDriveRole:'artwork-post'};}finally{postBody.delete();}
  const gear=kitBody(r,[part],[kitBore(r,4,6.3,face,x,z)]);try{mounted=kitMesh(gear,part.id,part.name,part.color);}finally{gear.delete();}
 }else{const postBody=kitBody(r,[part,post],[receiver]);try{mounted=kitMesh(postBody,part.id,part.name,part.color);}finally{postBody.delete();}}

 const socket={...kitHex(8+2*gap,postTop-capBottom+1,capBottom-1),x,z};
 const capCutter=kitBore(r,4,5.5,8),capTurned=capCutter.rotate([0,0,-90]),capReceiver=capTurned.translate([x,level,z]);capCutter.delete();capTurned.delete();
 const capBody=kitBody(r,[kitPrimitive('cylinder',16,16,9,x,z,capBottom)],[mountObjectSolid(socket,r),capReceiver]);let cap:WorkplaneShape;
 try{cap=kitMesh(capBody,`${id}-artwork`,'Removable artwork with keyed socket',a.source.color);}finally{capBody.delete();}
 const proxy={...defaultPlanetary(),height:capTop,attachments:[{...a,target:'sun' as const,operation:'union' as const,x,z,offset:0,connector:undefined}]};
 cap=applyPlanetaryAttachments([cap],proxy,solvePlanetary(defaultPlanetary()),r)[0];
 const bolt=kitFastener(`${id}-artwork-screw`,4,5.2);Object.assign(bolt,{rotationX:180,rotationZ:90,x:x+8-bolt.height/2+(bolt.threadHeadHeight??2.4),z,elevation:level-bolt.height/2});
 cap={...cap,sideDriveRole:'artwork'};bolt.sideDriveRole='artwork-screw';
 return {mounted,cap,bolt,post:detachablePost};
}
export function mountSideDriveArtwork(parts:WorkplaneShape[],base:WorkplaneShape,s:SideDriveState,r:ManifoldToplevel,id:string){
 const extras:WorkplaneShape[]=[],core=sideDriveMechanism(s),q=solvePlanetary(core),outer=s.concentric?solvePlanetary(outerPlanetaryState(core)):undefined;
 const occupied=new Set<number>();let nextBase=base;
 for(const a of s.artwork??[]){if(!a.connector||a.target==='centerpiece'||a.target.startsWith('upper-'))continue;
  const outerTarget=a.target.startsWith('outer-')||a.target==='all-outer-planets',count=outerTarget?s.outerPlanets:s.planets,solution=outerTarget?outer!:q;
  const ordinals=a.target==='base'?[-1]:a.target==='all-planets'||a.target==='all-outer-planets'?Array.from({length:count},(_,i)=>i):[Number(a.target.replace(/^(outer-)?planet-/,''))-1];
  for(const ordinal of ordinals){
   const index=ordinal<0?-1:outerTarget?s.planets+3+ordinal:2+ordinal;
   if(occupied.has(index))throw Error('Only one removable artwork mount per component.');occupied.add(index);
   if(index>=0&&solution.module*(solution.planet-2.5)/2<5)throw Error('Removable artwork needs at least a 5 mm planet root radius. Increase planet size.');
   const angle=ordinal*2*Math.PI/count,x=ordinal<0?a.x:solution.orbit*Math.cos(angle)+a.x,z=ordinal<0?a.z:solution.orbit*Math.sin(angle)+a.z;
   if(index>=0&&Math.hypot(a.x,a.z)+8/Math.sqrt(3)>solution.module*(solution.planet-2.5)/2-.2)throw Error('Keep the keyed post inside the planet root face. Reduce the local artwork offset.');
   const face=index<0?6:s.height,{mounted,cap,bolt,post}=makeSideDriveMount(index<0?nextBase:parts[index],a,x,z,face,r,`${id}-${a.id}-${ordinal}`,Boolean(s.concentric&&s.upperStory&&index>=0));
   cap.sideDriveAttachmentKey=`${a.id}:${ordinal}`;bolt.sideDriveAttachmentKey=`${a.id}:${ordinal}`;
   if(post)post.sideDriveAttachmentKey=`${a.id}:${ordinal}`;
   if(s.layout==='assembled'){
    const assembled=bundle([{...mounted,id:`${mounted.id}-body`},cap,bolt,...(post?[post]:[])],mounted.id,mounted.name);
    if(index<0)nextBase=assembled;else parts[index]=assembled;
   }else{if(index<0)nextBase=mounted;else parts[index]=mounted;if(index>=0){cap.elevation=(cap.elevation??0)+sideDriveMeasures(s).bottom;bolt.elevation=(bolt.elevation??0)+sideDriveMeasures(s).bottom;}if(post&&index>=0)post.elevation=(post.elevation??0)+sideDriveMeasures(s).bottom;extras.push(cap,bolt,...(post?[post]:[]));}
  }
 }
 return {parts,base:nextBase,extras};
}
