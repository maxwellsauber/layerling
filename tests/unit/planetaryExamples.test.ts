// @vitest-environment jsdom
import {beforeAll,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {planetaryExampleProject} from '@/lib/planetary/examples';
import {importLylProject} from '@/lib/lylProject';
import {planetaryKey} from '@/lib/planetary/model';
let r:ManifoldToplevel;beforeAll(async()=>{r=await manifoldModule();r.setup();});
for(const example of ['classic','orbiting-artwork','kinetic-logo','product-family','concentric','hand-crank'] as const)it(`opens the editable ${example} project`,async()=>{
 const saved=await importLylProject(await planetaryExampleProject(example,r)),shape=saved.shapes[0];
 expect(shape.planetary!.generatedFor).toBe(planetaryKey(shape.planetary!));expect(shape.groupedShapes).toHaveLength(example==='concentric'?15:8);
 if(example==='orbiting-artwork'||example==='kinetic-logo'){expect(saved.shapes).toHaveLength(2);expect(shape.planetary!.attachments![0].sourceId).toBe(saved.shapes[1].id);}
 if(example==='hand-crank'){expect(shape.planetary!.crank?.reach).toBe(20);expect(shape.groupedShapes![1].name).toContain('hand crank');}
 if(example==='product-family'){expect(shape.parameterBindings?.planetaryDiameter).toBeTruthy();expect(saved.history[0].variables).toHaveLength(2);}
},30_000);

it('opens a real Cranky kinetic display with linked editable sources and no sampled collisions',async()=>{
 const {sideDriveKey}=await import('@/lib/planetary/sideDriveModel'),{inspectSideDrive}=await import('@/lib/planetary/sideDriveAnalysis');
 const saved=await importLylProject(await planetaryExampleProject('cranky-kinetic-display',r)),shape=saved.shapes[0];
 expect(saved.shapes).toHaveLength(3);expect(shape.sideDrive!.display?.height).toBe(60);expect(shape.sideDrive!.generatedFor).toBe(sideDriveKey(shape.sideDrive!));
 expect(shape.sideDrive!.artwork![0].sourceId).toBe(saved.shapes[1].id);expect(shape.sideDrive!.artwork![1].sourceId).toBe(saved.shapes[2].id);expect(saved.shapes[1].kind).toBe('star');expect(saved.shapes[2].kind).toBe('text');
 expect(inspectSideDrive(shape,r,9).collisions).toEqual([]);
},60_000);
