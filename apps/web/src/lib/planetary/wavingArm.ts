import type {ManifoldToplevel,Manifold} from 'manifold-3d';
import type {WorkplaneShape} from '@/types/layerling';
import {kitPrimitive as p,kitBody,kitMesh,kitBore,kitFastener} from './crankMount';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
import type {PlanetaryAttachment} from './model';
export function wavingArmAngle(slider:number){return Math.atan2(slider,20);}
/** A positively driven slotted rocker: the slider pin follows a radial slot below a fixed pivot. */
export function wavingArm(guide:WorkplaneShape,slider:WorkplaneShape,deck:number,neutralSlider:number,art:Pick<PlanetaryAttachment,'source'|'scale'|'rotation'|'name'|'unresolved'>|undefined,r:ManifoldToplevel,id:string,lift=0){
 if(art?.unresolved)throw Error(`${art.name}: ${art.unresolved}. Restore the source or make it independent.`);
 const x=8,y=deck+44,z=23.75;
 const across=(diameter:number,length:number,cx:number,cy:number,cz:number)=>({...p('cylinder',diameter,diameter,length,cx,cz,cy-length/2),rotationX:90});
 const turn=(raw:Manifold)=>{const t=raw.rotate([90,0,0]),v=t.translate([0,y,0]);raw.delete();t.delete();return v;};
 const frame=[guide,p('box',4,6,45-lift,24,20,deck+1+lift),p('box',22,4,4,16,20,y-2),across(14,4,x,y,20),across(6,3.7,x,y,23.65)];
 if(art){frame.push(p('box',22,4,2,0,19,y-8));const raw=mountObjectSolid(art.source,r),scaled=raw.scale(art.scale),posed=scaled.rotate([0,art.rotation,0]),placed=posed.translate([-3,y-8,17.5]);try{frame.push(kitMesh(placed,`${id}-fixed-wave-art`,art.name,art.source.color));}finally{raw.delete();scaled.delete();posed.delete();placed.delete();}}
 const fixed=kitBody(r,frame,[turn(kitBore(r,3,5.5,25.5,x))]);
 let fixedGuide:WorkplaneShape;try{fixedGuide=kitMesh(fixed,guide.id,'Fixed guide, Sasquatch and waving-arm pivot',guide.color);}finally{fixed.delete();}
 const pinX=neutralSlider+8,pin=kitBody(r,[slider,across(4,18,pinX,deck+24,16.5)]);
 let drivenSlider:WorkplaneShape;try{drivenSlider=kitMesh(pin,slider.id,'Guided slider with waving-arm drive pin',slider.color);}finally{pin.delete();}
 const armParts=[p('box',8,3,33,x,z,y-29),across(12,3,x,y,z),p('box',4,3,11,x,z,y+2),across(6,3,x,y+13,z),...[-2,0,2].map((dx,i)=>p('box',1.3,3,i===1?5:4,x+dx,z,y+14))];
 const cuts=[mountObjectSolid(across(6.5,5,x,y,z),r),mountObjectSolid(p('box',4.6,5,8,x,z,y-24),r),...[-24,-16].map(d=>mountObjectSolid(across(4.6,5,x,y+d,z),r))];
 const armBody=kitBody(r,armParts,cuts),centered=armBody.translate([-x,-y,0]),rotated=centered.rotate([0,0,wavingArmAngle(neutralSlider)*180/Math.PI]),posed=rotated.translate([x,y,0]);
 let arm:WorkplaneShape;try{arm=kitMesh(posed,`${id}-waving-arm`,'Slotted waving hand and rocker','#805638');}finally{armBody.delete();centered.delete();rotated.delete();posed.delete();}
 const screw={...kitFastener(`${id}-wave-cap`,3,5.3,10),x,rotationX:180,elevation:25.5-5.3};
 const capBody=turn(mountObjectSolid(screw,r));let cap:WorkplaneShape;try{cap=kitMesh(capBody,screw.id,'Waving-arm journal retaining cap','#555555');}finally{capBody.delete();}
 return {guide:fixedGuide,slider:drivenSlider,arm,cap};
}

