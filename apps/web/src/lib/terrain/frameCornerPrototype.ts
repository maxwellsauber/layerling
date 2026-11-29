import type {Manifold,ManifoldToplevel} from 'manifold-3d';

/** Standalone print coupon. Z is depth from the frame's back; XY is the frame face. */
export function outwardCornerPrototype(m:ManifoldToplevel){
 const owned=new Set<{delete():void}>(),k=<T extends {delete():void}>(v:T):T=>{owned.add(v);return v;};
 const poly=(p:[number,number][])=>k(new m.CrossSection([p],'EvenOdd'));
 const box=(x:number,y:number,z:number,w:number,d:number,h:number)=>k(k(m.Manifold.cube([w,d,h])).translate([x,y,z]));
 const extrude=(p:[number,number][],h:number,z=0)=>k(k(poly(p).extrude(h)).translate([0,0,z]));
 const swap=(s:Manifold)=>k(s.mirror([1,-1,0]));
 try{
  let a=extrude([[0,0],[65,0],[65,24],[24,24]],30),b=swap(a);
  // Both real panel grooves are retained, with generous entry chamfers.
  for(const [z,h] of [[5,3.4],[24,3.4]]){
   const groove=box(-1,19.6,z,68,5.4,h);a=k(a.subtract(groove));b=k(b.subtract(swap(groove)));
  }
  // Recessed rear mouth and deeper hook seats. Only the 0.8 mm retaining
  // shoulders need a short bridge in the supplied front-face-down orientation.
  const mouth=box(9,7.2,-.1,34,9.6,8.1),seats=box(32,6.4,2,8,11.2,6);
  const pocket=k(mouth.add(seats)),both=k(pocket.add(swap(pocket)));
  a=k(a.subtract(both));b=k(b.subtract(both));
  for(const z of [14,20]){
   const key=poly([[17,20],[20,17],[23,20],[20,23]]);
   a=k(a.add(k(k(key.extrude(2)).translate([0,0,z]))));
   b=k(b.subtract(k(k(k(key.offset(.2,'Round')).extrude(2.4)).translate([0,0,z-.2]))));
  }
  const clips:Manifold[]=[];
  for(const [index,clearance] of [.4,.3,.2].entries()){
   const low=7.2+clearance,high=16.8-clearance;
   // Long arms are independent except at their roots. No posts, support
   // columns, or contact with the rough pocket roof are required.
   let leg=k(m.Manifold.union([box(11,low,2.3,3,high-low,4.8),box(12,low,2.3,26,1.5,4.8),box(12,high-1.5,2.3,26,1.5,4.8)]));
   // Rounded arm roots distribute strain; each free end has a shallow
   // leading ramp and a square rear retaining shoulder.
   for(const y of [low+2.2,high-2.2]){
    const round=k(k(m.Manifold.cylinder(4.8,2.2,2.2,32)).translate([13,y,2.3]));
    const trim=box(11,low,2.3,5,high-low,4.8);leg=k(leg.add(k(round.intersect(trim))));
   }
   for(const [edge,sign] of [[low,-1],[high,1]]){
    const hookProfile=poly([[edge-sign*.15,2.3],[edge+sign*.65,2.3],[edge+sign*.65,4.8],[edge-sign*.15,7.1]]);
    // Profile XY=(rail width,depth), extrusion rotated to run along X.
    const hook=k(k(k(hookProfile.extrude(4)).rotate([90,0,90])).translate([34,0,0]));
    leg=k(leg.add(hook));
   }
   let clip=k(leg.add(swap(leg)));
   // One, two or three shallow tally marks identify easy, standard, firm.
   for(let mark=0;mark<=index;mark++)clip=k(clip.subtract(box(11.6+mark*.7,11.6,6.8,.35,1.7,.4)));
   clips.push(clip);
  }
  const railPrint=(s:Manifold)=>{const rotated=k(s.rotate([180,0,0])),bounds=rotated.boundingBox();return k(rotated.translate(bounds.min.map(v=>-v) as [number,number,number]));};
  const clipPrint=(s:Manifold)=>k(s.translate([0,0,-2.3]));
  // Returned solids are copies owned by the caller, independent of scratch.
  const copy=(s:Manifold)=>s.translate([0,0,0]);
  return {rails:[copy(a),copy(b)],clips:clips.map(copy),printRails:[copy(railPrint(a)),copy(railPrint(b))],printClips:clips.map(s=>copy(clipPrint(s))),gauge:box(0,0,0,20,12,3).translate([0,0,0])};
 }finally{for(const o of [...owned].reverse())o.delete();}
}
