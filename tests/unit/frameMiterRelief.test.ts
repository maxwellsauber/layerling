import {beforeAll,describe,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {defaultDisplayFrame} from '@/lib/displayFrame/model';
import {buildDisplayFrame} from '@/lib/displayFrame/geometry';
import {displayFrameArchive} from '@/lib/displayFrame/exports';
import {DEFAULT_MITER_RELIEF} from '@/lib/terrain/frameAssembly';
import {meshForShape,setManifoldAssetBase} from '@/lib/editorMeshCore';
import {exportLylProject,importLylProject} from '@/lib/lylProject';
import {DEFAULT_WORKPLANE_WORKSPACE} from '@/lib/workplaneSettings';
import {unzipSync,strFromU8} from 'fflate';
import type {WorkplaneShape} from '@/types/layerling';
let runtime:ManifoldToplevel;
beforeAll(async()=>{runtime=await manifoldModule();runtime.setup();setManifoldAssetBase(new URL('../../node_modules/manifold-3d/',import.meta.url).href);});
function solid(p:WorkplaneShape){const m=meshForShape(p),input=new runtime.Mesh({numProp:3,vertProperties:new Float32Array(m.vertices.flat()),triVerts:new Uint32Array(m.faces.flat())});input.merge();return new runtime.Manifold(input);}
describe('optional hidden miter face relief',()=>{
 it('preserves legacy geometry exactly when disabled and does not affect block assemblies',()=>{
  const s=defaultDisplayFrame(),before=buildDisplayFrame(s,'same',runtime);s.frame.miterRelief={...DEFAULT_MITER_RELIEF};expect(buildDisplayFrame(s,'same',runtime).kit).toEqual(before.kit);
  s.frame.cornerAssembly='blocks';const blocks=buildDisplayFrame(s,'same',runtime);s.frame.miterRelief.enabled=true;expect(buildDisplayFrame(s,'same',runtime).kit).toEqual(blocks.kit);
 });
 for(const depth of [.1,.25,.5])it(`recesses both faces by ${depth} mm while retaining front/back lands and mechanical interfaces`,()=>{
  const s=defaultDisplayFrame(),original=buildDisplayFrame(s,'same',runtime);s.frame.miterRelief={enabled:true,depth,contactBand:1.2};const r=buildDisplayFrame(s,'same',runtime);
  expect(r.kit.clips).toEqual(original.kit.clips);expect(r.kit.dimensions).toEqual(original.kit.dimensions);expect(r.acrylic).toEqual(original.acrylic);expect(r.backing).toEqual(original.backing);
  const band=(bottom:number,height:number)=>runtime.Manifold.cube([1000,height,1000]).translate([-500,bottom,-500]);
  for(let i=0;i<r.kit.rails.length;i++){
   const a=solid(original.kit.rails[i]),b=solid(r.kit.rails[i]),removed=a.subtract(b),added=b.subtract(a),pieces=b.decompose();
   try{
    expect(pieces).toHaveLength(1);expect(b.status()).toBe('NoError');expect(removed.volume()).toBeGreaterThan(1);expect(added.volume()).toBeLessThan(.001);
    for(const [base,height]of [[3,1.19],[r.kit.dimensions.height-1.19,1.19]]){const probe=band(base,height),cut=removed.intersect(probe);try{expect(cut.volume()).toBeLessThan(.001);}finally{probe.delete();cut.delete();}}
    // The default recess remains within a normal-distance strip at
    // each actual miter. Wider material removal would alter the rail.
    expect(removed.volume()).toBeLessThan(depth*2*40*r.kit.dimensions.height);
   }finally{[a,b,removed,added,...pieces].forEach(p=>p.delete());}
  }
  const north=solid(r.kit.rails[0]),east=solid(r.kit.rails[1]),joined=north.add(east),ow=r.kit.dimensions.outerWidth/2,oh=r.kit.dimensions.outerDepth/2;
  try{for(const sign of [-1,1])for(const [normal,occupied] of [[sign*depth/2,false],[sign*(depth+.08),true]] as const){
   const x=(4+normal)/Math.SQRT2,y=(4-normal)/Math.SQRT2,probe=runtime.Manifold.cube([.04,.04,.04],true).translate([ow-x,10,-oh+y]),hit=joined.intersect(probe);
   try{expect(hit.volume()/probe.volume()).toBeCloseTo(occupied?1:0,3);}finally{probe.delete();hit.delete();}
  }}finally{north.delete();east.delete();joined.delete();}
  for(const p of [...r.kit.printRails,...r.kit.coupon]){const m=solid(p),parts=m.decompose();try{expect(m.status()).toBe('NoError');expect(parts).toHaveLength(1);expect(p.elevation).toBe(0);}finally{m.delete();parts.forEach(v=>v.delete());}}
 });
 it('serializes the option and includes relieved production coupons in the manufacturing ZIP',async()=>{
  const s=defaultDisplayFrame();s.frame.miterRelief={enabled:true,depth:.3,contactBand:1.5};const r=buildDisplayFrame(s,'export-relief',runtime);
  const files=unzipSync(await displayFrameArchive(s,r));expect(files['corner-fit-test.3mf']).toBeDefined();expect(strFromU8(files['assembly.txt'])).toContain('Miter face relief enabled: 0.3 mm per face');
  const archive=await exportLylProject({projectId:'relief',projectName:'Relief',createdAt:1,modifiedAt:2,shapes:[r.shape],history:[],historyIndex:0,assets:[],snapGrid:1,placementElevation:0,workspace:DEFAULT_WORKPLANE_WORKSPACE} as Parameters<typeof exportLylProject>[0]);
  expect((await importLylProject(archive)).shapes[0].displayFrame!.frame.miterRelief).toEqual(s.frame.miterRelief);
 });
 it('rejects excessive relief or inadequate contact lands',()=>{
  for(const patch of [{depth:0},{depth:.6},{contactBand:.5},{contactBand:4}]){const s=defaultDisplayFrame();s.frame.miterRelief={...DEFAULT_MITER_RELIEF,enabled:true,...patch};expect(()=>buildDisplayFrame(s,'invalid',runtime)).toThrow(/Miter relief/);}
 });
});