/** Second rocker shares the carriage. Above/below-pivot drive gives real 180° opposition. */
export function secondWavingArm(guide:WorkplaneShape,slider:WorkplaneShape,deck:number,neutral:number,art:Parameters<typeof wavingArm>[4],opposed:boolean,r:ManifoldToplevel,id:string,lift=0){
 if(art?.unresolved)throw Error(`${art.name}: ${art.unresolved}.`);
 const x=-40,y=deck+44,z=23.75,sign=opposed?1:-1,pinY=y+sign*20;
 const across=(diameter:number,length:number,cx:number,cy:number,cz:number)=>({...p('cylinder',diameter,diameter,length,cx,cz,cy-length/2),rotationX:90});
 const turn=(raw:Manifold)=>{const a=raw.rotate([90,0,0]),b=a.translate([0,y,0]);raw.delete();a.delete();return b;};
 const frame=[guide,p('box',4,6,45-lift,-24,20,deck+1+lift),p('box',22,4,4,-32,20,y-2),across(14,4,x,y,20),across(6,3.7,x,y,23.65)];
 if(art){frame.push(p('box',22,4,2,-48,19,y-8));const raw=mountObjectSolid(art.source,r),scaled=raw.scale(art.scale),rot=scaled.rotate([0,art.rotation,0]),body=rot.translate([-51,y-8,17.5]);try{frame.push(kitMesh(body,`${id}-second-figure`,art.name,art.source.color));}finally{raw.delete();scaled.delete();rot.delete();body.delete();}}
 const fixed=kitBody(r,frame,[turn(kitBore(r,3,5.5,25.5,x))]);let fixedGuide:WorkplaneShape;try{fixedGuide=kitMesh(fixed,guide.id,'Fixed twin-dancer guide and shoulder journals',guide.color);}finally{fixed.delete();}
 const pinX=neutral+x,bridge=kitBody(r,[slider,p('box',50,4,3,neutral-16,6,deck+21),p('box',4,4,pinY-(deck+21)+.5,pinX,6,deck+21),across(4,18,pinX,pinY,16.5)]);
 let driven:WorkplaneShape;try{driven=kitMesh(bridge,slider.id,'Twin-dancer carriage and timed drive pins',slider.color);}finally{bridge.delete();}
 const pieces=[p('box',8,3,33,x,z,opposed?y-4:y-29),across(12,3,x,y,z),p('box',4,3,12,x,z,y+1),p('box',14,3,4,x+6,z,y+10),across(6,3,x+12,y+13,z),...[-2,0,2].map((dx,i)=>p('box',1.3,3,i===1?5:4,x+12+dx,z,y+14))];
 const cuts=[mountObjectSolid(across(6.5,5,x,y,z),r),mountObjectSolid(p('box',4.6,5,8,x,z,y+(opposed?16:-24)),r),...[16,24].map(v=>mountObjectSolid(across(4.6,5,x,y+sign*v,z),r))];
 const raw=kitBody(r,pieces,cuts),center=raw.translate([-x,-y,0]),rot=center.rotate([0,0,(opposed?-1:1)*wavingArmAngle(neutral)*180/Math.PI]),posed=rot.translate([x,y,0]);let arm:WorkplaneShape;try{arm=kitMesh(posed,`${id}-second-wave-arm`,'Second timed waving hand','#805638');}finally{raw.delete();center.delete();rot.delete();posed.delete();}
 const screw={...kitFastener(`${id}-second-wave-cap`,3,5.3,10),x,rotationX:180,elevation:20.2},capBody=turn(mountObjectSolid(screw,r));let cap:WorkplaneShape;try{cap=kitMesh(capBody,screw.id,'Second waving shoulder cap','#555555');}finally{capBody.delete();}
 return {guide:fixedGuide,slider:driven,arm,cap};
}
