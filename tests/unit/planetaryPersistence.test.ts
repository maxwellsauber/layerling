import {describe,it,expect} from 'vitest';
import {strFromU8,unzipSync} from 'fflate';
import {exportLylProject,importLylProject} from '@/lib/lylProject';
import {DEFAULT_WORKPLANE_WORKSPACE} from '@/lib/workplaneSettings';
import {buildPlanetary} from '@/lib/planetary/geometry';
import {defaultPlanetary,planetaryKey} from '@/lib/planetary/model';
import {planetaryProject} from '@/lib/planetary/exports';
describe('planetary project and manufacturing exports',()=>{
 it('round trips parameters, component identities and manufacturing phase',async()=>{
  const shape=buildPlanetary(defaultPlanetary(),'persisted');
  const request={projectId:'planetary-test',projectName:'Planetary spinner',createdAt:1,modifiedAt:2,shapes:[shape],history:[],historyIndex:0,assets:[],snapGrid:1,placementElevation:0,workspace:DEFAULT_WORKPLANE_WORKSPACE} as Parameters<typeof exportLylProject>[0];
  const saved=await importLylProject(await exportLylProject(request)),restored=saved.shapes[0];
  expect(restored.planetary).toEqual(shape.planetary);expect(restored.planetary!.generatedFor).toBe(planetaryKey(restored.planetary!));
  expect(restored.groupedShapes!.map(p=>p.id)).toEqual(shape.groupedShapes!.map(p=>p.id));
  for(let i=0;i<8;i++)expect(restored.groupedShapes![i].importedMesh!.positions).toEqual(shape.groupedShapes![i].importedMesh!.positions);
 });
 it('exports eight independently colored parts in one registered assembly',async()=>{
  const shape=buildPlanetary(defaultPlanetary(),'print'),files=unzipSync(await planetaryProject(shape));
  const model=strFromU8(files['3D/3dmodel.model']);
  expect((model.match(/<mesh>/g)??[])).toHaveLength(8);expect((model.match(/<item /g)??[])).toHaveLength(1);
  expect((model.match(/<component /g)??[])).toHaveLength(8);
  const ids=Array.from(model.matchAll(/<(?:object|m:colorgroup|basematerials) id="(\d+)"/g),m=>m[1]);expect(new Set(ids).size).toBe(ids.length);
 });
 it('refuses stale manufacturing parameters',async()=>{
  const shape=buildPlanetary(defaultPlanetary(),'stale');shape.planetary!.diameter=80;
  await expect(planetaryProject(shape)).rejects.toThrow(/Regenerate/);
 });
});

it('persists physical-test evidence without transferring it to resized recipes',async()=>{
 const {defaultPlanetaryPrint,profileFromPlanetary,planetaryPrintWarnings,validatePlanetaryPrint}=await import('@/lib/planetary/manufacturing');
 const state=defaultPlanetary(),profile=profileFromPlanetary(state,{...defaultPlanetaryPrint(),tested:true});
 const shape=buildPlanetary({...state,manufacturing:profile},'evidence');
 const saved=await importLylProject(await exportLylProject({projectId:'evidence',projectName:'Evidence',createdAt:1,modifiedAt:2,shapes:[shape],history:[],historyIndex:0,assets:[],snapGrid:1,placementElevation:0,workspace:DEFAULT_WORKPLANE_WORKSPACE}));
 const restored=saved.shapes[0].planetary!;expect(restored.manufacturing!.testedOn).toEqual(profile.testedOn);
 expect(planetaryPrintWarnings(restored,restored.manufacturing!).join(' ')).not.toContain('different recipe');
 expect(planetaryPrintWarnings({...restored,diameter:90},restored.manufacturing!).join(' ')).toContain('different recipe');
 expect(planetaryPrintWarnings({...restored,colors:{sun:'#ffffff'}},restored.manufacturing!).join(' ')).not.toContain('different recipe');
 expect(planetaryPrintWarnings(state,{...profile,testedOn:undefined}).join(' ')).toContain('not recorded');
 expect(()=>validatePlanetaryPrint({...profile,testedOn:{geometry:'invalid',diameter:70,height:10}})).toThrow('test geometry');
});

it('rejects a viewport-stretched dedicated print export without silently changing clearances',async()=>{
 const {planetaryHasNativeScale,planetaryNativeDimensions}=await import('@/lib/planetary/manufacturingScale');
 const shape=buildPlanetary(defaultPlanetary(),'scaled'),scaled={...shape,width:shape.width*2},before=JSON.stringify(scaled);
 expect(planetaryHasNativeScale(shape)).toBe(true);expect(planetaryHasNativeScale(scaled)).toBe(false);
 await expect(planetaryProject(scaled)).rejects.toThrow('Viewport scaling');expect(JSON.stringify(scaled)).toBe(before);
 expect(planetaryHasNativeScale({...scaled,...planetaryNativeDimensions(scaled)})).toBe(true);
});
