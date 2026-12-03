import type {Manifold,ManifoldToplevel} from 'manifold-3d';
import type {WorkplaneShape} from '@/types/layerling';
type Owned={delete():void};
/** Production folding easel shared with Display Frame, including its stops and 5 mm pins. */
export function attachFrameEasel(runtime:ManifoldToplevel,board:Manifold,boardY:number,state:{width:number;depth:number;standAngle:number;standOpen?:boolean},outerDepth:number,id:string,keep:<T extends Owned>(x:T)=>T,shape:(s:Manifold,id:string,name:string,color:string)=>WorkplaneShape,axisHeight?:number,axisPosition?:number,outside=false,removable=false){
 const box=(w:number,h:number,d:number,x=0,y=0,z=0)=>keep(keep(runtime.Manifold.cube([w,Math.abs(h),d])).translate([x-w/2,y+Math.min(0,h),z-d/2]));
 // Rounded plan corners soften exposed edges without rounding mating faces.
 const roundedPlan=(w:number,d:number,r:number,fromY:number,toY:number,x:number,z:number)=>{
  const core=keep(runtime.CrossSection.square([w-2*r,d-2*r],true)),outline=keep(core.offset(r,'Round',2,16));
  return keep(keep(keep(outline.extrude(toY-fromY)).rotate([-90,0,0])).translate([x,fromY,z]));
 };
 const standParts:WorkplaneShape[]=[],standPrint:WorkplaneShape[]=[];
   // Axis runs along X. A continuous D-shaped collar wraps around each
   // moving barrel. Its broad rear shoulder meets the fixed collar; the
   // clearance window permits folding without a separate fragile stop tab.
   const axisY=axisHeight??-2,axisZ=axisPosition??-state.depth*.28,length=(outerDepth/2-axisZ)*.94,legWidth=Math.min(70,state.width*.65),centers=[-legWidth/2+11,legWidth/2-11];
   if(removable&&legWidth<48)throw Error('The removable easel needs a backing at least 74 mm wide.');
   const legThickness=4.5,legFace=.1+legThickness;
   let leg=removable?roundedPlan(legWidth,length-6,2,axisY+.1,axisY+.1+legThickness,0,axisZ+(length+6)/2):box(legWidth,legThickness,length-6,0,axisY+.1,axisZ+(length+6)/2);
   const axle=(len:number,r:number,x:number)=>keep(keep(keep(runtime.Manifold.cylinder(len,r,r,48)).rotate([0,90,0])).translate([x-len/2,axisY,axisZ]));
   // Octagonal exteriors use broad 45-degree chamfers instead of a
   // finely tessellated cylinder. Bores remain round for free rotation.
   const housing=(len:number,r:number,x:number)=>{
    const t=r*(Math.SQRT2-1),points:[number,number][]=[[r,t],[t,r],[-t,r],[-r,t],[-r,-t],[-t,-r],[t,-r],[r,-t]];
    return keep(keep(keep(keep(new runtime.CrossSection([points],'EvenOdd')).extrude(len)).rotate([0,90,0])).translate([x-len/2,axisY,axisZ]));
   };
   const sector=(inner:number,outer:number,start:number,end:number,width:number,x:number)=>{
    const angles=[start,...Array.from({length:Math.ceil((end-start)/45)+2},(_,i)=>Math.floor((start-22.5)/45)*45+22.5+i*45).filter(a=>a>start&&a<end),end];
    const points:[number,number][]=[];for(const degrees of angles){const a=degrees*Math.PI/180,normal=Math.round(degrees/45)*45*Math.PI/180,r=outer/Math.cos(a-normal);points.push([r*Math.cos(a),r*Math.sin(a)]);}for(let i=24;i>=0;i--){const a=(start+(end-start)*i/24)*Math.PI/180;points.push([inner*Math.cos(a),inner*Math.sin(a)]);}
    const cs=keep(new runtime.CrossSection([points],'EvenOdd'));return keep(keep(keep(keep(cs.extrude(width)).rotate([0,90,0])).rotate([180,0,0])).translate([x-width/2,axisY,axisZ]));
   };
   for(const [i,x]of centers.entries()){
    let fixed=keep(runtime.Manifold.union([housing(5,4.5,x-8.5),housing(5,4.5,x+8.5),box(5,boardY+(removable?0:outside?-1:1)-axisY,8,x-8.5,axisY,axisZ),box(5,boardY+(removable?0:outside?-1:1)-axisY,8,x+8.5,axisY,axisZ),sector(4.75,8,180+state.standAngle,210+state.standAngle,22,x),sector(3.9,8,180+state.standAngle,210+state.standAngle,5,x-8.5),sector(3.9,8,180+state.standAngle,210+state.standAngle,5,x+8.5)]));
    fixed=keep(fixed.subtract(axle(24,2.7,x)));
    if(removable){
     const dovetail=(length:number,from:number,clearance:number)=>{
      const points:[number,number][]=[[-3,-.2],[3,-.2],[5,2],[-5,2]];
      // Clip the acute tongue tips as well as its end corners. Keep the
      // receiver nominal so these edge breaks add clearance, never interference.
      const softened=points.flatMap((point,i)=>[points[(i+points.length-1)%points.length],points[(i+1)%points.length]].map(neighbor=>{const length=Math.hypot(neighbor[0]-point[0],neighbor[1]-point[1]),t=.35/length;return [point[0]+(neighbor[0]-point[0])*t,point[1]+(neighbor[1]-point[1])*t] as [number,number];}));
      const nominal=keep(new runtime.CrossSection([clearance?points:softened],'EvenOdd')),profile=clearance?keep(nominal.offset(clearance,'Miter',2,8)):nominal;
      return keep(keep(keep(keep(profile.extrude(length)).rotate([0,90,0])).translate([from,boardY,axisZ])));
     };
     // Drop each tongue into a local rounded opening 10 mm outboard, then
     // slide inward beneath a 10 mm retaining land to the closed stop.
     // The flap/pins capture both brackets before either can return to its entry.
     const travel=10,direction=i===0?-1:1,entryX=x+direction*travel;
     const slot=dovetail(22.4,x-11.2,.2),nominalTongue=dovetail(22,x-11,0);
     // Round the tongue's exposed end corners; its central mating section
     // retains the existing neck, taper and engagement depth.
     const tongue=keep(nominalTongue.intersect(roundedPlan(22,10,.6,boardY-.3,boardY+2.1,x,axisZ)));
     const entry=roundedPlan(22.6,10.6,.6,boardY-.1,boardY+2.3,entryX,axisZ);
     const coverage=keep(tongue.intersect(board)),entryReserve=roundedPlan(26.6,14.6,2.6,boardY+.05,boardY+2.15,entryX,axisZ),entryCoverage=keep(entryReserve.intersect(board));
     if(coverage.volume()<tongue.volume()*.85||entryCoverage.volume()<entryReserve.volume()*.995)throw Error('Move the easel hinge onto a wider solid part of the backing so both drop-in pockets stay inside its outline.');
     // A 0.5 mm lead-in bevel removes the sharp lip at the track mouth.
     const mouthProfile=keep(new runtime.CrossSection([[[-4,-.1],[4,-.1],[3.4,.6],[-3.4,.6]]],'EvenOdd'));
     const mouth=keep(keep(keep(mouthProfile.extrude(22.4)).rotate([0,90,0])).translate([x-11.2,boardY,axisZ]));
     board=keep(board.subtract(keep(runtime.Manifold.union([slot,entry,mouth]))));
     fixed=keep(fixed.add(box(22,1,12,x,boardY-1,axisZ)));
     // Meet the dovetail neck with continuous 45° shoulders instead of the
     // shelf and square support corners. The mating tongue stays unchanged.
     const shoulder=keep(new runtime.CrossSection([[[-42.8,-40],[42.8,-40],[2.8,0],[-2.8,0]]],'EvenOdd'));
     const shoulderPrism=keep(keep(keep(shoulder.extrude(24)).rotate([0,90,0])).translate([x-12,boardY,axisZ]));
     fixed=keep(fixed.intersect(shoulderPrism));
     // Restore the broad bearing face at the back of the board. Only its
     // underside edges taper: the flat lands outside the slot resist rocking.
     const flangeProfile=keep(new runtime.CrossSection([[[-5,-1],[5,-1],[6,0],[-6,0]]],'EvenOdd'));
     const flange=keep(keep(keep(flangeProfile.extrude(22)).rotate([0,90,0])).translate([x-11,boardY,axisZ]));
     const softFlange=keep(flange.intersect(roundedPlan(22,12,.6,boardY-1.1,boardY+.1,x,axisZ)));
     fixed=keep(fixed.add(softFlange));fixed=keep(fixed.add(tongue));
     standParts.push(shape(fixed,`${id}-easel-bracket-${i}`,`Easel slide-in bracket ${i+1}`,'#76543a'));
     // Pin axis vertical: print each bracket on its broad axial side.
     const printed=shape(keep(fixed.rotate([0,0,90])),`${id}-print-easel-bracket-${i}`,`Easel slide-in bracket ${i+1}`,'#76543a');standPrint.push({...printed,x:0,z:0,elevation:0});
    }else board=keep(board.add(fixed));
    // More than a half-circle of continuous material transfers stop load
    // around the axle. The flat front is coplanar with the thicker leg's print face,
    // so reinforcement does not lift the plate off the print bed.
    const collar=keep(sector(3.9,7.6,210+state.standAngle+.8,540,11,x).intersect(box(13,20,16,x,axisY+legFace-20,axisZ)));
    // Full plate thickness continues through each 11 mm-wide reinforced neck, with
    // positive overlap into the barrel and 5.5 mm into the leg plate.
    const moving=keep(runtime.Manifold.union([housing(11,4.2,x),box(11,legThickness,8.2,x,axisY+.1,axisZ+5.9),collar]));
    leg=keep(leg.add(moving));leg=keep(leg.subtract(axle(13,2.7,x)));
    // 5 mm shaft (formerly 3 mm), substantial chamfered head, and a
    // long split tip with a tapered lead-in instead of a blunt snap ring.
    const tip=keep(keep(keep(runtime.Manifold.cylinder(1.4,2.9,2.25,48)).rotate([0,90,0])).translate([x+11.1,axisY,axisZ]));
    let pin=keep(runtime.Manifold.union([axle(23,2.5,x),housing(2,3.6,x-12.3),tip]));
    pin=keep(pin.subtract(box(8.2,.9,8,x+8.5,axisY-.45,axisZ)));
    standParts.push(shape(pin,`${id}-hinge-pin-${i}`,`Easel hinge pin ${i+1}`,'#555555'));
    const printed=shape(keep(pin.rotate([0,0,90])),`${id}-print-hinge-pin-${i}`,`Easel hinge pin ${i+1}`,'#555555');standPrint.push({...printed,x:0,z:0,elevation:0});
   }
   const posed=state.standOpen?keep(keep(keep(leg.translate([0,-axisY,-axisZ])).rotate([state.standAngle,0,0])).translate([0,axisY,axisZ])):leg;
   standParts.unshift(shape(posed,`${id}-easel`,'Folding easel leg','#76543a'));
   const flatLeg=shape(keep(leg.rotate([180,0,0])),`${id}-print-easel`,'Folding easel leg','#76543a');standPrint.unshift({...flatLeg,x:0,z:0,elevation:0});

 return {board,standParts,standPrint};
}
