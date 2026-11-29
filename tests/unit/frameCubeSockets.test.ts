import {beforeAll,describe,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {defaultDisplayFrame} from '@/lib/displayFrame/model';
import {buildDisplayFrame} from '@/lib/displayFrame/geometry';
import {cubeDimensions,preserveCubeSize} from '@/lib/terrain/frameCube';
import {displayFrameArchive} from '@/lib/displayFrame/exports';
import {exportLylProject,importLylProject} from '@/lib/lylProject';
import {DEFAULT_WORKPLANE_WORKSPACE} from '@/lib/workplaneSettings';
import {unzipSync,strFromU8} from 'fflate';
import {DEFAULT_CORNER_BLOCK} from '@/lib/terrain/frameAssembly';
import {meshForShape,setManifoldAssetBase} from '@/lib/editorMeshCore';
import type {WorkplaneShape} from '@/types/layerling';
let runtime:ManifoldToplevel;
beforeAll(async()=>{runtime=await manifoldModule();runtime.setup();setManifoldAssetBase(new URL('../../node_modules/manifold-3d/',import.meta.url).href);});
function state(){const s=defaultDisplayFrame();s.width=180;s.depth=220;s.margin=50;s.frame.profileWidth=26;s.frame.cornerAssembly='blocks';s.frame.cornerBlock={...DEFAULT_CORNER_BLOCK,style:'cube',cube:{size:55,recessDepth:2}};return s;}
function solid(p:WorkplaneShape){const m=meshForShape(p),input=new runtime.Mesh({numProp:3,vertProperties:new Float32Array(m.vertices.flat()),triVerts:new Uint32Array(m.faces.flat())});input.merge();return new runtime.Manifold(input);}
describe('narrow rails and recessed cube connections',()=>{
 for(const width of [26,35,47,50])it(`makes ${width} mm rails seat in closed sockets with clear staggered clips`,()=>{
  const s=state();s.frame.profileWidth=width;const r=buildDisplayFrame(s,'socket',runtime),k=r.kit,parts=k.rails.map(solid),clips=k.clips.map(solid),board=solid(r.backing),cover=solid(k.acrylic);
  expect(s.margin).toBe(50);expect(k.rails).toHaveLength(8);expect(k.coupon).toHaveLength(5);
  try{
   for(let i=0;i<parts.length;i++){
    const pieces=parts[i].decompose();try{expect(parts[i].status()).toBe('NoError');expect(pieces,k.rails[i].name).toHaveLength(1);}finally{pieces.forEach(p=>p.delete());}
    for(const other of [...parts.slice(i+1),board,cover]){const overlap=parts[i].intersect(other);try{expect(overlap.volume(),`${k.rails[i].name} overlaps body`).toBeLessThan(.01);}finally{overlap.delete();}}
    for(const clip of clips){const overlap=parts[i].intersect(clip);try{expect(overlap.volume(),`${k.rails[i].name} overlaps clip`).toBeLessThan(.75);}finally{overlap.delete();}}
   }
   if(width<49){
    const lift=k.dimensions.mapElevation-(5.4+s.frame.clearance),ow=s.width/2+s.frame.clearance+width,oh=s.depth/2+s.frame.clearance+width;
    const web=runtime.Manifold.cube([.5,1.8,.5],true).translate([ow-12.5,lift+15,-oh+12.5]),material=parts[4].intersect(web);
    try{expect(material.volume()).toBeCloseTo(.45,3);}finally{web.delete();material.delete();}
   }
   for(let i=0;i<clips.length;i++)for(const other of clips.slice(i+1)){const overlap=clips[i].intersect(other);try{expect(overlap.volume()).toBeLessThan(.001);}finally{overlap.delete();}}
   for(const p of [...k.printRails,...k.printClips,...k.coupon]){const m=solid(p),pieces=m.decompose();try{expect(m.status()).toBe('NoError');expect(pieces,p.name).toHaveLength(1);expect(p.elevation).toBe(0);}finally{m.delete();pieces.forEach(p=>p.delete());}}
  }finally{[...parts,...clips,board,cover].forEach(p=>p.delete());}
  // 2 mm of rail enters each cube, without shrinking the opening or panels.
  expect(k.printRails[0].width).toBeCloseTo(s.width+2*s.frame.clearance+4+s.frame.cornerBlock!.seamGap,3);
  expect(k.acrylic.width).toBe(188);expect(k.acrylic.depth).toBe(228);
  if(width<49)expect(Math.abs(k.clips[0].elevation!-k.clips[1].elevation!)).toBeCloseTo(8,3);
 });
 for(const edge of ['sharp','rounded','chamfered'] as const)it(`covers the inside junction with a shifted ${edge} cube body and no rail/panel interference`,()=>{
  const s=state(),before=buildDisplayFrame(s,'cover',runtime);
  s.frame.cornerBlock!.cube={...s.frame.cornerBlock!.cube,insideOverlap:2,edge,edgeSize:1};
  const r=buildDisplayFrame(s,'cover',runtime),k=r.kit,bodies=k.rails.map(solid),panels=[solid(r.backing),solid(k.acrylic)];
  try{
   for(let i=4;i<8;i++){
    const pieces=bodies[i].decompose();try{expect(pieces).toHaveLength(1);}finally{pieces.forEach(p=>p.delete());}
    expect(bodies[i].status()).toBe('NoError');
    expect(k.rails[i].width).toBeCloseTo(55,3);expect(k.rails[i].depth).toBeCloseTo(55,3);expect(k.rails[i].height).toBeCloseTo(55,3);
    for(const other of [...bodies.slice(0,4),...panels]){const intersection=bodies[i].intersect(other);try{expect(intersection.volume()).toBeLessThan(.001);}finally{intersection.delete();}}
   }
   // Probe the previously exposed opening-side junction on the first corner.
   const P=s.frame.profileWidth,ow=s.width/2+s.frame.clearance+P,oh=s.depth/2+s.frame.clearance+P;
   const lift=k.dimensions.mapElevation-(5.4+s.frame.clearance),c=cubeDimensions(s.frame,k.rails[0].height+3);
   const probe=runtime.Manifold.cube([1,.5,1],true).translate([ow-P-1,lift+k.rails[0].height+3+s.frame.clearance+.5,-oh+P+1]);
   const covered=bodies[4].intersect(probe);try{expect(covered.volume()).toBeCloseTo(.5,4);}finally{probe.delete();covered.delete();}
   for(let i=0;i<4;i++)expect(k.rails[i]).toEqual(before.kit.rails[i]);
   expect(k.acrylic).toEqual(before.kit.acrylic);expect(k.clips).toEqual(before.kit.clips);
   for(const part of [...k.printRails.slice(4),...k.coupon]){const m=solid(part),pieces=m.decompose();try{expect(m.status()).toBe('NoError');expect(pieces).toHaveLength(1);expect(part.elevation).toBe(0);}finally{m.delete();pieces.forEach(p=>p.delete());}}
  }finally{[...bodies,...panels].forEach(p=>p.delete());}
 });
 for(const width of [26,50])it(`slims ${width} mm rails and blocks while preserving clips, panels and assembly`,async()=>{
  const s=state();s.frame.profileWidth=width;s.frame.cornerBlock!.cube!.insideOverlap=2;
  const old=buildDisplayFrame(s,'slim',runtime);s.frame.cornerBlock!.cube!.slim=true;
  const next=buildDisplayFrame(s,'slim',runtime),parts=next.kit.rails.map(solid),clips=next.kit.clips.map(solid),panels=[solid(next.backing),solid(next.kit.acrylic)];
  try{
   expect(next.kit.printRails[4].height).toBeLessThan(old.kit.printRails[4].height-20);
   expect(next.kit.printRails[4].width).toBeCloseTo(old.kit.printRails[4].width);
   expect(next.backing.width).toBe(old.backing.width);expect(next.kit.acrylic.width).toBe(old.kit.acrylic.width);
   let oldVolume=0,newVolume=0;for(const part of old.kit.rails){const m=solid(part);oldVolume+=m.volume();m.delete();}
   for(let i=0;i<parts.length;i++){
    newVolume+=parts[i].volume();const pieces=parts[i].decompose();try{expect(pieces,next.kit.rails[i].name).toHaveLength(1);}finally{pieces.forEach(p=>p.delete());}
    for(const other of [...parts.slice(i+1),...panels]){const overlap=parts[i].intersect(other);try{expect(overlap.volume()).toBeLessThan(.01);}finally{overlap.delete();}}
    for(const clip of clips){const overlap=parts[i].intersect(clip);try{expect(overlap.volume()).toBeLessThan(.75);}finally{overlap.delete();}}
   }
   expect(newVolume).toBeLessThan(oldVolume*.85);
   for(let i=0;i<clips.length;i++){
    const before=solid(old.kit.printClips[i]),after=solid(next.kit.printClips[i]),delta=before.subtract(after),reverse=after.subtract(before);
    try{expect(delta.volume()+reverse.volume()).toBeLessThan(.001);}finally{[before,after,delta,reverse].forEach(p=>p.delete());}
    for(const other of clips.slice(i+1)){const overlap=clips[i].intersect(other);try{expect(overlap.volume()).toBeLessThan(.001);}finally{overlap.delete();}}
   }
   if(width===26)expect(Math.abs(next.kit.clips[0].elevation!-next.kit.clips[1].elevation!)).toBeCloseTo(7.2);
   const archive=unzipSync(await displayFrameArchive(s,next));expect(JSON.parse(strFromU8(archive['settings.json'])).frame.cornerBlock.cube.slim).toBe(true);
   for(const p of [...next.kit.printRails,...next.kit.printClips,...next.kit.coupon]){const m=solid(p),pieces=m.decompose();try{expect(m.status()).toBe('NoError');expect(pieces).toHaveLength(1);expect(p.elevation).toBe(0);}finally{m.delete();pieces.forEach(p=>p.delete());}}
  }finally{[...parts,...clips,...panels].forEach(p=>p.delete());}
 });
 it('validates overlap and its roof clearance',()=>{
  for(const insideOverlap of [-1,7,NaN]){const s=state();s.frame.cornerBlock!.cube!.insideOverlap=insideOverlap;expect(()=>buildDisplayFrame(s,'invalid',runtime)).toThrow(/overlap/i);}
  const s=state();s.frame.cornerBlock!.cube={size:55,recessDepth:0,insideOverlap:2,frontOffset:0};expect(()=>buildDisplayFrame(s,'invalid',runtime)).toThrow(/overlap|material/i);
 });
 it('takes up axial shoulder slack without widening clips or changing rail and cube pockets',()=>{
  const s=state();s.frame.clipShoulderPull=0;const old=buildDisplayFrame(s,'shoulders',runtime);s.frame.clipShoulderPull=.2;const next=buildDisplayFrame(s,'shoulders',runtime);
  expect(next.kit.rails).toEqual(old.kit.rails);expect(next.backing).toEqual(old.backing);expect(next.kit.acrylic).toEqual(old.kit.acrylic);
  const a=solid(old.kit.clips[0]),b=solid(next.kit.clips[0]),bounds=a.boundingBox(),mid=bounds.min.map((v,i)=>(v+bounds.max[i])/2),mask=runtime.Manifold.cube([33.8,20,20],true).translate(mid as [number,number,number]);
  try{
   const aa=a.intersect(mask),bb=b.intersect(mask),delta=aa.subtract(bb),reverse=bb.subtract(aa);
   try{expect(delta.volume()+reverse.volume()).toBeLessThan(.0001);}finally{[aa,bb,delta,reverse].forEach(p=>p.delete());}
   for(let i=0;i<3;i++){expect(b.boundingBox().min[i]).toBeCloseTo(bounds.min[i],3);expect(b.boundingBox().max[i]).toBeCloseTo(bounds.max[i],3);}
   let oldContact=0,newContact=0;
   for(const rail of next.kit.rails){const host=solid(rail),ca=a.intersect(host),cb=b.intersect(host);try{oldContact+=ca.volume();newContact+=cb.volume();}finally{[host,ca,cb].forEach(p=>p.delete());}}
   expect(newContact).toBeGreaterThan(oldContact+.005);expect(newContact).toBeLessThan(1.5);
   const pieces=b.decompose();try{expect(pieces).toHaveLength(1);}finally{pieces.forEach(p=>p.delete());}
  }finally{[a,b,mask].forEach(p=>p.delete());}
  for(const pull of [-.1,.5,NaN]){s.frame.clipShoulderPull=pull;expect(()=>buildDisplayFrame(s,'bad-shoulder',runtime)).toThrow(/shoulder pull/);}
 });
 it('retains independently chosen chunky cube size when rails are narrowed',()=>{
  const s=state();s.frame.profileWidth=47;s.frame.cornerBlock!.cube=undefined;const before=buildDisplayFrame(s,'chunky',runtime),next=preserveCubeSize(s.frame,before.shape);
  expect(cubeDimensions(next).size).toBe(55);s.frame={...next,profileWidth:26};s.frame.cornerBlock!.cube!.recessDepth=2;
  const after=buildDisplayFrame(s,'chunky',runtime);expect(after.kit.printRails[4].height).toBeCloseTo(55);expect(s.margin).toBe(50);
 });
 it('rejects recesses without enough wall and body material',()=>{
  for(const patch of [{recessDepth:7},{recessDepth:2,size:29},{recessDepth:2,frontOffset:0}]){const s=state();Object.assign(s.frame.cornerBlock!.cube!,patch);expect(()=>buildDisplayFrame(s,'invalid',runtime)).toThrow(/recess|material|dimensions/i);}
 });
 it('exports and reopens the recessed production kit with the same reusable straight clips',async()=>{
  const s=state();s.frame.cornerBlock!.cube!.insideOverlap=2;const r=buildDisplayFrame(s,'socket-export',runtime),files=unzipSync(await displayFrameArchive(s,r)),list=JSON.parse(strFromU8(files['parts-list.json'])) as {file:string;quantity:number}[];
  expect(list.find(p=>p.file.includes('Corner-block-cube'))!.quantity).toBe(4);expect(list.find(p=>p.file.includes('Straight-connector'))!.quantity).toBe(8);expect(strFromU8(files['assembly.txt'])).toContain('Cube rail recess: 2 mm');expect(files['corner-fit-test.3mf']).toBeDefined();
  const archive=await exportLylProject({projectId:'socket',projectName:'Socket',createdAt:1,modifiedAt:2,shapes:[r.shape],history:[],historyIndex:0,assets:[],snapGrid:1,placementElevation:0,workspace:DEFAULT_WORKPLANE_WORKSPACE} as Parameters<typeof exportLylProject>[0]);
  const loaded=(await importLylProject(archive)).shapes[0];expect(loaded.displayFrame).toEqual(r.shape.displayFrame);
  const corners=r.kit.printRails.filter(p=>p.name.includes(' corner block ')).map(solid);
  try{for(const corner of corners.slice(1)){const a=corner.subtract(corners[0]),b=corners[0].subtract(corner);try{expect(a.volume()+b.volume()).toBeLessThan(.001);}finally{a.delete();b.delete();}}}finally{corners.forEach(p=>p.delete());}
 });
 for(const recessDepth of [0,6])it(`keeps sockets and panel grooves valid at ${recessDepth} mm recess with segmented rails`,()=>{
  const s=state();s.width=390;s.depth=410;s.frame.maxRailLength=160;s.frame.cornerBlock!.cube!.recessDepth=recessDepth;s.frame.cornerBlock!.cube!.edge='rounded';s.frame.cornerBlock!.cube!.edgeSize=2;
  const r=buildDisplayFrame(s,'socket-limits',runtime);expect(r.kit.clips.length).toBeGreaterThan(8);
  for(const p of [...r.kit.printRails,...r.kit.printClips]){const m=solid(p),pieces=m.decompose();try{expect(m.status()).toBe('NoError');expect(pieces,p.name).toHaveLength(1);expect(Math.max(p.width,p.depth)).toBeLessThanOrEqual(160);}finally{m.delete();pieces.forEach(p=>p.delete());}}
 });

});
