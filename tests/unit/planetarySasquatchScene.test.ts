// @vitest-environment jsdom
import {beforeAll,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {loadTextFonts} from '@/lib/textFonts';
import {buildSasquatchScene,sasquatchSceneProject} from '@/lib/planetary/sasquatchScene';
import {sideDriveKey} from '@/lib/planetary/sideDriveModel';
import {sideDriveIsComplete} from '@/lib/planetary/sideDriveIntegrity';
import {importLylProject} from '@/lib/lylProject';
import {inspectSideDrive} from '@/lib/planetary/sideDriveAnalysis';
let r:ManifoldToplevel;beforeAll(async()=>{r=await manifoldModule();r.setup();await loadTextFonts();});
it('builds the supplied running Sasquatch, mountain and pine scene as a real native assembly',()=>{
 const shapes=buildSasquatchScene(r),shape=shapes[0];expect(shapes).toHaveLength(5);expect(shape.name).toBe('Applied Sasquatch Mechanics');expect(sideDriveIsComplete(shape)).toBe(true);
 expect(shape.sideDrive!.artwork).toHaveLength(5);expect(shape.sideDrive!.clicker!.mode).toBe('free');expect(shape.sideDrive!.generatedFor).toBe(sideDriveKey(shape.sideDrive!));
 expect(shapes[1].importedMesh!.positions.length).toBeGreaterThan(100);expect(shape.sideDrive!.artwork![0].sourceId).toBe(shapes[1].id);
},30_000);
it('preserves linked supplied sources through native project serialization',async()=>{
 const saved=await importLylProject(await sasquatchSceneProject(r)),shape=saved.shapes[0];expect(saved.shapes).toHaveLength(5);expect(shape.sideDrive!.generatedFor).toBe(sideDriveKey(shape.sideDrive!));expect(shape.sideDrive!.artwork![2].sourceId).toBe(saved.shapes[3].id);
},30_000);
it('keeps the quiet-mode scene clear through distributed gear motion samples',()=>{
 const result=inspectSideDrive(buildSasquatchScene(r)[0],r,13);expect(result.collisions).toEqual([]);expect(result.flexContacts).toEqual([]);
},60_000);

it('builds mechanically counter-rotating planet artwork without decorations in the upper-pinion sweep',async()=>{
 const {sideDriveMotion}=await import('@/lib/planetary/sideDriveModel'),shape=buildSasquatchScene(r,true)[0],state=shape.sideDrive!,motion=sideDriveMotion(state,1);
 expect(state.concentric).toBe(true);expect(motion.planet*motion.outer!.planet).toBeLessThan(0);expect(state.artwork![0].operation).toBe('subtract');expect(state.artwork![1].target).toBe('all-outer-planets');
 const result=inspectSideDrive(shape,r,13);expect(result.collisions).toEqual([]);expect(result.flexContacts).toEqual([]);
},60_000);
it('exports the applied Sasquatch recipe as a clean kit with independently arrangeable ornaments and clicker',async()=>{
 const {buildSideDrive}=await import('@/lib/planetary/sideDrive'),{sideDrivePrintProject}=await import('@/lib/planetary/exports'),{unzipSync,strFromU8}=await import('fflate');
 const assembled=buildSasquatchScene(r)[0],before=JSON.stringify(assembled),print=buildSideDrive({...assembled.sideDrive!,layout:'print'},r,'sasquatch-print-copy'),xml=strFromU8(unzipSync(await sideDrivePrintProject(print))['3D/3dmodel.model']);
 expect(xml.match(/<item /g)).toHaveLength(28);expect(JSON.stringify(assembled)).toBe(before);
},60_000);
