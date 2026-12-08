import {beforeAll,describe,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {exportLylProject,importLylProject} from '@/lib/lylProject';
import {DEFAULT_WORKPLANE_WORKSPACE} from '@/lib/workplaneSettings';
import {defaultPlanetaryPrint} from '@/lib/planetary/manufacturing';
import {defaultPlanetary,planetaryKey,solvePlanetary,outerPlanetaryState} from '@/lib/planetary/model';
import {buildPlanetary} from '@/lib/planetary/geometry';
import {buildSideDrive} from '@/lib/planetary/sideDrive';
import {sideDriveMechanism,sideDriveKey} from '@/lib/planetary/sideDriveModel';
import {sideDriveFromPlanetary,placedSideDriveUpgrade} from '@/lib/planetary/sideDriveConversion';
let r:ManifoldToplevel;
beforeAll(async()=>{r=await manifoldModule();r.setup();});
describe('native selected-object side drive upgrade',()=>{
 it('keeps both concentric tooth trains, fit, rim and decoration options rather than using drive example defaults',()=>{
  const source=buildPlanetary({...defaultPlanetary(),outerStage:{diameter:120,planets:6,rim:3},rim:3,helix:30,normalGap:.18,sunGap:.16,ringGap:.19,firstLayerRelief:.15,edgeRelief:.3},'original',r),before=JSON.stringify(source);
  const state=sideDriveFromPlanetary(source),core=sideDriveMechanism(state);
  expect(core).toMatchObject({diameter:70,height:10,rim:3,helix:30,normalGap:.18,sunGap:.16,ringGap:.19,firstLayerRelief:.15,edgeRelief:.3,outerStage:{diameter:120,planets:6,rim:3},center:'solid'});
  for(const recipe of [(s:typeof core)=>s,outerPlanetaryState]){
   const old=solvePlanetary(recipe(source.planetary!)),next=solvePlanetary(recipe(core));expect([next.sun,next.planet,next.ring,next.module]).toEqual([old.sun,old.planet,old.ring,old.module]);
  }
  const upgraded=placedSideDriveUpgrade(source,buildSideDrive(state,r,source.id));expect(upgraded.id).toBe(source.id);expect(upgraded.groupedShapes!.find(p=>p.sideDriveRole==='mechanism')!.groupedShapes).toHaveLength(15);expect(JSON.stringify(source)).toBe(before);
 },30_000);
 it('retains artwork links without making independent scene copies and does not carry physical verification to the new architecture',()=>{
  const source=buildPlanetary(defaultPlanetary(),'art-source',r);
  const attachment={id:'badge',name:'Badge',target:'all-planets' as const,face:'front' as const,operation:'union' as const,sourceId:'existing-art',source:source.groupedShapes![2],sourceKey:'unchanged',x:0,z:0,offset:0,rotation:0,scale:.1};
  const recipe={...source.planetary!,manufacturing:{...defaultPlanetaryPrint(),tested:true},attachments:[attachment]};source.planetary={...recipe,generatedFor:planetaryKey(recipe)};
  const next=sideDriveFromPlanetary(source);expect(next.artwork![0]).toMatchObject({sourceId:'existing-art',sourceKey:'unchanged',id:'badge'});expect(next.artwork![0].source).toBe(attachment.source);expect(source.planetary.attachments![0]).toBe(attachment);expect(next.gearSettings!.manufacturing!.tested).toBe(false);expect(source.planetary.manufacturing!.tested).toBe(true);
 });
 it('rejects unsupported dimensions instead of silently clamping or replacing the source',()=>{
  const source=buildPlanetary({...defaultPlanetary(),diameter:50,opening:12},'small',r),before=JSON.stringify(source);
  expect(()=>sideDriveFromPlanetary(source)).toThrow(/diameter: choose 60/);expect(JSON.stringify(source)).toBe(before);
  source.width*=2;expect(()=>sideDriveFromPlanetary(source)).toThrow(/Restore generated size/);
 });
 it('round trips the upgraded recipe and native part identities through existing .lyl serialization',async()=>{
  const source=buildPlanetary({...defaultPlanetary(),helix:29,normalGap:.17},'persist-upgrade',r),state=sideDriveFromPlanetary(source),shape=placedSideDriveUpgrade(source,buildSideDrive(state,r,source.id));
  const project={projectId:'upgrade',projectName:'Upgraded gears',createdAt:1,modifiedAt:2,shapes:[shape],history:[],historyIndex:0,assets:[],snapGrid:1,placementElevation:0,workspace:DEFAULT_WORKPLANE_WORKSPACE};
  const restored=(await importLylProject(await exportLylProject(project))).shapes[0];
  expect(restored.sideDrive!.gearSettings).toEqual(state.gearSettings);expect(restored.sideDrive!.generatedFor).toBe(sideDriveKey(restored.sideDrive!));expect(restored.planetary).toBeUndefined();expect(restored.groupedShapes!.map(p=>p.id)).toEqual(shape.groupedShapes!.map(p=>p.id));
 },30_000);
});
