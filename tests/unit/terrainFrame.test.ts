import {beforeAll,describe,expect,it} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {JSDOM} from 'jsdom';
import {unzipSync,strFromU8} from 'fflate';
import dem from '../fixtures/terrain/lake-singletary-dem.json';
import {defaultTerrain,normalizeTerrain,validateSettings} from '@/lib/terrain/model';
import {manufacture} from '@/lib/terrain/manufacturing';
import * as THREE from 'three';
import {createShapeObject} from '@/components/workplane/viewportShapeObjects';
import {exportLylProject,importLylProject} from '@/lib/lylProject';
import {DEFAULT_WORKPLANE_WORKSPACE} from '@/lib/workplaneSettings';
import {frameDimensions} from '@/lib/terrain/frame';
import {manufacturingArchive,arrangeFrameParts} from '@/lib/terrain/exports';
import {meshForShape,setManifoldAssetBase} from '@/lib/editorMeshCore';
import type {WorkplaneShape} from '@/types/layerling';
let runtime:ManifoldToplevel;
beforeAll(async()=>{runtime=await manifoldModule();runtime.setup();setManifoldAssetBase(new URL('../../node_modules/manifold-3d/',import.meta.url).href);});
function state(){const t=defaultTerrain();t.settings.mode='print';t.settings.area={...dem.area};t.settings.width=180;t.settings.depth=120;t.settings.resolution=9;t.settings.frame.enabled=true;t.settings.frame.maxRailLength=300;for(const category of Object.values(t.settings.features))category.enabled=false;t.source={dem};return t;}
function solid(part:WorkplaneShape){const m=meshForShape(part),input=new runtime.Mesh({numProp:3,vertProperties:new Float32Array(m.vertices.flat()),triVerts:new Uint32Array(m.faces.flat())});input.merge();return new runtime.Manifold(input);}
describe('native terrain display frame',()=>{
 it('migrates old projects without enabling a frame and validates fabrication limits',()=>{const t=state();delete (t.settings as Partial<typeof t.settings>).frame;const restored=normalizeTerrain(t);expect(restored.settings.frame.enabled).toBe(false);expect(restored.settings.frame.acrylicThickness).toBe(3);const invalid=state();invalid.settings.frame.profileWidth=8;expect(()=>validateSettings(invalid.settings)).toThrow(/frame/);});
 it('generates the mounting rim, four keyed rails, replaceable clips and a real acrylic object',()=>{
  const t=state(),r=manufacture(t,'frame-test',runtime),kit=r.frameKits![0],d=kit.dimensions;
  expect(r.printable!.width).toBeCloseTo(188,4);expect(r.printable!.depth).toBeCloseTo(128,4);
  expect(kit.rails).toHaveLength(4);expect(kit.clips).toHaveLength(4);expect(kit.coupon).toHaveLength(3);
  for(const clip of kit.clips){expect(clip.height).toBeCloseTo(5.6);expect(clip.elevation).toBeCloseTo(8.2);}
  expect(kit.acrylic.kind).toBe('box');expect(kit.acrylic.color).toBe('#239ed1');expect(kit.acrylic.height).toBe(3);expect(kit.acrylic.width).toBe(188);expect(kit.acrylic.depth).toBe(128);
  expect(d.lowerGrooveTop-d.lowerGrooveBottom).toBeCloseTo(3.4);expect(d.coverGrooveTop-d.coverGrooveBottom).toBeCloseTo(3.4);
  const print=r.patch.groupedShapes!.find(c=>c.name==='3D Print')!;
  expect(kit.acrylic.elevation!-(print.elevation!+r.printable!.height)).toBeGreaterThanOrEqual(t.settings.frame.coverGap);
  expect(r.patch.groupedShapes!.some(c=>c.id===kit.acrylic.id)).toBe(true);
  for(const p of [...kit.rails,...kit.clips,...kit.printRails,...kit.printClips,...kit.coupon]){const s=solid(p);try{expect(s.status()).toBe('NoError');expect(s.volume()).toBeGreaterThan(0);}finally{s.delete();}}
  for(const p of [...kit.printRails,...kit.printClips])expect(p.elevation).toBe(0);
 });
 it('keeps the rim, cover, alignment keys and clips clear of the assembled rails',()=>{
  const t=state(),r=manufacture(t,'frame-clearances',runtime),kit=r.frameKits![0],rails=kit.rails.map(solid),clips=kit.clips.map(solid),cover=solid(kit.acrylic);
  const map=solid({...r.printable!,elevation:kit.dimensions.mapElevation});
  try{for(let i=0;i<rails.length;i++){
   for(let j=i+1;j<rails.length;j++){const overlap=rails[i].intersect(rails[j]);try{expect(overlap.volume()).toBeLessThan(1e-4);}finally{overlap.delete();}}
   for(const other of [cover,map]){const overlap=rails[i].intersect(other);try{expect(overlap.volume()).toBeLessThan(1e-4);}finally{overlap.delete();}}
   for(const clip of clips){const overlap=rails[i].intersect(clip);try{expect(overlap.volume()).toBeLessThan(.3);}finally{overlap.delete();}}
   // Last north rail can slide in after the map and cover, without forcing
   // the keyed joints through the neighbouring rails.
   for(const step of [.25,.5,1,2,4]){const moving=rails[0].translate([0,0,-step]);try{for(const other of [...rails.slice(1),map,cover]){const overlap=moving.intersect(other);try{expect(overlap.volume()).toBeLessThan(1e-4);}finally{overlap.delete();}}}finally{moving.delete();}}
  }}finally{for(const o of [...rails,...clips,cover,map])o.delete();}
 });
 it('preserves V4 fork engagement and keeps the tunnels enclosed at the rear',()=>{
  const kit=manufacture(state(),'v4-cams',runtime).frameKits![0],clip=solid(kit.clips[0]),rail=solid(kit.rails[1]);
  const contact=clip.intersect(rail),withdrawn=rail.translate([0,0,.15]),catching=clip.intersect(withdrawn);
  const d=kit.dimensions;
  // Prototype catch: (31.75,10.1), measured from the NE outside corner.
  const rearProbe=runtime.Manifold.cylinder(.2,.8,.8,24).rotate([-90,0,0]).translate([d.outerWidth/2-12.5,3.1,-(d.outerDepth/2-31.75)]);
  const rear=rail.intersect(rearProbe);
  try{
   const components=clip.decompose();try{expect(components).toHaveLength(1);}finally{components.forEach(part=>part.delete());}
   expect(contact.volume()).toBeGreaterThan(.05);expect(contact.volume()).toBeLessThan(.3);
   expect(catching.volume()).toBeGreaterThan(contact.volume());
   expect(rear.volume()).toBeGreaterThan(.3);
  }finally{for(const m of [clip,rail,contact,withdrawn,catching,rearProbe,rear])m.delete();}
 });
 it('retains projecting alignment keys, independent of the mitre cutter',()=>{
  const kit=manufacture(state(),'v4-keys',runtime).frameKits![0],north=solid(kit.rails[0]),east=solid(kit.rails[1]);
  const center=[kit.dimensions.outerWidth/2-18,kit.dimensions.outerDepth/2-18];
  // Probe on the east side of the diagonal seam, inside the north rail's
  // positive key, at both registration levels.
  for(const y of [4.5,15.5]){
   const probe=runtime.Manifold.cube([.2,.2,.2]).translate([center[0]+.15,y,-center[1]]),a=north.intersect(probe),b=east.intersect(probe);
   try{expect(a.volume()).toBeGreaterThan(.007);expect(b.volume()).toBeLessThan(1e-5);}finally{probe.delete();a.delete();b.delete();}
  }
  north.delete();east.delete();
 });
 it('migrates narrow framed projects and rejects overlapping connector tunnels',()=>{
  const t=state();t.settings.frame.profileWidth=14;
  const restored=normalizeTerrain(t);expect(restored.settings.frame.profileWidth).toBe(26);expect(()=>validateSettings(restored.settings)).not.toThrow();
  restored.settings.frame.maxRailLength=60;
  expect(()=>manufacture(restored,'too-short',runtime)).toThrow(/too short/);
 });
 it('keeps the largest map rim clear of the corner keys and cover',()=>{
  const t=state();t.settings.frame.rimWidth=10;t.settings.frame.profileWidth=32;
  const r=manufacture(t,'wide-rim-forks',runtime),kit=r.frameKits![0],map=solid({...r.printable!,elevation:kit.dimensions.mapElevation}),cover=solid(kit.acrylic);
  try{for(const p of kit.rails){const rail=solid(p);try{for(const other of [map,cover]){const overlap=rail.intersect(other);try{expect(overlap.volume()).toBeLessThan(1e-4);}finally{overlap.delete();}}}finally{rail.delete();}}}finally{map.delete();cover.delete();}
 });
 it('splits long rails, seats laser bottom layers, and packs parts without overlap',()=>{
  const t=state();t.settings.width=300;t.settings.depth=200;t.settings.frame.maxRailLength=150;const r=manufacture(t,'split-frame',runtime),kit=r.frameKits![0];
  expect(kit.rails.length).toBeGreaterThan(4);expect(kit.clips.length).toBe(kit.rails.length);
  for(const p of kit.printRails)expect(p.width).toBeLessThanOrEqual(150.001);
  const assembledRails=kit.rails.map(solid),assembledClips=kit.clips.map(solid);
  try{for(const rail of assembledRails)for(const clip of assembledClips){const overlap=rail.intersect(clip);try{expect(overlap.volume()).toBeLessThan(.75);}finally{overlap.delete();}}}
  finally{for(const part of [...assembledRails,...assembledClips])part.delete();}
  const plates=arrangeFrameParts(kit.printRails,162);
  for(const plate of plates)for(let i=0;i<plate.length;i++)for(let j=i+1;j<plate.length;j++){const a=plate[i],b=plate[j];expect(Math.abs(a.x-b.x)>=(a.width!+b.width!)/2+3.999||Math.abs(a.z-b.z)>=(a.depth!+b.depth!)/2+3.999).toBe(true);}
  const s=state().settings;s.thickness=4;expect(frameDimensions(s,32,'laser').rimThickness).toBe(4);
 });
 it('removes mid-side seams when the rail limit is increased for a larger bed',()=>{
  const t=state();t.settings.width=300;t.settings.depth=200;t.settings.frame.maxRailLength=220;
  const split=manufacture(t,'large-bed',runtime);expect(split.frameKits![0].rails.length).toBeGreaterThan(4);
  t.settings.frame.maxRailLength=400;validateSettings(t.settings);
  const continuous=manufacture(t,'large-bed',runtime),kit=continuous.frameKits![0];
  expect(kit.rails).toHaveLength(4);expect(kit.clips).toHaveLength(4);
  expect(continuous.printable).toBe(split.printable);
  for(const rail of kit.printRails)expect(rail.width).toBeLessThanOrEqual(400);
  t.settings.frame.maxRailLength=600;expect(()=>validateSettings(t.settings)).not.toThrow();
 });
 it('cuts a blind keyhole with a retaining face, correct hanging direction and no split-seam hole',()=>{
  const t=state();t.settings.frame.profileWidth=26;t.settings.frame.maxRailLength=400;
  const plain=manufacture(t,'hanger',runtime);t.settings.frame.wallHanger=true;
  const framed=manufacture(t,'hanger',runtime),kit=framed.frameKits![0];
  expect(framed.printable).toBe(plain.printable);
  const rail=solid(kit.rails[0]),uncut=solid(plain.frameKits![0].rails[0]);
  const entry=kit.dimensions.innerDepth/2+kit.dimensions.grooveDepth+5.5;
  const probe=(north:number,y:number,radius:number)=>runtime.Manifold.cylinder(.15,radius,radius,32).rotate([-90,0,0]).translate([0,y,-north]);
  try{
   expect(uncut.volume()-rail.volume()).toBeGreaterThan(100);
   for(const [north,y,radius,clear] of [[entry,3.2,3,true],[entry+4,3.2,1.5,true],[entry+4,6,3,true],[entry+4,3.2,3,false],[entry+4,9.5,1,false]] as const){
    const p=probe(north,y,radius),intersection=rail.intersect(p);
    try{expect(intersection.volume()>1e-4).toBe(!clear);}finally{p.delete();intersection.delete();}
   }
   expect(rail.status()).toBe('NoError');
  }finally{rail.delete();uncut.delete();}
  t.settings.width=300;t.settings.depth=200;t.settings.frame.maxRailLength=150;
  const split=manufacture(t,'hanger-split',runtime).frameKits![0];
  for(const top of split.rails.filter(r=>r.name.startsWith('North'))){const m=solid(top);try{expect(m.status()).toBe('NoError');expect(m.volume()).toBeGreaterThan(0);}finally{m.delete();}}
 });
 it('places independent keyholes on every selected edge with each slot pointing outward',()=>{
  const t=state();t.settings.frame.profileWidth=26;t.settings.frame.maxRailLength=400;t.settings.frame.wallHanger=true;t.settings.frame.hangerEdges=[];
  const plain=manufacture(t,'hanger-edges',runtime).frameKits![0];
  t.settings.frame.hangerEdges=['north','east','south','west'];
  const all=manufacture(t,'hanger-edges',runtime).frameKits![0];
  for(let side=0;side<4;side++){
   const before=solid(plain.rails[side]),after=solid(all.rails[side]);
   const radial=(side%2===0?all.dimensions.innerDepth:all.dimensions.innerWidth)/2+all.dimensions.grooveDepth+5.5+4;
   const pos=side===0?[0,3.2,-radial]:side===1?[radial,3.2,0]:side===2?[0,3.2,radial]:[-radial,3.2,0];
   const probe=runtime.Manifold.cylinder(.15,1.5,1.5,32).rotate([-90,0,0]).translate(pos as [number,number,number]),overlap=after.intersect(probe);
   try{expect(before.volume()-after.volume()).toBeGreaterThan(100);expect(overlap.volume()).toBeLessThan(1e-4);expect(after.status()).toBe('NoError');}
   finally{before.delete();after.delete();probe.delete();overlap.delete();}
  }
  t.settings.frame.hangerEdges=['east'];
  const one=manufacture(t,'hanger-edges',runtime).frameKits![0];
  for(let side=0;side<4;side++){const a=solid(plain.rails[side]),b=solid(one.rails[side]);try{expect(a.volume()-b.volume()).toBeCloseTo(side===1?solidVolume(all.rails[side],plain.rails[side]):0,3);}finally{a.delete();b.delete();}}
  function solidVolume(cut:WorkplaneShape,uncut:WorkplaneShape){const a=solid(uncut),b=solid(cut);try{return a.volume()-b.volume();}finally{a.delete();b.delete();}}
 });
 it('reuses geographic geometry when only the frame profile changes',()=>{
  const t=state(),first=manufacture(t,'frame-cache',runtime),source=t.source;t.settings.frame.profileWidth=30;
  const edited=manufacture(t,'frame-cache',runtime);expect(edited.printable).toBe(first.printable);expect(t.source).toBe(source);expect(edited.frameKits![0].dimensions.outerWidth-first.frameKits![0].dimensions.outerWidth).toBe(8);
 });
 it('uses the native viewport and round trips the complete frame and acrylic in a project',async()=>{
  const t=state();t.settings.frame.wallHanger=true;t.settings.frame.hangerEdges=['east','west'];t.settings.frame.profileWidth=26;t.settings.frame.maxRailLength=400;const result=manufacture(t,'frame-project',runtime),parent=result.patch as WorkplaneShape,object=createShapeObject(parent,false,undefined,false);object.updateMatrixWorld(true);
  const size=new THREE.Box3().setFromObject(object,true).getSize(new THREE.Vector3());
  expect(size.x).toBeCloseTo(parent.width!,3);expect(size.z).toBeCloseTo(parent.depth!,3);expect(size.y).toBeCloseTo(parent.height,3);
  const archive=await exportLylProject({projectId:'frame-test',projectName:'Frame test',createdAt:1700000000000,modifiedAt:1700000000001,shapes:[parent],history:[],historyIndex:0,assets:[],snapGrid:1,placementElevation:0,workspace:DEFAULT_WORKPLANE_WORKSPACE} as Parameters<typeof exportLylProject>[0]);
  const restored=await importLylProject(archive),shape=restored.shapes[0];expect(shape.terrain!.settings.frame).toEqual(t.settings.frame);expect(shape.groupedShapes!.find(c=>c.name?.startsWith('Acrylic cover'))?.height).toBe(3);expect(shape.groupedShapes!.find(c=>c.name?.startsWith('Display frame'))?.groupedShapes).toHaveLength(8);
 });
 it('exports frame plates, a connector coupon and registered millimeter acrylic cut files',async()=>{
  const t=state(),r=manufacture(t,'frame-export',runtime),files=unzipSync(await manufacturingArchive(t,r));
  expect(files['frame-print/rails-plate-1.3mf']).toBeDefined();expect(files['frame-print/clips-plate-1.3mf']).toBeDefined();expect(files['frame-print/corner-fit-test-plate-1.3mf']).toBeDefined();
  const document=new JSDOM(strFromU8(files['frame-print/acrylic-cover.svg']),{contentType:'text/xml'}).window.document;
  expect(document.documentElement.getAttribute('width')).toBe('188mm');expect(document.documentElement.getAttribute('height')).toBe('128mm');expect(document.querySelector('path')!.getAttribute('d')).toMatch(/Z$/);
  expect(strFromU8(files['frame-print/acrylic-cover.dxf'])).toContain('$INSUNITS\n70\n4');
  expect(strFromU8(files['frame-print/assembly.txt'])).toContain('PETG');
 });
 it('shares dedicated corner blocks between printed terrain and laser stacks, including exports',async()=>{
  const t=state();t.settings.mode='both';t.settings.frame.cornerAssembly='blocks';
  const r=manufacture(t,'terrain-blocks',runtime);expect(r.frameKits).toHaveLength(2);
  for(const kit of r.frameKits!){
   expect(kit.rails.filter(p=>p.name.includes(' corner block '))).toHaveLength(4);expect(kit.clips).toHaveLength(8);expect(kit.coupon).toHaveLength(5);
   expect(kit.dimensions.innerWidth).toBeCloseTo(180.4);expect(kit.dimensions.innerDepth).toBeCloseTo(120.4);
  }
  const files=unzipSync(await manufacturingArchive(t,r));
  for(const mode of ['print','laser']){
   const list=JSON.parse(strFromU8(files[`frame-${mode}/parts-list.json`])) as {file:string;quantity:number}[];
   expect(list.find(p=>p.file.includes('Corner-block'))!.quantity).toBe(4);expect(list.find(p=>p.file.includes('Straight-connector'))!.quantity).toBe(8);
   expect(files[`frame-${mode}/corner-fit-test-plate-1.3mf`]).toBeDefined();
  }
 });

});
