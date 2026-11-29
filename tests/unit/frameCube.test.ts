import {beforeAll,describe,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {defaultDisplayFrame} from '@/lib/displayFrame/model';
import {buildDisplayFrame} from '@/lib/displayFrame/geometry';
import {displayFrameArchive} from '@/lib/displayFrame/exports';
import {cubeDimensions,COPLANAR_CUBE_RAIL_WIDTH} from '@/lib/terrain/frameCube';
import {frameAssembly,DEFAULT_CORNER_BLOCK} from '@/lib/terrain/frameAssembly';
import {meshForShape,setManifoldAssetBase} from '@/lib/editorMeshCore';
import {exportLylProject,importLylProject} from '@/lib/lylProject';
import {manufacture} from '@/lib/terrain/manufacturing';
import {defaultTerrain} from '@/lib/terrain/model';
import dem from '../fixtures/terrain/lake-singletary-dem.json';
import {DEFAULT_WORKPLANE_WORKSPACE} from '@/lib/workplaneSettings';
import {unzipSync,strFromU8} from 'fflate';
import type {WorkplaneShape} from '@/types/layerling';
let runtime:ManifoldToplevel;
beforeAll(async()=>{runtime=await manifoldModule();runtime.setup();setManifoldAssetBase(new URL('../../node_modules/manifold-3d/',import.meta.url).href);});
function state(){const s=defaultDisplayFrame();s.width=180;s.depth=220;s.frame.profileWidth=COPLANAR_CUBE_RAIL_WIDTH;s.frame.cornerAssembly='blocks';s.frame.cornerBlock={...DEFAULT_CORNER_BLOCK,style:'cube'};return s;}
function solid(p:WorkplaneShape){const m=meshForShape(p),input=new runtime.Mesh({numProp:3,vertProperties:new Float32Array(m.vertices.flat()),triVerts:new Uint32Array(m.faces.flat())});input.merge();return new runtime.Manifold(input);}
describe('geometric Cube frame corners',()=>{
 for(const edge of ['sharp','rounded','chamfered'] as const)it(`builds an actual solid ${edge} cube with hidden, nonintersecting interfaces`,()=>{
  const s=state();s.frame.cornerBlock!.cube={edge};const r=buildDisplayFrame(s,'cube',runtime),k=r.kit,c=cubeDimensions(s.frame,18.1);
  expect(c.width).toBe(c.depth);expect(c.width).toBe(c.height);expect(frameAssembly(s.frame).cornerLength).toBe(s.frame.profileWidth);
  expect(k.rails).toHaveLength(8);expect(k.clips).toHaveLength(8);expect(k.coupon).toHaveLength(5);expect(k.coupon[0].importedMesh).toEqual(k.printRails[4].importedMesh);
  const parts=k.rails.map(solid),clips=k.clips.map(solid),cover=solid(k.acrylic),board=solid(r.backing);
  const opening=runtime.Manifold.cube([k.dimensions.innerWidth-.02,200,k.dimensions.innerDepth-.02],true).translate([0,70,0]);
  try{
   const ow=s.width/2+s.frame.clearance+s.frame.profileWidth,oh=s.depth/2+s.frame.clearance+s.frame.profileWidth,lift=k.dimensions.mapElevation-(5.4+s.frame.clearance);
   const web=runtime.Manifold.cube([2,4,2],true).translate([ow-18.45,lift+11,-oh+18.45]),material=parts[4].intersect(web);
   try{expect(material.volume()).toBeCloseTo(16,3);}finally{web.delete();material.delete();}
   for(let i=0;i<clips.length;i++)for(const other of clips.slice(i+1)){const overlap=clips[i].intersect(other);try{expect(overlap.volume()).toBeLessThan(.001);}finally{overlap.delete();}}
   for(const [i,part]of parts.entries()){
    const pieces=part.decompose();try{expect(pieces,k.rails[i].name).toHaveLength(1);expect(part.status()).toBe('NoError');}finally{pieces.forEach(p=>p.delete());}
    if(i>=4){expect(part.volume()).toBeGreaterThan(c.width*c.height*c.depth*.9);expect(part.boundingBox().min[1]).toBeCloseTo(0,3);}
    for(const other of [...parts.slice(i+1),board,cover,opening]){const overlap=part.intersect(other);try{expect(overlap.volume(),k.rails[i].name).toBeLessThan(.001);}finally{overlap.delete();}}
    for(const clip of clips){const overlap=part.intersect(clip);try{expect(overlap.volume()).toBeLessThan(.75); /* Includes the existing preloaded retaining shoulders. */}finally{overlap.delete();}}
   }
   for(const p of [...k.printRails,...k.printClips,...k.coupon]){const m=solid(p),pieces=m.decompose();try{expect(m.status()).toBe('NoError');expect(pieces).toHaveLength(1);expect(p.elevation).toBe(0);}finally{pieces.forEach(x=>x.delete());m.delete();}}
  }finally{[...parts,...clips,cover,board,opening].forEach(p=>p.delete());}
 });
 it('preserves panel dimensions and rail print orientation, and segments at the actual cube faces',()=>{
  const s=state(),cube=buildDisplayFrame(s,'same',runtime);s.frame.cornerBlock!.style='square';const profile=buildDisplayFrame(s,'same',runtime);
  expect(cube.acrylic!.width).toBe(profile.acrylic!.width);expect(cube.acrylic!.depth).toBe(profile.acrylic!.depth);expect(cube.backing.width).toBe(profile.backing.width);expect(cube.backing.depth).toBe(profile.backing.depth);
  expect(cube.kit.printRails[0].width).toBeCloseTo(s.width+2*s.frame.clearance-s.frame.cornerBlock!.seamGap,3);expect(cube.kit.printRails[0].width).toBeGreaterThan(cube.kit.printRails[0].depth);
  s.frame.cornerBlock!.style='cube';s.frame.maxRailLength=150;const split=buildDisplayFrame(s,'split',runtime).kit;
  expect(split.clips.length).toBe(8+split.rails.length-8);for(const p of split.printRails)expect(Math.max(p.width,p.depth)).toBeLessThanOrEqual(150);
 });
 it('supports independent dimensions and front offset without moving the connection faces',()=>{
  const s=state(),base=buildDisplayFrame(s,'rect',runtime);s.frame.cornerBlock!.cube={independent:true,width:60,depth:70,height:65,frontOffset:8};
  const rect=buildDisplayFrame(s,'rect',runtime);expect(rect.kit.printRails.slice(0,4)).toEqual(base.kit.printRails.slice(0,4));expect(rect.kit.printClips).toEqual(base.kit.printClips);
  expect(rect.kit.printRails[4].height).toBeCloseTo(65,3);expect(rect.kit.dimensions.outerWidth).toBeGreaterThan(base.kit.dimensions.outerWidth);
 });
 it('rejects overlapping pockets and insufficient body/edge/offset material without changing clips',()=>{
  const narrow=state();narrow.frame.profileWidth=25;expect(()=>buildDisplayFrame(narrow,'narrow',runtime)).toThrow(/26 mm|Widen|frame/i);
  for(const cube of [{size:40},{size:55,frontOffset:50},{size:55,edge:'rounded',edgeSize:10},{independent:true,width:40},{independent:true,height:15}]){const s=state();Object.assign(s.frame.cornerBlock!,{cube});expect(()=>buildDisplayFrame(s,'invalid',runtime)).toThrow(/cube|block/i);}
 });
 it('exports reusable cube and clip files, production test, exact panel cuts and parametric project data',async()=>{
  const s=state();s.frame.cornerBlock!.cube={size:56,edge:'chamfered'};const r=buildDisplayFrame(s,'export-cube',runtime),files=unzipSync(await displayFrameArchive(s,r));
  const list=JSON.parse(strFromU8(files['parts-list.json'])) as {file:string;quantity:number}[];
  expect(list.find(p=>p.file.includes('Corner-block-cube'))!.quantity).toBe(4);expect(list.find(p=>p.file.includes('Straight-connector'))!.quantity).toBe(8);expect(files['corner-fit-test.3mf']).toBeDefined();
  expect(strFromU8(files['acrylic-cover.svg'])).toContain('188mm');
  const archive=await exportLylProject({projectId:'cube',projectName:'Cube',createdAt:1,modifiedAt:2,shapes:[r.shape],history:[],historyIndex:0,assets:[],snapGrid:1,placementElevation:0,workspace:DEFAULT_WORKPLANE_WORKSPACE} as Parameters<typeof exportLylProject>[0]);
  const restored=(await importLylProject(archive)).shapes[0];expect(restored.displayFrame).toEqual(r.shape.displayFrame);
 });
 it('keeps both manufacturing views separated despite protruding cubes of different sizes',()=>{
  const t=defaultTerrain();t.settings.area={...dem.area};t.settings.width=180;t.settings.depth=120;t.settings.resolution=9;t.settings.mode='both';t.settings.frame={...state().frame,enabled:true};t.source={dem};for(const feature of Object.values(t.settings.features))feature.enabled=false;
  const r=manufacture(t,'cube-terrain',runtime);expect(r.frameKits).toHaveLength(2);
  const hardware=r.patch.groupedShapes!.filter(p=>p.name.startsWith('Display frame'));
  expect(hardware).toHaveLength(2);expect(hardware[1].x-hardware[1].width/2-(hardware[0].x+hardware[0].width/2)).toBeCloseTo(10,3);
  for(const kit of r.frameKits!){expect(kit.rails.filter(p=>p.name.includes('corner block (cube)'))).toHaveLength(4);expect(kit.coupon).toHaveLength(5);}
 });

});
