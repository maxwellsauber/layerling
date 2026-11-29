import { validateCube, cubeStaggered, cubeRailMinimumHeight } from './frameCube';
import { STRAIGHT_FRAME_INTERFACE } from './frameInterfaces';
import { buildCornerBlocks, type FrameRail } from './frameCornerBlocks';
import { frameAssembly, validateFrameAssembly, miterRelief } from './frameAssembly';
import type { CrossSection, Manifold, ManifoldToplevel } from 'manifold-3d';
import type { WorkplaneShape } from '@/types/layerling';
import type { Point, TerrainSettings } from './model';

export type FrameDimensions = {
  innerWidth:number; innerDepth:number; outerWidth:number; outerDepth:number;
  grooveDepth:number; rimThickness:number; mapElevation:number;
  lowerGrooveBottom:number; lowerGrooveTop:number;
  coverGrooveBottom:number; coverGrooveTop:number; height:number;
  acrylicWidth:number; acrylicDepth:number; acrylicElevation:number;
};
export type TerrainFrameKit = {
  mode:'print'|'laser'; dimensions:FrameDimensions; clipShoulderPull?:number; miterRelief?:{depth:number;contactBand:number}; cubeConnections?:{recessDepth:number;staggered:boolean;insideOverlap:number;slim?:boolean};
  rails:WorkplaneShape[]; clips:WorkplaneShape[]; acrylic:WorkplaneShape;
  printRails:WorkplaneShape[]; printClips:WorkplaneShape[]; coupon:WorkplaneShape[];
};
type FrameModel=Pick<TerrainSettings,'width'|'depth'|'thickness'|'frame'>;
type SolidShape=(solid:Manifold,id:string,name:string,color:string)=>WorkplaneShape;

/** The same dimensions drive CAD grooves, the acrylic object and laser files. */
export function frameDimensions(s:FrameModel,terrainTop:number,mode:'print'|'laser'):FrameDimensions {
  const f=s.frame,grooveDepth=f.rimWidth+f.clearance,rimThickness=mode==='laser'?s.thickness:f.rimThickness;
  const lowerGrooveBottom=5.4,lowerGrooveTop=lowerGrooveBottom+rimThickness+2*f.clearance;
  const mapElevation=lowerGrooveBottom+f.clearance;
  const coverGrooveBottom=Math.max(mapElevation+terrainTop+f.coverGap,lowerGrooveTop+2.8);
  const coverGrooveTop=coverGrooveBottom+f.acrylicThickness+2*f.clearance;
  return {innerWidth:s.width+2*f.clearance,innerDepth:s.depth+2*f.clearance,
    outerWidth:s.width+2*f.clearance+2*f.profileWidth,outerDepth:s.depth+2*f.clearance+2*f.profileWidth,
    grooveDepth,rimThickness,mapElevation,lowerGrooveBottom,lowerGrooveTop,coverGrooveBottom,coverGrooveTop,
    height:coverGrooveTop+2.8,acrylicWidth:s.width+2*f.rimWidth,acrylicDepth:s.depth+2*f.rimWidth,
    acrylicElevation:coverGrooveBottom+f.clearance};
}

