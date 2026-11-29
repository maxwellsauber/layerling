import {beforeAll,describe,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {defaultDisplayFrame} from '@/lib/displayFrame/model';
import {buildDisplayFrame} from '@/lib/displayFrame/geometry';
import {displayFrameArchive} from '@/lib/displayFrame/exports';
import {displayFramePreview} from '@/lib/displayFrame/preview';
import {framePartCatalog} from '@/lib/terrain/frameParts';
import {exportLylProject,importLylProject} from '@/lib/lylProject';
import {DEFAULT_WORKPLANE_WORKSPACE} from '@/lib/workplaneSettings';
import {unzipSync,strFromU8} from 'fflate';
import {DEFAULT_CORNER_BLOCK} from '@/lib/terrain/frameAssembly';
import {meshForShape,setManifoldAssetBase} from '@/lib/editorMeshCore';
import type {WorkplaneShape} from '@/types/layerling';
let runtime:ManifoldToplevel;
beforeAll(async()=>{runtime=await manifoldModule();runtime.setup();setManifoldAssetBase(new URL('../../node_modules/manifold-3d/',import.meta.url).href);});
function state(){const s=defaultDisplayFrame();s.width=220;s.depth=260;s.frame.cornerAssembly='blocks';s.frame.cornerBlock={...DEFAULT_CORNER_BLOCK};return s;}
function solid(p:WorkplaneShape){const m=meshForShape(p),input=new runtime.Mesh({numProp:3,vertProperties:new Float32Array(m.vertices.flat()),triVerts:new Uint32Array(m.faces.flat())});input.merge();return new runtime.Manifold(input);}
describe('dedicated frame corner blocks',()=>{
 for(const style of ['square','rounded','chamfered','raised'] as const)it(`makes connected, nonintersecting ${style} blocks with matching continuous grooves`,()=>{
  const s=state();s.frame.cornerBlock!.style=style;const r=buildDisplayFrame(s,'blocks',runtime),k=r.kit;
  expect(k.rails).toHaveLength(8);expect(k.clips).toHaveLength(8);expect(k.coupon).toHaveLength(5);
  const parts=k.rails.map(solid),clips=k.clips.map(solid),coupons=k.coupon.map(solid),cover=solid(k.acrylic),board=solid(r.backing);
  try{
   for(const part of [...parts,...clips,...coupons]){const pieces=part.decompose();try{expect(part.status()).toBe('NoError');expect(pieces).toHaveLength(1);}finally{pieces.forEach(p=>p.delete());}}
   for(let i=0;i<parts.length;i++){
    for(const other of [...parts.slice(i+1),cover,board]){const v=parts[i].intersect(other);try{expect(v.volume()).toBeLessThan(.001);}finally{v.delete();}}
    for(const clip of clips){const v=parts[i].intersect(clip);try{expect(v.volume()).toBeLessThan(.75);}finally{v.delete();}}
   }
  }finally{[...parts,...clips,...coupons,cover,board].forEach(p=>p.delete());}
 });
 it('uses exactly the existing straight splice clip throughout, including segmented rails',()=>{
  const s=state();s.width=420;s.frame.maxRailLength=180;const blocks=buildDisplayFrame(s,'segmented',runtime).kit;
  const railCount=blocks.rails.length-4;expect(blocks.clips).toHaveLength(8+railCount-4);
  const old=defaultDisplayFrame();old.width=420;old.frame.maxRailLength=180;
  const miter=buildDisplayFrame(old,'original-splices',runtime).kit;
  const source=miter.printClips.find(p=>p.name.includes(' splice '))!;
  const canonical=(p:WorkplaneShape)=>{
   let a=solid(p);if(p.depth>p.width){const b=a.rotate([0,90,0]);a.delete();a=b;}
   const min=a.boundingBox().min,b=a.translate(min.map(v=>-v) as [number,number,number]);a.delete();return b;
  };
  const expected=canonical(source);
  try{for(const p of blocks.printClips){const actual=canonical(p),a=actual.subtract(expected),b=expected.subtract(actual);try{expect(actual.volume()).toBeCloseTo(expected.volume(),2);expect(a.volume()+b.volume()).toBeLessThan(.02);}finally{actual.delete();a.delete();b.delete();}}}finally{expected.delete();}
  for(const p of blocks.printRails)expect(Math.max(p.width,p.depth)).toBeLessThanOrEqual(180.001);
  const catalog=framePartCatalog([...blocks.printRails,...blocks.printClips]);expect(catalog.filter(p=>p.file.includes('Straight-connector'))).toHaveLength(1);expect(catalog.find(p=>p.file.includes('Straight-connector'))!.quantity).toBe(blocks.clips.length);
 });
 it('keeps rails, connectors and panel sizes unchanged when changing decorative styles',()=>{
  const s=state(),original=buildDisplayFrame(s,'same',runtime);
  for(const style of ['rounded','chamfered','raised'] as const){
   s.frame.cornerBlock!.style=style;const r=buildDisplayFrame(s,'same',runtime);
   expect(r.acrylic).toEqual(original.acrylic);expect(r.backing).toEqual(original.backing);
   expect(r.kit.printRails.slice(0,4)).toEqual(original.kit.printRails.slice(0,4));expect(r.kit.printClips).toEqual(original.kit.printClips);
  }
 });
 it('exports one reusable block and clip file with correct quantities and a five-part production test',async()=>{
  const s=state(),r=buildDisplayFrame(s,'export',runtime),files=unzipSync(await displayFrameArchive(s,r,'h2d'));
  const list=JSON.parse(strFromU8(files['parts-list.json'])) as {file:string;quantity:number}[];
  expect(list.filter(p=>p.file.includes('Corner-block'))).toHaveLength(1);expect(list.find(p=>p.file.includes('Corner-block'))!.quantity).toBe(4);
  expect(list.find(p=>p.file.includes('Straight-connector'))!.quantity).toBe(8);
  for(const p of list)expect(files[p.file]).toBeDefined();expect(files['corner-fit-test.3mf']).toBeDefined();
  expect(strFromU8(files['assembly.txt'])).toContain('Dedicated corner blocks');
  const blocks=r.kit.printRails.filter(p=>p.name.includes(' corner block ')).map(solid);
  try{for(const b of blocks.slice(1)){const a=b.subtract(blocks[0]),c=blocks[0].subtract(b);try{expect(a.volume()+c.volume()).toBeLessThan(.001);}finally{a.delete();c.delete();}}}finally{blocks.forEach(b=>b.delete());}
  const exploded=displayFramePreview({...r.shape,displayFrame:{...r.shape.displayFrame!,exploded:true}});
  const i=r.shape.groupedShapes!.findIndex(p=>p.name.includes(' corner block '));expect(exploded.groupedShapes![i].x).not.toBe(r.shape.groupedShapes![i].x);
  const archive=await exportLylProject({projectId:'corner-blocks',projectName:'Corner blocks',createdAt:1,modifiedAt:2,shapes:[r.shape],history:[],historyIndex:0,assets:[],snapGrid:1,placementElevation:0,workspace:DEFAULT_WORKPLANE_WORKSPACE} as Parameters<typeof exportLylProject>[0]);
  const restored=(await importLylProject(archive)).shapes[0];expect(restored.displayFrame).toEqual(r.shape.displayFrame);
 });
 it('rejects undersized corners, invalid decorations and rails instead of shrinking connectors',()=>{
  for(const patch of [{extension:27},{radius:40,style:'rounded'},{chamfer:40,style:'chamfered'},{seamGap:2},{seamChamfer:2},{raisedOffset:0,style:'raised'}]){
   const s=state();Object.assign(s.frame.cornerBlock!,patch);expect(()=>buildDisplayFrame(s,'bad',runtime)).toThrow(/corner|seam/i);
  }
  const small=state();small.width=80;expect(()=>buildDisplayFrame(small,'small',runtime)).toThrow(/rail/);
  const tooLong=state();tooLong.frame.maxRailLength=90;tooLong.frame.cornerBlock!.extension=80;expect(()=>buildDisplayFrame(tooLong,'long',runtime)).toThrow(/length/);
 });
 it('preserves legacy miter geometry across assembly switches',()=>{
  const s=defaultDisplayFrame(),before=buildDisplayFrame(s,'switch',runtime);s.frame.cornerAssembly='blocks';buildDisplayFrame(s,'switch',runtime);s.frame.cornerAssembly='mitered';const after=buildDisplayFrame(s,'switch',runtime);
  expect(after.kit).toEqual(before.kit);expect(before.kit.coupon).toHaveLength(3);
 });

 it('regenerates manufacturing extremes without changing rail orientation or making disconnected solids',()=>{
  for(const [width,board,acrylic,clearance,gap,chamfer,extension] of [[26,1,1,.1,0,0,28],[50,10,10,.4,.6,1,40]]){
   const s=state();s.width=390;s.depth=470;s.boardThickness=board;s.frame.profileWidth=width;s.frame.acrylicThickness=acrylic;s.frame.clearance=clearance;s.frame.maxRailLength=180;s.frame.cornerBlock={...DEFAULT_CORNER_BLOCK,extension,seamGap:gap,seamChamfer:chamfer};
   for(const cover of [true,false]){
    s.acrylic=cover;const r=buildDisplayFrame(s,'limits',runtime);
    for(const p of [...r.kit.printRails,...r.kit.printClips,...r.kit.coupon]){const m=solid(p),parts=m.decompose();try{expect(m.status()).toBe('NoError');expect(parts,p.name).toHaveLength(1);expect(p.elevation).toBe(0);}finally{parts.forEach(c=>c.delete());m.delete();}}
    const rails=r.kit.printRails.filter(p=>p.name.includes(' rail '));expect(rails.every(p=>p.width>p.depth)).toBe(true);
   }
  }
 });

});
