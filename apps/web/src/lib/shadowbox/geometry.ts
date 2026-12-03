import {shadowboxPatternLayer} from './patternLayer';
import {normalizePatties} from '@/lib/pattiesPattern';
import {mountObjectSolid} from './mountObject';
import {buildHoneycombHoles} from '@/lib/honeycombGeometry';
import {attachFrameEasel} from '@/lib/displayFrame/easel';
import {frameFastener} from '@/lib/displayFrame/fasteners';
import {DEFAULT_FRAME_MOUNTING} from '@/lib/displayFrame/model';
import {meshForShape} from '@/lib/editorMeshCore';
import {shadowboxTextureSolid} from './texture';
import {offsetOutline} from '@/lib/outlineOffset';
import type {CrossSection,Manifold,ManifoldToplevel} from 'manifold-3d';
import type {WorkplaneShape} from '@/types/layerling';
import {lidForSolid,lidErrorMessage,LID_DEFAULTS,type LidOptions} from '@/lib/lidTool';
import {profileSlope} from '@/lib/profileSlope';
import {positionsShape,bundle} from '@/lib/terrain/manufacturing';
import {shadowboxOutline} from './profiles';
import {shadowboxLayerThickness,normalizeShadowbox,validateShadowbox,shadowboxKey,type ShadowboxState,type ShadowboxFit} from './model';
export type ShadowboxResult={shape:WorkplaneShape;parts:WorkplaneShape[];printParts:WorkplaneShape[];acrylic:WorkplaneShape[];cutProfiles:[number,number][][];counts:{front:number;rear:number};warnings:string[];patternCuts?:{name:string;thickness:number;contours:[number,number][][]}[];perimeter?:[number,number][]};
/** All geometry is production geometry; preview layouts are derived copies. Lid fit stays in the native Lid tool. */
export function buildShadowbox(s:ShadowboxState,id:string,r:ManifoldToplevel):ShadowboxResult{
 s=normalizeShadowbox(s);
 validateShadowbox(s);
 const owned=new Set<{delete():void}>(),keep=<T extends {delete():void}>(x:T)=>{owned.add(x);return x;};
 const up=(x:Manifold)=>keep(x.rotate([-90,0,0]));
 const prism=(a:CrossSection,z:number,h:number)=>keep(keep(a.extrude(h-z)).translate([0,0,z]));
 const offset=(a:CrossSection,n:number)=>{
  const b=keep(offsetOutline(a,n)),pieces=b.decompose();
  const valid=pieces.length===1&&b.area()>1;pieces.forEach(p=>p.delete());
  if(!valid)throw Error('This outline is too narrow for the selected wall, lip or acrylic seat. Increase Outline margin, enlarge the source, or reduce the inset.');return b;
 };
 const shape=(solid:Manifold,key:string,name:string,color:string):WorkplaneShape=>{
  if(solid.status()!=='NoError'||solid.isEmpty())throw Error(`Invalid ${name} geometry.`);
  const pieces=solid.decompose();
  const significant=pieces.filter(p=>Math.abs(p.volume())>1e-7);
  try{
   if(significant.length!==1)throw Error(`${name} would contain disconnected pieces. Enlarge narrow regions or reduce the inset.`);
   // Boolean intersections at a coplanar seam can leave zero-volume triangles.
   // Remove only numerical debris, never a printable disconnected component or cavity.
   if(pieces.length!==1)solid=keep(r.Manifold.union(significant));
  }finally{pieces.forEach(p=>p.delete());}
  const mesh=solid.getMesh(),p:number[]=[];for(const v of mesh.triVerts)p.push(mesh.vertProperties[v*mesh.numProp],mesh.vertProperties[v*mesh.numProp+1],mesh.vertProperties[v*mesh.numProp+2]);return positionsShape(p,`${id}-${key}`,name,color);
 };
 const options=(f:ShadowboxFit,front:boolean):LidOptions=>({...LID_DEFAULTS,type:front?'plug':s.backType,thickness:front?s.bezelThickness:s.backThickness,depth:f.depth,wall:f.wall,gap:f.gap,clickBumps:f.bumps,clickBumpHeight:f.bumpHeight,...(f.maxBumps?{clickBumpCount:f.maxBumps}:{}),...(f.positions?{clickBumpPositions:f.positions}:{}),leaveOpenings:false,handle:front?'none':s.handle,...(!front&&s.handle==='notch'?{handlePosition:s.notchPosition??0}:{})});
 const native=(body:Manifold,f:ShadowboxFit,front:boolean)=>{
  const result=lidForSolid(r,body,options(f,front),'assembly');
  if('error'in result)throw Error(lidErrorMessage(result.error));
  keep(result.lid);if(result.clickBumps)keep(result.clickBumps.dimples);if(result.handle?.notch)keep(result.handle.notch);
  return result;
 };
 try{
  const source=keep(shadowboxOutline(s,r));
  const outer=s.outlineMargin?offset(source,s.outlineMargin):source,inner=offset(outer,-s.wall),seat=offset(inner,-s.seatWidth);
  // Straight-profile Hollow: the existing kernel's inward offset and extrusion,
  // with both end faces open. Refuse offsets that split rather than selecting one island.
  const outside=prism(outer,0,s.depth);
  let body=keep(outside.subtract(prism(inner,-.01,s.depth+.01)));
  const onTop=s.frontSeating==='on-top',recessed=s.frontSeating==='flush'||onTop;
  const frontDatum=s.depth-(recessed?s.bezelThickness:0);
  const seatY=frontDatum-s.front.depth-s.acrylicThickness-s.axialClearance;
  const seatAt=(y:number)=>{
   const hole=keep(keep(keep(profileSlope(r,seat,0,inner,s.seatWidth)).mirror([0,0,1])).translate([0,0,y]));
   return keep(prism(outer,y-s.seatWidth,y).subtract(hole));
  };
  body=keep(body.add(seatAt(seatY)));
  if(s.doubleSided){const opposite=keep(keep(seatAt(seatY).mirror([0,0,1])).translate([0,0,s.depth]));body=keep(body.add(opposite));}
  body=keep(body.subtract(prism(seat,-1,s.depth+1)));
  if(s.ledChannel){
   const channelOuter=offset(inner,.8),z=s.depth/2;
   const ring=keep(channelOuter.subtract(inner));body=keep(body.subtract(prism(ring,z-3,z+3)));
  }
  let cableCut:Manifold|undefined;
  if(s.cableDiameter>0){
   const polygons=outer.toPolygons(),points=polygons[0],lowest=points.reduce((a,b)=>b[1]<a[1]?b:a,points[0]);
   const hole=keep(keep(keep(r.Manifold.cylinder(s.wall*5,s.cableDiameter/2,s.cableDiameter/2,32)).rotate([90,0,0])).translate([lowest[0],lowest[1]+s.wall*2,s.depth/2]));
   cableCut=hole;body=keep(body.subtract(hole));
  }
  const frontBody=recessed?keep(body.intersect(prism(outer,0,frontDatum))):body;
  if(s.frontSeating==='flush')body=keep(body.subtract(prism(offset(outer,-(s.topLip??1.2)),frontDatum,s.depth+.01)));
  // On-top rims keep their printable support ramp below the body rim.
  // The matching seat bears against that ramp; the full face ring sits above it.
  let capRamp:Manifold|undefined;
  if(onTop){
   capRamp=keep(profileSlope(r,offset(outer,-(s.wall+s.front.gap)),frontDatum,outer,s.depth,true));
   // Give separately tessellated exported parts a small assembly clearance.
   // Coincident sloped faces otherwise produce slivers after float32 conversion.
   const expanded=keep(profileSlope(r,offset(outer,-(s.wall+s.front.gap)),frontDatum,outer,s.depth,true,.05));
   const cutter=keep(expanded.add(prism(offset(outer,.2),s.depth-.05,s.depth+.1)));
   body=keep(body.subtract(cutter));
  }
  let bodyY=up(body);
  const front=native(up(frontBody),s.front,true),rearFit=s.doubleSided||s.linkedFits&&(!s.rearInsert||s.rearInsert.mode==='solid')?s.front:s.rear;
  const flipped=keep(keep(bodyY.rotate([180,0,0])).translate([0,s.depth,0]));
  const rear=native(flipped,rearFit,s.doubleSided);
  if(front.clickBumps)bodyY=keep(bodyY.subtract(front.clickBumps.dimples));
  if(rear.clickBumps){const cut=keep(keep(rear.clickBumps.dimples.rotate([180,0,0])).translate([0,s.depth,0]));bodyY=keep(bodyY.subtract(cut));}
  if(rear.handle?.notch){const cut=keep(keep(rear.handle.notch.rotate([180,0,0])).translate([0,s.depth,0]));bodyY=keep(bodyY.subtract(cut));}
  if(s.wallTexture?.enabled){
   const rearDepth=s.doubleSided||s.linkedFits?s.front.depth:s.rear.depth;
   const from=rearDepth+2,to=frontDatum-s.front.depth-2;
   if(to-from<2)throw Error('Body is too shallow to texture while protecting both lid interfaces. Increase body depth.');
   const textured=keep(shadowboxTextureSolid(r,up(outside),s.wallTexture,'walls',from/s.depth*100,to/s.depth*100));
   const decorated=keep(textured.rotate([90,0,0]));
   if(s.wallTexture.direction==='inward')bodyY=keep(bodyY.intersect(up(decorated)));
   else bodyY=keep(bodyY.add(up(keep(decorated.subtract(outside)))));
   if(cableCut)bodyY=keep(bodyY.subtract(up(cableCut)));
  }
  // Replace only the native lid plate, preserving its production insertion lip and bumps.
  // Both plate boundaries slope at <=45 degrees from that lip, so the visible face prints UP.
  const bezel=(lid:Manifold,profile:CrossSection,datum=s.depth,flush=false,cap=false)=>{
   const lipOuter=offset(profile,-(s.wall+s.front.gap));
   const lipInner=offset(lipOuter,-s.front.wall),window=offset(lipOuter,-s.bezelWidth);
   const face=flush?offset(profile,-((s.topLip??1.2)+s.front.gap)):profile;
   let exterior=cap&&capRamp?capRamp:keep(profileSlope(r,lipOuter,datum,face,datum+s.bezelThickness));
   if(cap)exterior=keep(exterior.add(prism(face,datum+s.bezelThickness,datum+2*s.bezelThickness)));
   const windowHole=keep(keep(keep(profileSlope(r,window,0,lipInner,s.bezelThickness)).mirror([0,0,1])).translate([0,0,datum+s.bezelThickness]));
   const throughHole=keep(windowHole.add(prism(window,datum-1,datum+(cap?2:1)*s.bezelThickness+1)));
   let plate=keep(exterior.subtract(throughHole));
   const top=datum+(cap?2:1)*s.bezelThickness,e=Math.min(s.edgeSize,s.bezelThickness/2);
   if(e>0&&s.style!=='flat'){
    if(s.style==='raised-rim'){const rim=keep(face.subtract(offset(face,-1)));plate=flush?keep(plate.subtract(prism(offset(face,-1),top-e,top+.01))):keep(plate.add(prism(rim,top,top+e)));}
    else{
     // Decorative top edge only; the skirt, bump and acrylic-contact datum are untouched.
     const steps=s.style==='rounded'?8:1;
     for(let i=0;i<steps;i++){
      const fraction=(i+1)/steps,inset=s.style==='stepped'?e*.5:s.style==='recessed-window'?0:e*(s.style==='rounded'?1-Math.sqrt(1-fraction*fraction):fraction);
      if(inset>0){const band=keep(face.subtract(offset(face,-inset)));plate=keep(plate.subtract(prism(band,top-e+e*i/steps,top+.01)));}
     }
     if(s.style==='recessed-window'){
      const band=keep(offset(window,1).subtract(window));plate=keep(plate.subtract(prism(band,top-e,top+.01)));
     }
    }
   }
   // Keep a tiny union overlap at the plate datum, confined to the lip footprint.
   // Clipping the full native plate above this datum otherwise leaves a foil shelf.
   const lipClip=up(prism(profile,-1,datum+.001));
   const plateOverhang=keep(profile.subtract(lipOuter));
   const skirt=keep(keep(keep(lid.intersect(lipClip)).subtract(up(prism(lipInner,-1,datum+.01)))).subtract(up(prism(plateOverhang,datum,datum+.01))));
   return keep(skirt.add(up(plate)));
  };
  const frontSolid=bezel(front.lid,outer,frontDatum,s.frontSeating==='flush',onTop),mirrored=keep(outer.mirror([0,1]));
  let rearSolid=s.doubleSided?bezel(rear.lid,mirrored):rear.lid;
  rearSolid=keep(keep(rearSolid.rotate([180,0,0])).translate([0,s.depth,0]));
  const extraParts:WorkplaneShape[]=[],extraPrint:WorkplaneShape[]=[],rearAcrylic:WorkplaneShape[]=[],rearCuts:[number,number][][]=[];
  if(s.rearTexture?.enabled&&!s.doubleSided&&(!s.rearInsert||s.rearInsert.mode==='solid')){
   const panel=up(prism(outer,-s.backThickness,0));
   const textured=keep(shadowboxTextureSolid(r,panel,s.rearTexture,'rear'));
   let display=keep(offsetOutline(inner,-(rearFit.gap+rearFit.wall+.5)));
   for(const mount of s.mounts??[]){const smooth=keep(keep(r.CrossSection.circle(mount.diameter/2+.6,48)).translate([mount.x,mount.y]));display=keep(display.subtract(smooth));}
   const skin=up(prism(display,-s.rearTexture.depth-.05,s.rearTexture.depth+1));
   rearSolid=keep(keep(rearSolid.subtract(skin)).add(keep(textured.intersect(skin))));
  }
  const insert=s.rearInsert;
  if(insert&&insert.mode!=='solid'&&!s.doubleSided){
   const lipInner=offset(inner,-(rearFit.gap+rearFit.wall)),window=offset(lipInner,-insert.border);
   rearSolid=keep(rearSolid.subtract(up(prism(window,-s.backThickness-1,rearFit.depth+1))));
   const panel=offset(lipInner,-s.cutClearance),cut=offset(panel,s.kerf/2),panelTop=s.axialClearance+(insert.mode==='acrylic'?s.acrylicThickness:insert.thickness+(insert.acrylicBehind?s.acrylicThickness:0));
   const addAcrylic=(y:number)=>{rearAcrylic.push({...shape(up(prism(panel,y,y+s.acrylicThickness)),'rear-insert-acrylic','Rear acrylic insert',s.acrylicColor),transparent:true});rearCuts.push(cut.toPolygons()[0]);};
   if(insert.mode==='acrylic'||insert.acrylicBehind)addAcrylic(s.axialClearance);
   if(insert.mode==='pattern'){
    const holes:CrossSection[]=[],bounds=window.bounds(),sides=insert.pattern==='honeycomb'?6:insert.pattern==='diamonds'?4:insert.pattern==='triangles'?3:32;
    if((bounds.max[0]-bounds.min[0])*(bounds.max[1]-bounds.min[1])/insert.spacing**2>6000)throw Error('Increase pattern spacing: this panel would contain more than 6,000 cells.');
    const pitch=insert.spacing,rad=(pitch-insert.web)/2,stepY=insert.pattern==='honeycomb'?pitch*Math.sqrt(3)/2:pitch;
    if(insert.pattern==='honeycomb'){const b=panel.bounds(),w=b.max[0]-b.min[0]+2*pitch,h=b.max[1]-b.min[1]+2*pitch;for(const polygon of buildHoneycombHoles(w,h,pitch-insert.web,insert.web,0))holes.push(keep(new r.CrossSection([polygon.map(p=>[p.x+(b.min[0]+b.max[0])/2,p.y+(b.min[1]+b.max[1])/2] as [number,number])],'EvenOdd')));}
    else for(let row=0,y=bounds.min[1]-pitch;y<bounds.max[1]+pitch;y+=stepY,row++)for(let x=bounds.min[0]-pitch;x<bounds.max[0]+pitch;x+=pitch)holes.push(keep(keep(r.CrossSection.circle(rad,sides)).translate([x,y])));
    const perforations=keep(keep(r.CrossSection.union(holes)).intersect(window));
    const patterned=keep(panel.subtract(perforations)),y=s.axialClearance+(insert.acrylicBehind?s.acrylicThickness:0);
    extraParts.push(shape(up(prism(patterned,y,y+insert.thickness)),'rear-pattern','Patterned rear insert',s.backColor));
   }
   // A separate snap ring holds the stack. Its native dimples are confined to the rear lip.
   const retainer=lidForSolid(r,rearSolid,{...LID_DEFAULTS,type:'plug',thickness:1.2,depth:2,wall:1.2,gap:.15,clickBumps:true,clickBumpHeight:.3,handle:'none',leaveOpenings:false},'assembly');
   if('error'in retainer)throw Error(lidErrorMessage(retainer.error));
   keep(retainer.lid);if(retainer.clickBumps){keep(retainer.clickBumps.dimples);rearSolid=keep(rearSolid.subtract(retainer.clickBumps.dimples));}
   const ring=keep(retainer.lid.subtract(up(prism(window,-s.backThickness-1,rearFit.depth+3))));
   extraParts.push(shape(ring,'rear-retainer','Rear insert snap retainer',s.backColor));
   extraPrint.push(shape(keep(ring.rotate([180,0,0])),'print-rear-retainer','Rear insert snap retainer',s.backColor));
   const spacerTop=rearFit.depth-2;
   if(spacerTop>panelTop+.05){const ringCS=keep(panel.subtract(window));extraParts.push(shape(up(prism(ringCS,panelTop,spacerTop)),'rear-insert-spacer','Rear insert spacer',s.backColor));}
  }
  const object=s.mountObject;
  if(object){
   const source=keep(mountObjectSolid(object.source,r)),turned=keep(source.rotate([0,object.rotation,0]));
   const hasRecess=object.mode!=='screws',hasScrews=object.mode!=='recess',objectOffset=s.mountSettings?.offset??s.mounts?.[0]?.offset??0,lift=objectOffset-(hasRecess?object.pocketDepth:0);
   let mounted=keep(turned.translate([object.x,lift,-object.y]));
   const footprint=keep(keep(turned.rotate([90,0,0])).project()),placedFoot=keep(footprint.translate([object.x,object.y]));
   if(keep(placedFoot.subtract(offset(inner,-.5))).area()>.01)throw Error('Move the object fully inside the box opening.');
   if(mounted.boundingBox().max[1]>Math.min(seatY,...s.layers)-.2)throw Error('The object reaches the acrylic. Increase box depth or reduce its offset.');
   const smooth=keep(offsetOutline(placedFoot,.5));rearSolid=keep(rearSolid.subtract(up(prism(smooth,-s.backThickness,s.rearTexture?.enabled?s.rearTexture.depth+1:1))));rearSolid=keep(rearSolid.add(up(prism(smooth,-s.backThickness,0))));
   if(hasRecess){
    const base=keep(turned.intersect(up(prism(footprint,-.01,object.pocketDepth+.01)))),profile=keep(keep(base.rotate([90,0,0])).project());
    if(profile.isEmpty())throw Error('The object needs a solid base for its locating recess.');
    const pocket=keep(offsetOutline(profile,object.pocketClearance)),placed=keep(pocket.translate([object.x,object.y]));
    rearSolid=keep(rearSolid.subtract(up(prism(placed,-object.pocketDepth,.01))));
   }
   if(hasScrews)for(const [i,m]of (s.mounts??[]).entries()){
    const a=object.rotation*Math.PI/180,x=object.x+m.x*Math.cos(a)-m.y*Math.sin(a),y=object.y+m.x*Math.sin(a)+m.y*Math.cos(a),radius=m.screwDiameter/2+2;
    const material=up(prism(keep(keep(r.CrossSection.circle(radius,48)).translate([x,y])),lift+.01,lift+object.engagement+1.2));
    if(keep(material.subtract(mounted)).volume()>.02)throw Error(`Mount ${i+1} must stay inside the object, with 2 mm around the screw and 1.2 mm above its socket. Move it or reduce thread engagement.`);
    if((s.mounts??[]).slice(0,i).some(other=>Math.hypot(other.x-m.x,other.y-m.y)<(other.diameter+m.diameter)/2+1))throw Error('Mounting points overlap. Separate their bases by at least 1 mm.');
    const settings={...DEFAULT_FRAME_MOUNTING,screwDiameter:m.screwDiameter,threadPitch:m.pitch},depth=object.engagement;
    if(depth-.4<2.35*m.pitch)throw Error('Increase thread engagement to fit at least two full coarse thread turns.');
    if(objectOffset>0){const boss=keep(keep(r.CrossSection.circle(m.diameter/2,48)).translate([x,y]));rearSolid=keep(rearSolid.add(up(prism(boss,-.1,objectOffset))));}
    const borePart={...frameFastener(settings,`${id}-object-bore-${i}`,s.backThickness+lift+depth,'bore'),x,z:-y,elevation:-s.backThickness};
    mounted=keep(mounted.subtract(keep(mountObjectSolid(borePart,r))));
    const clearance=keep(keep(r.CrossSection.circle(m.screwDiameter/2+.25,48)).translate([x,y]));rearSolid=keep(rearSolid.subtract(up(prism(clearance,-s.backThickness-.1,Math.max(objectOffset,lift)+.1))));
    const length=s.backThickness+lift+depth-.4,screw=frameFastener(settings,`${id}-rear-object-screw-${i}`,length);
    extraParts.push({...screw,x,z:-y,elevation:-s.backThickness-screw.threadHeadHeight!});extraPrint.push(screw);
   }
   if(keep(mounted.intersect(bodyY)).volume()>.02)throw Error('The mounted object intersects the box walls. Adjust its position.');
   extraParts.push(shape(mounted,'mounted-object',object.source.name,object.source.color));
  }else{
  for(const [i,m]of (s.doubleSided?[]:s.mounts??[]).entries()){
   if((s.mounts??[]).slice(0,i).some(other=>Math.hypot(other.x-m.x,other.y-m.y)<(other.diameter+m.diameter)/2+1))throw Error('Mounting points overlap. Separate their bases by at least 1 mm.');
   const footprint=keep(keep(r.CrossSection.circle(m.diameter/2+.5,48)).translate([m.x,m.y]));
   const contact=up(prism(footprint,-.2,0));
   if(keep(contact.subtract(rearSolid)).volume()>.01)throw Error(`Mount ${i+1} needs solid backing beneath its entire base. Move it or widen the insert border.`);
   if(m.offset>0){const boss=keep(keep(r.CrossSection.circle(m.diameter/2,48)).translate([m.x,m.y]));rearSolid=keep(rearSolid.add(up(prism(boss,-.1,m.offset))));}
   const depth=Math.max(4.8,2.35*m.pitch+1.2),settings={...DEFAULT_FRAME_MOUNTING,screwDiameter:m.screwDiameter,threadPitch:m.pitch};
   const clearance=keep(keep(r.CrossSection.circle(m.screwDiameter/2+.25,48)).translate([m.x,m.y]));rearSolid=keep(rearSolid.subtract(up(prism(clearance,-s.backThickness-.1,m.offset+.1))));
   const screw=frameFastener(settings,`${id}-rear-mount-screw-${i}`,s.backThickness+m.offset+depth-.4);extraParts.push({...screw,x:m.x,z:-m.y,elevation:-s.backThickness-screw.threadHeadHeight!});extraPrint.push(screw);
  }
  }
  if(s.stand&&!s.doubleSided){
   const x=s.standX??0,z=-(s.standY??s.height*.28),base=keep(rearSolid.translate([-x,0,0]));
   const made=attachFrameEasel(r,base,-s.backThickness,{width:s.width,depth:s.height,standAngle:s.standAngle??30,standOpen:s.standOpen},s.height,id,keep,(solid,key,name,color)=>shape(keep(solid.translate([x,0,0])),key,name,color),-s.backThickness-8.1,z,false,true);
   rearSolid=keep(made.board.translate([x,0,0]));extraParts.push(...made.standParts);extraPrint.push(...made.standPrint);
  }
  if(s.hanger&&!s.doubleSided){
   // The safe mounting area may split at a narrow neck. All islands are valid
   // candidates: the hanger needs one safe spot, not a connected inset window.
   let region:CrossSection;
   try{region=keep(offsetOutline(inner,-10));}
   catch{throw Error('The rear keyhole needs more room inside this outline. Enlarge the box or increase Outline margin.');}
   const poly=region.toPolygons().flat(),a=s.hangerAngle*Math.PI/180;
   if(!poly.length)throw Error('No room for a blind keyhole. Enlarge the outline.');
   const point:[number,number]=s.hangerPlacement==='manual'?[s.hangerX??0,s.hangerY??0]:poly.reduce((best,p)=>(p[0]*Math.sin(a)+p[1]*Math.cos(a))>(best[0]*Math.sin(a)+best[1]*Math.cos(a))?p:best,poly[0]);
   const footprint=keep(keep(r.CrossSection.circle(8,32)).translate(point));
   if(keep(footprint.subtract(inner)).area()>.01)throw Error('Move the hanger inside the backing, at least 8 mm from its edge.');
   // Blind keyhole: an entry and shaft opening at the wall-facing back,
   // with a wider head-travel cavity under a retaining skin. No through-hole.
   const large=keep(keep(r.CrossSection.circle(3.5,32)).translate(point));
   const shaftPoint:[number,number]=[point[0]-4*Math.sin(a),point[1]-4*Math.cos(a)];
   const small=keep(keep(r.CrossSection.circle(1.8,32)).translate(shaftPoint));
   const headEnd=keep(keep(r.CrossSection.circle(3.5,32)).translate(shaftPoint));
   const travel=keep(keep(large.add(headEnd)).hull());
   const entry=keep(large.add(small));
   const engraving=s.rearTexture?.enabled&&s.rearTexture.direction==='inward'?s.rearTexture.depth:0;
   const floor=-(1.2+Math.max(engraving,s.mountObject&&s.mountObject.mode!=='screws'?s.mountObject.pocketDepth:0));
   const cut=keep(up(prism(entry,-s.backThickness-.01,floor)).add(up(prism(travel,-s.backThickness+1.2,floor))));
   const supported=keep(up(prism(footprint,-s.backThickness,-s.backThickness+.2)).subtract(rearSolid));
   if(supported.volume()>.01)throw Error('Move the hanger onto solid backing material or widen the insert border.');
   rearSolid=keep(rearSolid.subtract(cut));
  }
  for(const screw of extraParts.filter(p=>p.kind==='thread')){const screwSolid=keep(mountObjectSolid(screw,r));if(keep(screwSolid.intersect(rearSolid)).volume()>.03)throw Error('A mounting screw conflicts with the rear panel or stand hinge. Move that mounting point.');}
  const glass=offset(inner,-s.cutClearance),cutProfile=offset(glass,s.kerf/2);
  const glassShape=(z:number,key:string)=>({...shape(up(prism(glass,z,z+s.acrylicThickness)),key,'Acrylic panel',s.acrylicColor),transparent:true});
  const patternCuts:NonNullable<ShadowboxResult['patternCuts']>=[];
  const acrylic=[glassShape(seatY,'acrylic-front'),...rearAcrylic],cutProfiles:[number,number][][]=[cutProfile.toPolygons()[0],...rearCuts];
  if(s.doubleSided){acrylic.push(glassShape(s.front.depth+s.axialClearance,'acrylic-rear'));cutProfiles.push(cutProfile.toPolygons()[0]);}
  const parts=[shape(bodyY,'body','Shadowbox body',s.bodyColor),shape(frontSolid,'front','Front bezel',s.bezelColor),shape(rearSolid,'rear',s.doubleSided?'Rear bezel':'Rear lid',s.backColor)];
  // Rear-loaded extra panels use removable production spacer rings, not obstructing fixed ledges.
  for(const [i,z]of s.layers.entries()){
   const layer=s.layerOptions?.[i],thickness=shadowboxLayerThickness(s,i);
   if(layer?.mode==='patties'){
    const solid=keep(shadowboxPatternLayer(r,glass,thickness,layer.patties,s.seatWidth+s.front.gap+.5));
    parts.push(shape(keep(solid.translate([0,z,0])),`pattern-layer-${i+1}`,`Patties insert ${i+1}`,s.backColor));
    if(normalizePatties(layer.patties).tilt===0){const kernel=keep(solid.rotate([90,0,0])),section=keep(kernel.slice(thickness/2)),cut=keep(section.offset(s.kerf/2,'Round',2,48));patternCuts.push({name:`pattern-insert-${i+1}`,thickness,contours:cut.toPolygons()});}
   }else{acrylic.push(glassShape(z,`acrylic-layer-${i+1}`));cutProfiles.push(cutProfile.toPolygons()[0]);}
   const end=i+1<s.layers.length?s.layers[i+1]:seatY;
   const ring=keep(offset(inner,-s.front.gap).subtract(seat));
   parts.push(shape(up(keep(prism(ring,z+thickness,end).subtract(body))),`spacer-${i+1}`,`Acrylic spacer ${i+1}`,s.bodyColor));
  }
  if(s.layers.length){
   const ring=keep(offset(inner,-s.front.gap).subtract(seat));
   const rearDepth=s.linkedFits?s.front.depth:s.rear.depth;
   parts.push(shape(up(keep(prism(ring,rearDepth+s.axialClearance,s.layers[0]).subtract(body))),'spacer-rear','Rear acrylic spacer',s.bodyColor));
  }
  parts.push(...extraParts);
  const ground=(p:WorkplaneShape)=>({...p,x:0,z:0,elevation:0});
  const printParts=parts.map((p,i)=>{
   const solid=i===0?bodyY:i===1?frontSolid:i===2?rearSolid:undefined;
   if(!solid){const print=extraPrint.find(q=>q.name===p.name);return ground(print??p);}
   // Front remains lip DOWN and face UP. Rear outside face is DOWN; its lip prints upward.
   // These parts already have the print orientation. Reuse their validated
   // local mesh rather than decomposing and expanding the same solid twice.
   return ground({...p,id:`${id}-print-${i}`});
  });
  const warnings:string[]=[];
  for(const [name,fit,count]of [['Front',s.front,front.clickBumps?.count??0],['Rear',rearFit,rear.clickBumps?.count??0]] as const)if(fit.bumps){const requested=fit.positions?.length??fit.maxBumps;if(requested&&count<requested)warnings.push(`${name}: ${count} suitable native click positions; requested ${requested}. Move positions away from the removal notch or tight corners.`);}
  const state={...s,generatedFor:shadowboxKey(s)};
  const result={parts,printParts,acrylic,cutProfiles,patternCuts,perimeter:outer.toPolygons()[0],counts:{front:front.clickBumps?.count??0,rear:rear.clickBumps?.count??0},warnings};
  return {...result,shape:shadowboxPreview(result,state,id)};
 }finally{for(const x of owned)x.delete();}
}
export function shadowboxPreview(result:Pick<ShadowboxResult,'parts'|'printParts'|'acrylic'>,s:ShadowboxState,id:string):WorkplaneShape{
 const rearPart=(p:WorkplaneShape)=>p.id.endsWith('-rear')||p.id.includes('-rear-')||/easel|hinge pin|Printed screw/i.test(p.name);
 const hidden=(p:WorkplaneShape)=>p.id.includes('-pattern-layer-')?!s.showAcrylic:p.id.endsWith('-body')?!s.showBody:p.id.endsWith('-front')?!s.showFront:rearPart(p)?!s.showRear:!s.showBody;
 let items:WorkplaneShape[];
 if(s.view==='print'){
  let x=0;items=[...result.printParts.map((p,i)=>({...p,hidden:hidden(result.parts[i])})),...result.acrylic.map(p=>({...p,elevation:0,hidden:!s.showAcrylic}))].map(p=>{const next={...p,x:x+p.width/2,z:0,elevation:0};x+=p.width+8;return next;});
 }else items=[...result.parts.map(p=>({...p,hidden:hidden(p),elevation:(p.elevation??0)+(s.view==='exploded'?(p.id.endsWith('-front')?s.explode:rearPart(p)?-s.explode:p.id.includes('-pattern-layer-')?-s.explode*.5:0):0)})),...result.acrylic.map((p,i)=>({...p,hidden:!s.showAcrylic,elevation:(p.elevation??0)+(s.view==='exploded'?s.explode*.5*(i===0?1:-1):0)}))];
 // Bundle uses local coordinates; compensate any below-zero rear/exploded parts in its bounds.
 const minY=Math.min(...items.map(p=>p.elevation??0));
 const grouped=bundle(items.map(p=>({...p,elevation:(p.elevation??0)-minY})),id,'SVG Shadowbox');
 return {...grouped,elevation:minY,shadowbox:s};
}
