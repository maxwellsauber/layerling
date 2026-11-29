import { displayFramePreview } from './preview';
import { frameFastener } from './fasteners';
import { restoreGroupedChildren } from '@/lib/editorBooleans';
import { meshForShape } from '@/lib/editorMeshCore';
import type { Manifold, ManifoldToplevel, CrossSection } from 'manifold-3d';
import type { WorkplaneShape } from '@/types/layerling';
import { buildTerrainFrame } from '@/lib/terrain/frame';
import { validateFrameSettings } from '@/lib/terrain/model';
import { bundle, positionsShape } from '@/lib/terrain/manufacturing';
import { backingOutline, backingDimensions, frameMounting, displayFrameKey, validateDisplayFrame, type DisplayFrameState } from './model';
export type DisplayFrameResult={shape:WorkplaneShape;printParts:WorkplaneShape[];acrylic?:WorkplaneShape;backing:WorkplaneShape;standParts:WorkplaneShape[];mountedContent:WorkplaneShape[];mountParts:WorkplaneShape[];mountHoles:[number,number][];screws:WorkplaneShape[];kit:ReturnType<typeof buildTerrainFrame>};
export function buildDisplayFrame(state:DisplayFrameState,id:string,runtime:ManifoldToplevel):DisplayFrameResult{
 validateDisplayFrame(state);
 const s={width:state.width,depth:state.depth,thickness:state.boardThickness,frame:{...state.frame,enabled:true,rimThickness:state.boardThickness}};validateFrameSettings(s.frame);
 const owned=new Set<{delete():void}>(),keep=<T extends {delete():void}>(m:T)=>{owned.add(m);return m;};
 const box=(w:number,h:number,d:number,x=0,y=0,z=0)=>keep(keep(runtime.Manifold.cube([w,h,d])).translate([x-w/2,y,z-d/2]));
 const shape=(solid:Manifold,key:string,name:string,color:string)=>{
  if(solid.status()!=='NoError'||solid.isEmpty())throw Error(`Invalid display frame solid: ${name}`);
  const mesh=solid.getMesh(),p:number[]=[];for(const v of mesh.triVerts)p.push(mesh.vertProperties[v*mesh.numProp],mesh.vertProperties[v*mesh.numProp+1],mesh.vertProperties[v*mesh.numProp+2]);return positionsShape(p,key,name,color);
 };
 try{
  const positionX=state.artworkX??0,positionZ=-(state.artworkY??0),content=state.content.map(c=>({...c,x:c.x+positionX,z:c.z+positionZ}));
  const mounting=frameMounting(state),mountLift=mounting.mode==='bosses'?(mounting.artworkOffset??mounting.bossHeight):mounting.mode==='pocket'?-(mounting.pocketDepth??.6):0;
  const kit=buildTerrainFrame(s,state.boardThickness+state.contentHeight+mountLift+(mounting.mode==='tabs'?mounting.clearance+mounting.tabThickness+(mounting.fastener==='printed'?Math.max(2.4,mounting.screwDiameter*.4):0):0),'print',id,runtime,shape,{acrylic:state.acrylic});
  const boardY=kit.dimensions.mapElevation,{width:boardWidth,depth:boardDepth}=backingDimensions(state);
  const footprint=keep(new runtime.CrossSection([backingOutline(boardWidth,boardDepth,state.backingCornerRadius??2)],'EvenOdd'));
  let board=keep(keep(keep(footprint.extrude(state.boardThickness)).rotate([-90,0,0])).translate([0,boardY,0]));
  const standParts:WorkplaneShape[]=[],standPrint:WorkplaneShape[]=[];
  if(state.stand){
   // Axis runs along X. A continuous D-shaped collar wraps around each
   // moving barrel. Its broad rear shoulder meets the fixed collar; the
   // clearance window permits folding without a separate fragile stop tab.
   const axisY=-2,axisZ=-state.depth*.28,length=(kit.dimensions.outerDepth/2-axisZ)*.94,legWidth=Math.min(70,state.width*.65),centers=[-legWidth/2+11,legWidth/2-11];
   const legThickness=4.5,legFace=.1+legThickness;
   let leg=box(legWidth,legThickness,length-6,0,axisY+.1,axisZ+(length+6)/2);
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
    let fixed=keep(runtime.Manifold.union([housing(5,4.5,x-8.5),housing(5,4.5,x+8.5),box(5,boardY+1-axisY,8,x-8.5,axisY,axisZ),box(5,boardY+1-axisY,8,x+8.5,axisY,axisZ),sector(4.75,8,180+state.standAngle,210+state.standAngle,22,x),sector(3.9,8,180+state.standAngle,210+state.standAngle,5,x-8.5),sector(3.9,8,180+state.standAngle,210+state.standAngle,5,x+8.5)]));
    fixed=keep(fixed.subtract(axle(24,2.7,x)));board=keep(board.add(fixed));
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
  }
  const boardTop=boardY+state.boardThickness,mountParts:WorkplaneShape[]=[],mountPrint:WorkplaneShape[]=[],mountHoles:[number,number][]=[],screws:WorkplaneShape[]=[];
  if(mounting.mode==='pocket'){
   const depth=mounting.pocketDepth??.6,clearance=mounting.pocketClearance??.25;
   for(const art of content){
    const mesh=meshForShape(art),input=new runtime.Mesh({numProp:3,vertProperties:new Float32Array(mesh.vertices.flat()),triVerts:new Uint32Array(mesh.faces.flat())});input.merge();
    const body=keep(new runtime.Manifold(input)),bounds=body.boundingBox();
    if(body.status()!=='NoError'||body.isEmpty())throw Error(`Cannot make a glue pocket for ${art.name}: artwork must be a closed solid.`);
    if(Math.abs(bounds.min[1])>.02||bounds.max[1]<depth+.1)throw Error(`${art.name} needs a base on the backing plane and must be taller than the glue pocket.`);
    // Project only the material that will sit below the board surface,
    // preserving real outlines and holes instead of a bounding rectangle.
    const base=keep(body.intersect(box(state.width+2*s.frame.rimWidth,depth+.01,state.depth+2*s.frame.rimWidth,0,-.005,0)));
    const outline=keep(keep(keep(base.rotate([90,0,0])).project()).offset(clearance,'Round',2,64)),b=outline.bounds();
    if(outline.isEmpty()||b.min[0]<-state.width/2+.8||b.max[0]>state.width/2-.8||b.min[1]<-state.depth/2+.8||b.max[1]>state.depth/2-.8)throw Error('Glue pocket needs at least 0.8 mm of margin inside the frame opening. Increase content margin or reduce pocket clearance.');
    const cutter=keep(keep(keep(outline.extrude(depth+.02)).rotate([-90,0,0])).translate([0,boardTop-depth,0]));
    board=keep(board.subtract(cutter));
   }
  }
  let mountedContent:WorkplaneShape[]=content.map(c=>({...c,elevation:(c.elevation??0)+boardTop+mountLift}));
  const threadSolid=(part:WorkplaneShape)=>{const mesh=meshForShape(part),input=new runtime.Mesh({numProp:3,vertProperties:new Float32Array(mesh.vertices.flat()),triVerts:new Uint32Array(mesh.faces.flat())});input.merge();const solid=keep(new runtime.Manifold(input));if(solid.status()!=='NoError')throw Error('Native thread geometry failed validation. Increase the fastener diameter or reduce pitch.');return solid;};
  const printedPair=(x:number,z:number,grip:number,depth:number,mouth:number,down=false)=>{
   const engagement=depth-.4;
   if(engagement<2.35*mounting.threadPitch)throw Error('Not enough depth for two full coarse thread turns. Increase mount socket depth or backing thickness, or reduce thread pitch.');
   const index=screws.length,print=frameFastener(mounting,`${id}-printed-screw-${index}`,grip+engagement),head=print.threadHeadHeight!;
   const assembled={...print,id:`${id}-assembled-screw-${index}`,x,z,elevation:down?mouth-grip-engagement:mouth-head,rotationX:down?180:0};
   const cutter=frameFastener(mounting,`${id}-socket-${index}`,grip+depth,'bore');
   const placed={...cutter,x,z,elevation:down?mouth-grip-depth:mouth,rotationX:down?180:0};
   screws.push(assembled);mountPrint.push(print);return threadSolid(placed);
  };
  const cyl=(r:number,h:number,x:number,z:number,y:number)=>keep(keep(keep(runtime.Manifold.cylinder(h,r,r,48)).rotate([-90,0,0])).translate([x,y,z]));
  if(mounting.mode==='bosses'){
   mountedContent=mountedContent.map((art,index)=>{
    const mesh=meshForShape(art),input=new runtime.Mesh({numProp:3,vertProperties:new Float32Array(mesh.vertices.flat()),triVerts:new Uint32Array(mesh.faces.flat())});input.merge();
    const body=keep(new runtime.Manifold(input));if(body.status()!=='NoError')throw Error(`Cannot add bosses to ${art.name}: its mesh must be a closed solid.`);
    const bounds=body.boundingBox(),r=mounting.bossDiameter/2,embed=.6,socketHeight=Math.max(mounting.bossHeight,mountLift),requiredMaterial=Math.max(embed,socketHeight-mountLift),inset=Math.max(mounting.inset,r+1);
    if(bounds.max[0]-bounds.min[0]<2*inset+mounting.bossDiameter||bounds.max[2]-bounds.min[2]<2*inset+mounting.bossDiameter)throw Error(`${art.name} is too small for four bosses with this inset and diameter.`);
    if(Math.abs(bounds.min[1]-(boardTop+mountLift))>.02)throw Error(`${art.name} must sit on the common backing plane to use mounting bosses.`);
    const targets=[[-1,-1],[1,-1],[-1,1],[1,1]].map(([sx,sz])=>[sx<0?bounds.min[0]+inset:bounds.max[0]-inset,sz<0?bounds.min[2]+inset:bounds.max[2]-inset] as [number,number]);
    const bossSolids:Manifold[]=[],pilots:Manifold[]=[];let combined=body;const picked:[number,number][]=[];
    for(const target of targets){
     const candidates:[number,number][]=[target];for(let ix=0;ix<9;ix++)for(let iz=0;iz<9;iz++)candidates.push([bounds.min[0]+r+1+(bounds.max[0]-bounds.min[0]-2*r-2)*ix/8,bounds.min[2]+r+1+(bounds.max[2]-bounds.min[2]-2*r-2)*iz/8]);
     candidates.sort((a,b)=>(a[0]-target[0])**2+(a[1]-target[1])**2-((b[0]-target[0])**2+(b[1]-target[1])**2));
     const at=candidates.find(([x,z])=>{
      if(picked.some(([px,pz])=>Math.hypot(px-x,pz-z)<mounting.bossDiameter+2))return false;
      if(state.stand&&keep(board.intersect(cyl((mounting.fastener==='printed'?mounting.screwDiameter*1.6/Math.cos(Math.PI/6):mounting.screwDiameter+3)/2,Math.max(2.5,mounting.screwDiameter*.4),x,z,boardY-Math.max(2.5,mounting.screwDiameter*.4)-.1))).volume()>.001)return false;
      const probe=cyl(r,requiredMaterial,x,z,boardTop+mountLift),overlap=keep(body.intersect(probe));return overlap.volume()>probe.volume()*.995;
     });
     if(!at)throw Error(`${art.name} needs more solid underside material and depth for these mounting sockets. Reduce socket depth or diameter, increase artwork offset, or use retaining tabs.`);
     const [x,z]=at;picked.push(at);mountHoles.push(at);
     const boss=cyl(r,mountLift+embed,x,z,boardTop);
     bossSolids.push(boss);combined=keep(combined.add(boss));
     // Blind pilots leave 0.8 mm of closed roof in the boss itself.
     const pilot=mounting.fastener==='printed'?printedPair(x,z,state.boardThickness,socketHeight-.8,boardY):cyl(mounting.pilotDiameter/2,socketHeight-.8+.01,x,z,boardTop-.01);pilots.push(pilot);combined=keep(combined.subtract(pilot));
     board=keep(board.subtract(cyl((mounting.screwDiameter+.4)/2,state.boardThickness+.2,x,z,boardY-.1)));
    }
    let mounted=shape(combined,art.id,`${art.name} — mounting bosses`,art.color);
    if(art.groupedShapes?.length){
     const leaves=(part:WorkplaneShape):WorkplaneShape[]=>part.groupedShapes?.length?restoreGroupedChildren(part).flatMap(leaves):[part];
     const parts=leaves(art).filter(p=>!p.hidden&&!p.hole);
     // Keep existing material parts intact: add the bosses to the single
     // base body that actually supports all four mounting footprints.
     let hostIndex=-1,hostSolid:Manifold|undefined;
     for(const [i,p]of parts.entries()){
      const pm=meshForShape(p),mi=new runtime.Mesh({numProp:3,vertProperties:new Float32Array(pm.vertices.flat()),triVerts:new Uint32Array(pm.faces.flat())});mi.merge();const candidate=keep(new runtime.Manifold(mi));
      if(candidate.status()==='NoError'&&picked.every(([x,z])=>{const probe=cyl(r,requiredMaterial,x,z,boardTop+mountLift);return keep(candidate.intersect(probe)).volume()>probe.volume()*.995;})){hostIndex=i;hostSolid=candidate;break;}
     }
     if(hostIndex<0||!hostSolid)throw Error('Grouped artwork needs one continuous base solid beneath all four bosses. Select the base alone or use retaining tabs.');
     let edited=keep(runtime.Manifold.union([hostSolid,...bossSolids]));for(const pilot of pilots)edited=keep(edited.subtract(pilot));
     const host=parts[hostIndex];parts[hostIndex]=shape(edited,host.id,host.name,host.color);
     mounted=bundle(parts,art.id,`${art.name} — mounting bosses`);
    }
    const grounded=mounted.groupedShapes?{...mounted,height:mounted.height-boardTop,groupedBaseHeight:mounted.height-boardTop,groupedShapes:mounted.groupedShapes.map(c=>({...c,elevation:(c.elevation??0)-boardTop}))}:mounted;
    const printed={...grounded,id:`${id}-mounted-art-${index}`,name:`${art.name} with mounting bosses`,elevation:0,x:0,z:0};
    mountPrint.push(printed);return mounted;
   });
  }else if(mounting.mode==='tabs'){
   if(state.content.length!==1)throw Error('Retaining tabs support one object or one grouped artwork assembly. Group the selection first.');
   const width=state.contentWidth??state.content[0].width,depth=state.contentDepth??state.content[0].depth;
   const rootRadius=mounting.tabWidth/2,gap=rootRadius+2,required=gap+rootRadius+mounting.clearance;
   if((state.width-width)/2-Math.abs(positionX)+1e-6<required||(state.depth-depth)/2-Math.abs(positionZ)+1e-6<required)throw Error(`Retaining tabs need at least ${required.toFixed(1)} mm margin on every side. Increase Content margin.`);
   const art=mountedContent[0],mesh=meshForShape(art),input=new runtime.Mesh({numProp:3,vertProperties:new Float32Array(mesh.vertices.flat()),triVerts:new Uint32Array(mesh.faces.flat())});input.merge();const body=keep(new runtime.Manifold(input));
   if(body.status()!=='NoError')throw Error('Retaining tabs require closed artwork geometry.');
   const tabBottom=boardTop+state.contentHeight+mounting.clearance;
   for(let side=0;side<4;side++){
    const angle=side*90,radial=(side%2===0?width:depth)/2,pivot=radial+gap;
    const rad=angle*Math.PI/180,x=positionX+pivot*Math.cos(rad),z=positionZ-pivot*Math.sin(rad),topX=positionX+(radial-mounting.tabOverlap/2)*Math.cos(rad),topZ=positionZ-(radial-mounting.tabOverlap/2)*Math.sin(rad);
    const probe=cyl(Math.min(1,mounting.tabOverlap/3),.4,topX,topZ,boardTop+state.contentHeight-.4),contact=keep(body.intersect(probe));
    if(contact.volume()<probe.volume()*.99)throw Error('Retaining tabs need a solid, level top edge at all four sides. Use bosses for irregular or uneven artwork.');
    const post=cyl(rootRadius,tabBottom-boardTop+.05,x,z,boardTop-.05);
    board=keep(board.add(post));
    const socketDepth=Math.min(mounting.fastener==='printed'?Math.max(4,3*mounting.threadPitch+.4):4,tabBottom-boardY-.8);
    board=keep(board.subtract(mounting.fastener==='printed'?printedPair(x,z,mounting.tabThickness,socketDepth,tabBottom+mounting.tabThickness,true):cyl(mounting.pilotDiameter/2,socketDepth+.01,x,z,tabBottom-socketDepth)));
    const left=radial-mounting.tabOverlap,right=pivot+rootRadius;
    const section=keep(keep(keep(runtime.CrossSection.square([right-left-2, mounting.tabWidth-2],true)).offset(1,'Round',2,32)).translate([(left+right)/2,0]));
    let tab=keep(keep(keep(keep(section.extrude(mounting.tabThickness)).rotate([-90,0,0])).rotate([0,angle,0])).translate([positionX,tabBottom,positionZ]));
    tab=keep(tab.subtract(cyl((mounting.screwDiameter+.4)/2,mounting.tabThickness+.2,x,z,tabBottom-.1)));
    const part=shape(tab,`${id}-retaining-tab-${side}`,`Retaining tab ${side+1}`,'#76543a');mountParts.push(part);mountPrint.push({...part,id:`${part.id}-print`,x:0,z:0,elevation:0});
   }
  }
  const backing=shape(board,`${id}-backing`,'Backing board','#b39a78');
  const children=[backing,...mountedContent,...mountParts,...kit.rails,...kit.clips,...standParts,...screws,...(state.acrylic?[kit.acrylic]:[])];
  // Give the folded hinge shoulders room beneath the frame in the assembly.
  const lift=state.stand?(state.standOpen?(kit.dimensions.outerDepth/2+state.depth*.28)*.94*Math.sin(state.standAngle*Math.PI/180)+10.2:10.2):0;const assembly=bundle(children.map(c=>({...c,elevation:(c.elevation??0)+lift})),id,'Display Frame');
  const boardPrint=shape(mounting.mode==='tabs'?board:keep(board.rotate([180,0,0])),`${id}-print-backing`,'Backing board','#b39a78');
  return {shape:displayFramePreview({...assembly,displayFrame:{...state,generatedFor:displayFrameKey(state)}}),backing,acrylic:state.acrylic?kit.acrylic:undefined,kit,standParts,mountedContent,mountParts,mountHoles,screws,printParts:[{...boardPrint,x:0,z:0,elevation:0},...kit.printRails,...kit.printClips,...standPrint,...mountPrint]};
 }finally{for(const m of [...owned].reverse())m.delete();}
}