/** Native Manifold geometry, with replaceable clips; no mesh borrowed from the reference model. */
export function buildTerrainFrame(s:FrameModel,terrainTop:number,mode:'print'|'laser',id:string,runtime:ManifoldToplevel,shape:SolidShape,options:{acrylic?:boolean}={}):TerrainFrameKit {
  validateFrameAssembly(s.frame);
  const assembly=frameAssembly(s.frame);
  const f=s.frame,d=frameDimensions(s,terrainTop,mode),owned=new Set<{delete():void}>();
  if(options.acrylic===false)d.height=Math.max(17.5,d.coverGrooveBottom+2.8);
  // Keep cosmetic face chamfers above the upper alignment key (Y=17).
  if(assembly.type==='blocks')d.height=Math.max(d.height,assembly.block.style==='cube'?cubeRailMinimumHeight(f):18.1);
  const keep=<T extends {delete():void}>(value:T):T=>{owned.add(value);return value;};
  const cs=(points:Point[])=>keep(new runtime.CrossSection([points],'EvenOdd'));
  const rect=(w:number,h:number,x=0,y=0)=>keep(keep(runtime.CrossSection.square([w,h],true)).translate([x,y]));
  const extrude=(r:CrossSection,h:number,base=0)=>keep(keep(keep(r.extrude(h)).rotate([-90,0,0])).translate([0,base,0]));
  const wood='#76543a',clipColor='#454545';
  const rails:FrameRail[]=[],bySide:number[][]=[[],[],[],[]],clips:Manifold[]=[];
  const joints:{a:number;b:number;center:Point;name:string}[]=[];
  try {
    // Mitred rails retain independent map and acrylic grooves.
    let profile=cs([[0,3],[f.profileWidth,3],[f.profileWidth,d.height],[0,d.height]]);
    for(const [bottom,top]of [[d.lowerGrooveBottom,d.lowerGrooveTop],...(options.acrylic===false?[]:[[d.coverGrooveBottom,d.coverGrooveTop]])]) {
      const slot=cs([[-.1,bottom-.4],[.4,bottom],[d.grooveDepth,bottom],[d.grooveDepth,top],[.4,top],[-.1,top+.4]]);
      profile=keep(profile.subtract(slot));
    }
    const iw=d.innerWidth/2,ih=d.innerDepth/2,ow=d.outerWidth/2,oh=d.outerDepth/2;
    const footprints:Point[][]=[
      [[-ow,oh],[ow,oh],[iw,ih],[-iw,ih]],
      [[ow,-oh],[ow,oh],[iw,ih],[iw,-ih]],
      [[-ow,-oh],[ow,-oh],[iw,-ih],[-iw,-ih]],
      [[-ow,-oh],[-ow,oh],[-iw,ih],[-iw,-ih]],
    ];
    const lengths=[d.outerWidth,d.outerDepth,d.outerWidth,d.outerDepth].map(length=>length-2*assembly.cornerLength);
    const fulls:Manifold[]=[];
    const rotations=[90,0,-90,180],origins=[[ -ow,0,-ih],[iw,0,-oh],[ow,0,ih],[-iw,0,oh]] as [number,number,number][];
    for(let side=0;side<4;side++) {
      const body=keep(keep(keep(profile.extrude(side%2===0?d.outerWidth:d.outerDepth)).rotate([0,rotations[side],0])).translate(origins[side]));
      const full=keep(body.intersect(extrude(cs(footprints[side]),d.height+1)));
      fulls.push(full);
      const count=Math.ceil(lengths[side]/(f.maxRailLength-3)),step=lengths[side]/count;
      if(lengths[side]<=0)throw Error('Corner blocks leave no room for straight rails. Reduce the extension or enlarge the opening.');
      if(assembly.type==='blocks'&&step<assembly.railMinimum)throw Error(`Dedicated corner blocks leave rails shorter than 60 mm. Use an opening at least ${Math.ceil(2*assembly.cornerLength+60-2*f.profileWidth-2*f.clearance)} mm on each side, or increase the rail length limit to avoid short segments.`);
      if(step<(assembly.type==='blocks'?assembly.railMinimum:(count===1?80:68))||(f.wallHanger&&f.hangerEdges.includes((['north','east','south','west'] as const)[side])&&step<90))throw new Error('Frame rails are too short for separate fork catches or wall hangers. Increase the maximum rail length or map dimensions.');
      for(let i=0;i<count;i++) {
        const gap=assembly.type==='blocks'?assembly.block.seamGap/2:0;
        const start=-lengths[side]/2+i*step+(i===0?gap:0),end=-lengths[side]/2+(i+1)*step-(i===count-1?gap:0);
        const strip=side%2===0?rect(end-start,d.outerDepth+2,(start+end)/2,0):rect(d.outerWidth+2,end-start,0,(start+end)/2);
        const index=rails.length;
        rails.push({solid:keep(full.intersect(extrude(strip,d.height+1))),side,name:`${['North','East','South','West'][side]} rail ${i+1} of ${count}`});bySide[side].push(index);
      }
    }
    // V4: the physically tested, end-loaded split fork. Dimensions below
    // are measured from the outside corner in the prototype's XY plane.
    // Only the insertion cams interfere (0.15 mm nominal spring preload).
    const pocketBase=8,pocketHeight=6,clipBase=pocketBase+f.clearance;
    const clipHeight=pocketHeight-2*f.clearance;
    const rounded=(w:number,h:number,x:number,y:number,r:number)=>keep(rect(w-2*r,h-2*r,x,y).offset(r,'Round',2,48));
    const low=8.6+f.clearance,high=16.4-f.clearance;
    const forkProfile=(shoulderPull:number,roundNose=false)=>{
      let fork=rounded(26,high-low,22,(low+high)/2,.55);
      if(roundNose){
        // A round end on each fork prong meets the matching blind socket.
        // Keep the proven retaining lobes and split; only round the stem tip.
        const radius=(high-low-2.6)/4,cx=12.5+STRAIGHT_FRAME_INTERFACE.noseTip-radius;
        const caps=keep(runtime.CrossSection.union([-1,1].map(sign=>keep(keep(runtime.CrossSection.circle(radius,48)).translate([cx,12.5+sign*(1.3+radius)])))));
        fork=keep(fork.intersect(keep(rect(100,100,cx-50,12.5).add(caps))));
      }
      for(const [cy,upper] of [[10.1,false],[14.9,true]] as const) {
        // Preserve the original mitered lobe. Straight clips keep the
        // head fixed and adjust only their rear retaining flank below.
        const bulb=keep(keep(runtime.CrossSection.circle(2,48)).translate([31.75-(roundNose?0:shoulderPull),cy]));
        const edge=upper?high:low,cam=31-f.clearance-f.clipClearance-shoulderPull;
        const retain=upper?cs([[cam,edge],[100,edge+100-cam],[100,-100],[cam-100,-100]]):cs([[cam,edge],[100,edge-100+cam],[100,100],[cam-100,100]]);
        // Straight clips need a retaining flank, rather than using the
        // insertion cam as their rear catch. Reference it to the socket's
        // near catch wall; do not translate the rounded head with pull.
        // A short draw-in ramp takes up pull, then a vertical land resists
        // withdrawal without continuing to squeeze the fork inward.
        let shoulder=retain;
        if(roundNose){
          const wall=12.5+STRAIGHT_FRAME_INTERFACE.catchCenter-STRAIGHT_FRAME_INTERFACE.catchLength/2;
          const root=wall-shoulderPull;
          const land=wall+.05;
          const knee=12.5+(upper?1:-1)*(STRAIGHT_FRAME_INTERFACE.tunnelWidth/2+.1);
          shoulder=upper
            ?cs([[root,edge],[land,knee],[land,100],[100,100],[100,-100],[root,-100]])
            :cs([[root,edge],[land,knee],[land,-100],[100,-100],[100,100],[root,100]]);
        }
        fork=keep(fork.add(keep(bulb.intersect(shoulder))));
      }
      return fork;
    };
    const fork=forkProfile(0);
    const split=rounded(18,2.6,28,12.5,1.2);
    const mirrored=(section:CrossSection)=>keep(section.mirror([1,-1]));
    let corner=keep(runtime.CrossSection.union([fork,mirrored(fork),keep(keep(runtime.CrossSection.circle(3.3,48)).translate([16,16]))]));
    corner=keep(corner.subtract(keep(split.add(mirrored(split)))));
    const tunnel=keep(runtime.CrossSection.union([rect(35,7.8,22.5,12.5),rect(12.5,12.5,13.75,13.75),rect(3.5,9.8,32.75,12.5)]));
    const cornerPocket=keep(tunnel.add(mirrored(tunnel)));
    // Straight splices use the same fork, rotated end-for-end, joined at
    // the root. Catch dimensions and spring preload match the corner.
    const half=keep(forkProfile(f.clipShoulderPull??.2,true).subtract(split)),shifted=keep(half.translate([-12.5,-12.5]));
    const straight=keep(shifted.add(keep(shifted.rotate(180))));
    const iface=STRAIGHT_FRAME_INTERFACE;
    // The old tunnel continued 5 mm past the clip tip, letting one half
    // swallow the clip and leaving too little fork exposed at the other end.
    // Leave 0.6 mm around the rounded noses for cam overtravel and lateral
    // spring flex; the shaft and retaining catch fit stay unchanged.
    const prongRadius=(high-low-2.6)/4,noseCenter=iface.noseTip-prongRadius;
    const pocketCap=keep(runtime.CrossSection.union([-1,1].map(sign=>keep(keep(runtime.CrossSection.circle(prongRadius+Math.max(f.clearance,iface.noseClearance),48)).translate([noseCenter,sign*(1.3+prongRadius)])))));
    const halfPocket=keep(runtime.CrossSection.union([rect(noseCenter,iface.tunnelWidth,noseCenter/2,0),pocketCap,rect(iface.catchLength,iface.catchWidth,iface.catchCenter,0)]));
    const straightPocket=keep(halfPocket.add(keep(halfPocket.rotate(180))));
    const placed=(section:CrossSection,angle:number,center:Point)=>keep(keep(section.rotate(angle)).translate(center));
    const install=(a:number,b:number,clip:CrossSection,pocket:CrossSection,center:Point,name:string,key:CrossSection,verticalOffset=0)=>{
      const cut=extrude(pocket,pocketHeight,pocketBase+verticalOffset);
      rails[a].solid=keep(rails[a].solid.subtract(cut));rails[b].solid=keep(rails[b].solid.subtract(cut));
      // Keys are added AFTER mitres and connector cuts: otherwise the
      // mitre cutter erases the projecting half of the alignment diamond.
      for(const base of [4,15]) {
        rails[b].solid=keep(rails[b].solid.subtract(extrude(keep(key.offset(f.clearance,'Miter')),2+2*f.clearance,base-f.clearance)));
        rails[a].solid=keep(rails[a].solid.add(extrude(key,2,base)));
      }
      clips.push(extrude(clip,clipHeight,clipBase+verticalOffset));joints.push({a,b,center,name});
    };
    const corners:[number,number,Point,number,string][]=[
      [bySide[0].at(-1)!,bySide[1].at(-1)!,[ow,oh],180,'NE corner'],
      [bySide[3].at(-1)!,bySide[0][0],[-ow,oh],-90,'NW corner'],
      [bySide[2][0],bySide[3][0],[-ow,-oh],0,'SW corner'],
      [bySide[1][0],bySide[2].at(-1)!,[ow,-oh],90,'SE corner'],
    ];
    const blockIndices:number[]=[];
    const blockPoses:{origin:Point;angle:number}[]=[];
    if(assembly.type==='mitered')for(const [a,b,origin,angle,name]of corners) {
      const key=placed(keep(keep(cs([[0,-3],[1.5,0],[0,3],[-1.5,0]]).rotate(-45)).translate([18,18])),angle,origin);
      install(a,b,placed(corner,angle,origin),placed(cornerPocket,angle,origin),origin,name,key);
      const relief=miterRelief(f);
      if(relief.enabled){
        // The diagonal miter face is x=y in the corner's local plane.
        // Recess both hidden faces by the requested normal distance while
        // retaining perimeter lands and the full mechanical interfaces.
        const band=relief.contactBand,limit=Math.SQRT2*f.profileWidth-band;
        const strip=keep(rect(limit-band,2*relief.depth,(limit+band)/2,0).rotate(45));
        let cut=extrude(placed(strip,angle,origin),d.height-3-2*band,3+band);
        const pocketLand=extrude(placed(keep(cornerPocket.offset(1.2,'Miter')),angle,origin),pocketHeight+2.4,pocketBase-1.2);
        cut=keep(cut.subtract(pocketLand));
        for(const base of [4,15])cut=keep(cut.subtract(extrude(keep(key.offset(1.2+f.clearance,'Miter')),4+2*f.clearance,base-1-f.clearance)));
        rails[a].solid=keep(rails[a].solid.subtract(cut));rails[b].solid=keep(rails[b].solid.subtract(cut));
      }
    }
    else {
      const blocks=buildCornerBlocks({f,d,runtime,rails,fulls,footprints,corners,straight,straightPocket,install,tools:{keep,cs,rect,extrude,placed},acrylic:options.acrylic!==false});
      blockIndices.push(...blocks.indices);blockPoses.push(...blocks.poses);
    }
    for(let side=0;side<4;side++)for(let i=1;i<bySide[side].length;i++) {
      const seam=-lengths[side]/2+i*lengths[side]/bySide[side].length;
      const center:Point=side%2===0?[seam,(side===0?1:-1)*(oh-12.5)]:[(side===1?1:-1)*(ow-12.5),seam];
      const keyCenter:Point=side%2===0?[seam,(side===0?1:-1)*(oh-3.5)]:[(side===1?1:-1)*(ow-3.5),seam];
      const angle=side%2===0?0:90;
      install(bySide[side][i-1],bySide[side][i],placed(straight,angle,center),placed(straightPocket,angle,center),center,`${['North','East','South','West'][side]} splice ${i}`,placed(keep(rect(4,4).rotate(45)),angle,keyCenter));
    }
    if(f.wallHanger) {
      // Rear opening admits a screw head; sliding toward geographic north
      // captures its shaft behind a 2 mm retaining face. A blind capsule
      // leaves room for the head without opening either panel groove.
      for(const side of [0,1,2,3]) {
        if(!f.hangerEdges.includes((['north','east','south','west'] as const)[side]))continue;
        const count=bySide[side].length,step=lengths[side]/count;
        const entryNorth=(side%2===0?ih:iw)+d.grooveDepth+5.5,seatNorth=entryNorth+4;
        const angle=[0,-90,180,90][side];
        for(let i=0;i<count;i++) {
          const x=-lengths[side]/2+(i+.5)*step;
          const circle=(radius:number,north:number)=>keep(keep(runtime.CrossSection.circle(radius,48)).translate([x,north]));
          const capsule=(radius:number)=>keep(runtime.CrossSection.union([circle(radius,entryNorth),circle(radius,seatNorth),rect(radius*2,4,x,(entryNorth+seatNorth)/2)]));
          const opening=keep(circle(3.5,entryNorth).add(capsule(1.75)));
          const cut=keep(extrude(keep(opening.rotate(angle)),2.2,2.9).add(extrude(keep(capsule(3.5).rotate(angle)),4,5)));
          // South and east rail segment numbering runs opposite to the
          // rotated north template; choose by position rather than index.
          const rail=rails[bySide[side][side===1||side===2?count-1-i:i]];
          rail.solid=keep(rail.solid.subtract(cut));
        }
      }
    }

    const checked=(solid:Manifold,key:string,name:string,color:string)=>{
      if(solid.status()!=='NoError'||solid.isEmpty())throw new Error(`Frame geometry failed validation: ${name}.`);
      return shape(solid,`${id}-${key}`,name,color);
    };
    const flat=(solid:Manifold,side:number,key:string,name:string,color=wood,edgeDown=true)=>{
      let placed=solid;
      if(side>=0) {
        if(edgeDown){
          // Align every rail's outside normal to north, then put that long
          // unbroken outside edge on the bed. Panel grooves face upward.
          placed=keep(keep(solid.rotate([0,side*90,0])).rotate([-90,0,0]));
        }else{
          // Corner blocks keep their broad display face on the bed.
          placed=keep(solid.rotate([180,0,0]));
          if(side%2===1)placed=keep(placed.rotate([0,90,0]));
        }
      }
      const result=checked(placed,key,name,color);
      return {...result,x:0,z:0,elevation:0};
    };
    const blockFlat=(index:number,key:string,name:string)=>{
      const pose=blockPoses[blockIndices.indexOf(index)];
      const normalized=keep(keep(rails[index].solid.translate([-pose.origin[0],0,pose.origin[1]])).rotate([0,-pose.angle,0]));
      return flat(normalized,0,key,name,wood,false);
    };
    const first=joints[0],crop=extrude(rect(65,65,first.center[0]-32.5,first.center[1]-32.5),d.height+1);
    const coupon=assembly.type==='mitered'?[flat(keep(rails[first.a].solid.intersect(crop)),rails[first.a].side,'coupon-a','Corner fit test A'),flat(keep(rails[first.b].solid.intersect(crop)),rails[first.b].side,'coupon-b','Corner fit test B'),flat(clips[0],-1,'coupon-clip','Corner fit test clip',clipColor)]:[
      blockFlat(blockIndices[0],'coupon-block','Corner fit test block'),
      ...joints.slice(0,2).map((joint,i)=>{
        const side=rails[joint.b].side,start=-lengths[side]/2,end=lengths[side]/2;
        const at=side%2===0?joint.center[0]:joint.center[1],dir=Math.abs(at-start)<Math.abs(at-end)?1:-1;
        const mid=at+dir*15,strip=side%2===0?rect(30,d.outerDepth+2,mid,0):rect(d.outerWidth+2,30,0,mid);
        return flat(keep(rails[joint.b].solid.intersect(extrude(strip,d.height+1))),side,`coupon-rail-${i}`,`Corner fit test rail ${i+1}`);
      }),...clips.slice(0,2).map((clip,i)=>flat(clip,-1,`coupon-clip-${i}`,`Corner fit test straight clip ${i+1}`,clipColor))];
    if(assembly.type==='blocks'&&assembly.block.style==='raised')d.height+=assembly.block.raisedOffset;
    let lift=0;
    if(assembly.type==='blocks'&&assembly.block.style==='cube'){
      const cube=validateCube(f,d.height);lift=Math.max(0,-cube.bottom);
      d.outerWidth=d.innerWidth+2*(Math.max(cube.width,cube.depth)+assembly.block.seamGap/2);
      d.outerDepth=d.innerDepth+2*(Math.max(cube.width,cube.depth)+assembly.block.seamGap/2);
      d.height=cube.top+lift;
      for(const key of ['mapElevation','lowerGrooveBottom','lowerGrooveTop','coverGrooveBottom','coverGrooveTop','acrylicElevation'] as const)d[key]+=lift;
    }
    const assembled=(solid:Manifold,key:string,name:string,color:string)=>{const part=checked(solid,key,name,color);return lift?{...part,elevation:(part.elevation??0)+lift}:part;};
    return {mode,dimensions:d,clipShoulderPull:f.clipShoulderPull??.2,...(assembly.type==='blocks'&&assembly.block.style==='cube'?{cubeConnections:{slim:assembly.block.cube?.slim??false,recessDepth:assembly.block.cube?.recessDepth??0,insideOverlap:assembly.block.cube?.insideOverlap??0,staggered:cubeStaggered(f)}}:{}),...(assembly.type==='mitered'&&miterRelief(f).enabled?{miterRelief:{depth:miterRelief(f).depth,contactBand:miterRelief(f).contactBand}}:{}),
      rails:rails.map((r,i)=>assembled(r.solid,`rail-${i}`,r.name,wood)),
      clips:clips.map((c,i)=>assembled(c,`clip-${i}`,`${joints[i].name} clip`,clipColor)),
      printRails:rails.map((r,i)=>blockIndices.includes(i)?blockFlat(i,`print-rail-${i}`,r.name):flat(r.solid,r.side,`print-rail-${i}`,r.name)),
      printClips:clips.map((c,i)=>flat(c,-1,`print-clip-${i}`,`${joints[i].name} clip`,clipColor)),coupon,
      acrylic:{id:`${id}-acrylic`,name:`Acrylic cover (${f.acrylicThickness} mm, laser cut)`,kind:'box',color:'#239ed1',transparent:true,locked:true,hidden:!f.showAcrylic,x:0,z:0,elevation:d.acrylicElevation,width:d.acrylicWidth,depth:d.acrylicDepth,height:f.acrylicThickness,size:Math.max(d.acrylicWidth,d.acrylicDepth),rotation:0},
    };
  } finally {for(const object of [...owned].reverse())object.delete();}
}
