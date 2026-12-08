import type {ManifoldToplevel} from 'manifold-3d';
import type {WorkplaneShape} from '@/types/layerling';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
import {kitPrimitive as p,kitBody,kitMesh,kitBore,kitFastener} from './crankMount';
/** Flat mounting face, broad D foot, two accessible clamping screws. No pointed integral pillars. */
export function cageColumns(gear:WorkplaneShape,R:number,count:number,top:number,deck:number,r:ManifoldToplevel,id:string,raise=0){
 const feet=Array.from({length:count},(_,i)=>{const a=(i+.5)*2*Math.PI/count;return {x:(R+5)*Math.cos(a),z:(R+5)*Math.sin(a),a};});
 const mesh=(body:ReturnType<typeof mountObjectSolid>,key:string,name:string)=>{try{return kitMesh(body,key,name,gear.color);}finally{body.delete();}};
 const cylinder=(height:number,lo:number,hi:number,y:number)=>{const a=r.Manifold.cylinder(height,lo,hi,192),b=a.rotate([-90,0,0]),c=b.translate([0,y,0]);a.delete();b.delete();return c;};
 const gearTop=top;top+=4.2+raise;
 const raw=cylinder(3.8,R+11,R+11,top-3.8),bore=cylinder(4.2,R-4.5,R-4.5,top-4),collar=raw.subtract(bore);raw.delete();bore.delete();
 const collarShape=mesh(collar,`${id}-collar-tool`,'Flat annular D-column mounting flange');
 const dKey=(f:typeof feet[number],height:number,y:number,clearance=0)=>{const a=kitBody(r,[p('cylinder',10+2*clearance,10+2*clearance,height,0,0,y)],[mountObjectSolid(p('box',20,30,height+2,13.5+clearance,0,y-1),r)]),b=a.rotate([0,-f.a*180/Math.PI,0]),c=b.translate([f.x,0,f.z]);a.delete();b.delete();return c;};
 const holes=(f:typeof feet[number])=>[-1,1].map(sign=>({x:f.x-sign*11.5*Math.sin(f.a),z:f.z+sign*11.5*Math.cos(f.a)}));
 const skirtOuter=cylinder(1+raise,R+1.2,R+1.2,gearTop),skirtInner=cylinder(3+raise,R-1.2,R-1.2,gearTop-1),skirt=skirtOuter.subtract(skirtInner);skirtOuter.delete();skirtInner.delete();const skirtPart=mesh(skirt,`${id}-flange-skirt`,'Raised mounting drum');
 const flange=mesh(kitBody(r,[collarShape,skirtPart],feet.flatMap(f=>[dKey(f,2.8,top-2.5,.25),...holes(f).map(h=>kitBore(r,4,7.9,top+4,h.x,h.z))])),`${id}-column-flange`,'Removable flat D-column mounting flange');
 const seats=feet.map(f=>({x:(R-1.5)*Math.cos(f.a+Math.PI/count),z:(R-1.5)*Math.sin(f.a+Math.PI/count)}));
 const ring=mesh(kitBody(r,[gear],seats.map(h=>kitBore(r,3,5.6,gearTop+1.6,h.x,h.z))),gear.id,gear.name);
 const drilled=kitBody(r,[flange],seats.flatMap(h=>[mountObjectSolid(p('cylinder',3.8,3.8,6,h.x,h.z,gearTop),r),mountObjectSolid(p('cylinder',7.6,7.6,32,h.x,h.z,gearTop+1.6),r)]));
 const flangePart={...mesh(drilled,flange.id,flange.name),sideDriveRole:'upper-flange' as const};
 const flangeBolts=seats.map((h,i)=>({...kitFastener(`${id}-flange-bolt-${i}`,3,5.2,6),x:h.x,z:h.z,elevation:gearTop+1.6-5.2,rotationX:180,sideDriveRole:'upper-flange-bolt' as const}));
 const columns=feet.map((f,i)=>{
  const peg=dKey(f,2.3,top-2.2),ears=holes(f),footParts=[p('cylinder',14,14,4.1,f.x,f.z,top),...ears.map(h=>p('cylinder',10,10,4.1,h.x,h.z,top))];
  const braces=kitBody(r,[...ears.map(h=>p('cylinder',10,10,.2,h.x,h.z,top+4)),p('cylinder',12,12,.2,f.x,f.z,top+16)]),hull=braces.hull();braces.delete();const brace=mesh(hull,`${id}-brace-${i}`,'45 degree clamping-foot gussets');
  const cuts=ears.flatMap(h=>[mountObjectSolid(p('cylinder',4.8,4.8,4.3,h.x,h.z,top-.1),r),mountObjectSolid(p('cylinder',10.6,10.6,15,h.x,h.z,top+4),r)]);
  cuts.push(kitBore(r,4,10.2,deck-2.6,f.x,f.z));
  const a=kitBody(r,[...footParts,brace,p('cylinder',12,12,deck-5-(top+4),f.x,f.z,top+4)],cuts),b=a.add(peg);a.delete();peg.delete();
  return {...mesh(b,`${id}-upper-column-${i}`,`D-keyed replaceable cage column ${i+1}`),sideDriveRole:'upper-column' as const};
 });
 const bolts=feet.flatMap((f,i)=>holes(f).map((h,j)=>({...kitFastener(`${id}-column-bolt-${i}-${j}`,4,7.6,8),x:h.x,z:h.z,elevation:top+4-7.6,rotationX:180,sideDriveRole:'upper-column-bolt' as const})));
 return {ring:{...ring,...(gear.sideDriveContactTrack?{sideDriveContactTrack:true}:{})},columns,bolts,feet,flange:flangePart,flangeBolts};
}
