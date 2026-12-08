// @vitest-environment jsdom
import {beforeAll,describe,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {strFromU8,unzipSync} from 'fflate';
import {defaultPlanetary,solvePlanetary,planetarySolutions,planetaryKey,planetaryParameterPatch,type PlanetaryState} from '@/lib/planetary/model';
import {buildPlanetary} from '@/lib/planetary/geometry';
import {makePlanetaryAttachment,refreshPlanetaryAttachments} from '@/lib/planetary/attachments';
import {needsPlanetaryReferenceRefresh,refreshPlanetaryReferences} from '@/lib/planetary/references';
import {planetaryMass,inspectPlanetaryMotion} from '@/lib/planetary/analysis';
import {planetaryCoupons,planetaryCalibrationArchive} from '@/lib/planetary/calibration';
import {recolorPlanetary} from '@/lib/planetary/colors';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
import {exportLylProject,importLylProject} from '@/lib/lylProject';
import {DEFAULT_WORKPLANE_WORKSPACE} from '@/lib/workplaneSettings';
import type {WorkplaneShape} from '@/types/layerling';
let r:ManifoldToplevel;beforeAll(async()=>{r=await manifoldModule();r.setup();});
const cube=(patch:Partial<WorkplaneShape>={}):WorkplaneShape=>({id:'art',name:'Artwork',kind:'box',width:3,depth:3,height:3,size:3,x:100,z:100,elevation:0,rotation:0,color:'#ff0000',...patch});
function decorated(target:'sun'|'all-planets'='sun'){const source=cube(),a={...makePlanetaryAttachment(source,'attachment'),target};const state={...defaultPlanetary(),center:'solid' as const,attachments:[a]};return {source,a,state,shape:buildPlanetary(state,'art-spinner',r)};}
describe('expanded gear solving',()=>{
 it('keeps the printed reference solution stable and honors explicit locks',()=>{
  const s=defaultPlanetary(),q=solvePlanetary(s);expect([q.sun,q.planet,q.ring]).toEqual([33,18,69]);
  expect(solvePlanetary({...s,sunTeeth:q.sun,planetTeeth:q.planet,ringTeeth:q.ring,lockedModule:q.module,ratio:q.ratio})).toEqual(q);
  expect(()=>solvePlanetary({...s,ringTeeth:68,sunTeeth:33,planetTeeth:18})).toThrow(/locks/);
  expect(planetarySolutions(s)).toHaveLength(8);
 });
 it('computes independent pair gaps without moving planet centers or clamping tooth compensation',()=>{
  const s=defaultPlanetary(),a=solvePlanetary(s),b=solvePlanetary({...s,sunGap:.25,ringGap:.2});
  expect(b.orbit).toBeCloseTo(a.orbit);expect((b.sunBacklash+b.backlash)/2*Math.cos(Math.PI/9)).toBeCloseTo(.25);
  expect((b.ringBacklash+b.backlash)/2*Math.cos(Math.PI/9)).toBeCloseTo(.2);
 });
 for(const patch of [{center:'pinch'},{grip:'fluted',gripDepth:.8},{profile:'round'},{diameter:90,planets:4},{height:15,rim:5,normalGap:.2}] as Partial<PlanetaryState>[])it(`makes connected, manifold solids for ${JSON.stringify(patch)}`,()=>{
  const shape=buildPlanetary({...defaultPlanetary(),...patch},'variant',r);
  for(const p of shape.groupedShapes!){const body=mountObjectSolid(p,r);try{expect(body.status()).toBe('NoError');const pieces=body.decompose();expect(pieces.length).toBe(1);pieces.forEach(p=>p.delete());}finally{body.delete();}}
 });
 it('exposes existing variable-compatible numeric patches and rejects fractional planets',()=>{
  const shape=buildPlanetary(defaultPlanetary(),'bound');const patch=planetaryParameterPatch(shape,'planetaryDiameter',90);
  expect(patch.planetary!.diameter).toBe(90);expect(patch.planetary!.normalGap).toBe(shape.planetary!.normalGap);
  expect(()=>planetaryParameterPatch(shape,'planetaryPlanets',3.2)).toThrow();
 });
});
describe('artwork and references',()=>{
 it('unions artwork into one component without changing source placement or other meshes',()=>{
  const {source,shape,state}=decorated();expect(source.x).toBe(100);expect(source.z).toBe(100);expect(shape.groupedShapes).toHaveLength(8);
  const base=buildPlanetary({...state,attachments:undefined},'base');expect(shape.groupedShapes![0].height).toBeGreaterThan(base.groupedShapes![0].height);
  expect(planetaryKey(state).length).toBeLessThan(2000);
 });
 it('repeats artwork on planets and preserves the stable component count',()=>{const {shape}=decorated('all-planets');expect(shape.groupedShapes).toHaveLength(8);expect(shape.groupedShapes![2].height).toBeGreaterThan(10);});
 it('rejects floating artwork and leaves disconnected sources intact',()=>{
  const {state}=decorated();expect(()=>buildPlanetary({...state,attachments:state.attachments.map(a=>({...a,x:100}))},'bad',r)).toThrow(/overlap/);
 });
 it('preserves removed targets as unresolved definitions',()=>{
  const a={...makePlanetaryAttachment(cube(),'art'),target:'planet-6' as const};
  expect(()=>buildPlanetary({...defaultPlanetary(),planets:3,attachments:[a]},'bad',r)).toThrow(/unresolved/);
  expect(a.target).toBe('planet-6');
 });
 it('refreshes only changed sources and retains missing sources until explicitly detached',async()=>{
  const {source,shape,state}=decorated();expect(refreshPlanetaryAttachments(state,[source])).toBe(state);
  const changed={...source,height:4};expect(needsPlanetaryReferenceRefresh([changed,shape])).toBe(true);
  let builds=0;const refreshed=await refreshPlanetaryReferences([changed,shape],async(s,id)=>{builds++;return buildPlanetary(s,id,r);});expect(builds).toBe(1);expect(refreshed[1].planetary!.attachments![0].source.height).toBe(4);
  const missing=await refreshPlanetaryReferences([shape],async()=>{throw Error('Must retain last valid geometry');});expect(missing[0].planetary!.attachments![0].unresolved).toMatch(/missing/);
  expect(missing[0].groupedShapes).toBe(shape.groupedShapes);
 });
 it('serializes artwork as regular mesh assets and restores the exact generation marker',async()=>{
  const {shape}=decorated();const request={projectId:'art-project',projectName:'Kinetic art',createdAt:1,modifiedAt:2,shapes:[shape],history:[],historyIndex:0,assets:[],snapGrid:1,placementElevation:0,workspace:DEFAULT_WORKPLANE_WORKSPACE} as Parameters<typeof exportLylProject>[0];
  const bytes=await exportLylProject(request),files=unzipSync(bytes),json=strFromU8(files['project.json']);expect(json).not.toContain('"positions":');expect(json).toContain('planetarySourceNodeIds');
  const saved=(await importLylProject(bytes)).shapes[0];expect(saved.planetary!.generatedFor).toBe(planetaryKey(saved.planetary!));
  expect(saved.planetary!.attachments![0].source.importedMesh!.positions).toEqual(shape.planetary!.attachments![0].source.importedMesh!.positions);
 });
});
describe('inspection, calibration and appearance',()=>{
 it('estimates positive solid mass including artwork with finite reflected inertia',()=>{
  const base=buildPlanetary({...defaultPlanetary(),center:'solid'},'mass'),art=decorated().shape;
  const a=planetaryMass(base),b=planetaryMass(art);expect(b.mass).toBeGreaterThan(a.mass);expect(b.reflectedInertia).toBeGreaterThan(0);expect(b.mass).toBeCloseTo(b.volume*1.24/1000,8);
 });
 it('samples a fixed-sun motion trajectory without touching manufacturing data',()=>{
  const shape=buildPlanetary(defaultPlanetary(),'check'),before=JSON.stringify(shape),result=inspectPlanetaryMotion(shape,r,4);expect(result.collisions).toEqual([]);expect(result.samples).toBe(4);expect(JSON.stringify(shape)).toBe(before);
 },30_000);
 it('generates bounded real captive miniature coupons and a results archive',async()=>{
  const coupons=planetaryCoupons(defaultPlanetary(),'normalGap',.16,.24,.04);expect(coupons).toHaveLength(3);expect(coupons[0].shape.groupedShapes).toHaveLength(5);
  expect(()=>planetaryCoupons(defaultPlanetary(),'normalGap',.1,.4,.01)).toThrow(/eight/);
  const files=unzipSync(await planetaryCalibrationArchive(defaultPlanetary(),'normalGap',.18,.22,.04,r));expect(files['RESULTS.csv']).toBeTruthy();expect(Object.keys(files).filter(p=>p.endsWith('.3mf'))).toHaveLength(3);expect(files['Calibration-plate.3mf']).toBeTruthy();
  const plate=strFromU8(unzipSync(files['Calibration-plate.3mf'])['3D/3dmodel.model']);
  expect(plate.match(/<build>([\s\S]*?)<\/build>/)![1].match(/<item /g)).toHaveLength(2);
  expect([...plate.matchAll(/<components>(.*?)<\/components>/g)].map(m=>(m[1].match(/<component /g)??[]).length)).toEqual([5,5]);
 },30_000);
 it('changes colors without regenerating or copying mesh arrays',()=>{
  const shape=buildPlanetary(defaultPlanetary(),'color'),patch=recolorPlanetary(shape,'planets','#ff0000');expect(planetaryKey(patch.planetary!)).toBe(planetaryKey(shape.planetary!));
  for(let i=0;i<8;i++)expect(patch.groupedShapes![i].importedMesh).toBe(shape.groupedShapes![i].importedMesh);
  expect(patch.groupedShapes![2].color).toBe('#ff0000');
 });
});

it('reuses unaffected component mesh arrays when an attachment changes',()=>{
 const {state}=decorated(),a=buildPlanetary(state,'cached-art',r),b=buildPlanetary({...state,attachments:state.attachments.map(p=>({...p,rotation:30}))},'cached-art',r);
 expect(b.groupedShapes![1].importedMesh).toBe(a.groupedShapes![1].importedMesh);expect(b.groupedShapes![2].importedMesh).toBe(a.groupedShapes![2].importedMesh);
});

it('preserves an asymmetric mechanism axis while resizing its artwork envelope',async()=>{
 const {placedPlanetary}=await import('@/lib/planetary/placement');
 const initial=buildPlanetary(defaultPlanetary(),'offset'),source=cube({width:10,depth:3,height:3}),a={...makePlanetaryAttachment(source,'outer-logo'),target:'ring' as const,x:38};
 const next=buildPlanetary({...defaultPlanetary(),attachments:[a]},'offset',r),placed=placedPlanetary(initial,next);
 expect(Math.abs(next.planetaryAxis![0])).toBeGreaterThan(1);expect(placed.x+placed.planetaryAxis![0]).toBeCloseTo(initial.x+initial.planetaryAxis![0],6);
 const result=inspectPlanetaryMotion(next,r,3);expect(result.collisions).toEqual([]);
});
it('keeps back-face assembly geometry grounded without compressing its height',()=>{
 const source=cube(),a={...makePlanetaryAttachment(source,'back'),face:'back' as const};
 const shape=buildPlanetary({...defaultPlanetary(),center:'solid',attachments:[a]},'back',r);
 expect(Math.min(...shape.groupedShapes!.map(p=>p.elevation??0))).toBeCloseTo(0,6);expect(shape.height).toBeCloseTo(12.8,4);
});

it('keeps sun and planet meshes when only the outside grip changes',()=>{
 const s=defaultPlanetary(),a=buildPlanetary(s,'grip-cache'),b=buildPlanetary({...s,grip:'fluted',gripDepth:.5},'grip-cache');
 expect(b.groupedShapes![0].importedMesh).toBe(a.groupedShapes![0].importedMesh);
 expect(b.groupedShapes![2].importedMesh).toBe(a.groupedShapes![2].importedMesh);
 expect(b.groupedShapes![1].importedMesh).not.toBe(a.groupedShapes![1].importedMesh);
});

it('does not continually refresh a source that becomes a planetary assembly',()=>{
 const source=cube(),state={...defaultPlanetary(),attachments:[makePlanetaryAttachment(source,'cycle')]},invalid={...source,planetary:defaultPlanetary()};
 const unresolved=refreshPlanetaryAttachments(state,[invalid]);expect(unresolved.attachments![0].unresolved).toMatch(/cannot reference/);
 expect(refreshPlanetaryAttachments(unresolved,[invalid])).toBe(unresolved);
 expect(refreshPlanetaryAttachments(unresolved,[source]).attachments![0].unresolved).toBeUndefined();
});

it('round-trips native labeled calibration coupons in a separated editable layout',async()=>{
 const {planetaryCalibrationProject}=await import('@/lib/planetary/calibration');const {importLylProject}=await import('@/lib/lylProject');
 const bytes=await planetaryCalibrationProject(defaultPlanetary(),'normalGap',.16,.2,.04,r),project=await importLylProject(bytes);
 expect(project.shapes).toHaveLength(2);
 expect(project.shapes.map(s=>s.planetary!.normalGap)).toEqual([.16,.2]);
 expect(project.shapes.map(s=>s.name)).toEqual(['normalGap 0.16','normalGap 0.2']);
 expect(project.shapes[1].x-project.shapes[0].x).toBeCloseTo(60);
 for(const shape of project.shapes){expect(shape.groupedShapes).toHaveLength(5);expect(shape.planetaryAxis).toBeDefined();expect(shape.elevation??0).toBeCloseTo(0);}
},30_000);

it('checks the selected sun input and reports its sampled full-repeat interval',()=>{
 const shape=buildPlanetary(defaultPlanetary(),'sun-inspection',r),before=JSON.stringify(shape);
 const result=inspectPlanetaryMotion(shape,r,16,{drive:'sun',cycle:'repeat',samples:13});
 expect(result.collisions).toEqual([]);expect(result.drive).toBe('sun');expect(result.inputTurns).toBe(204);expect(result.samples).toBe(13);expect(result.scope).toContain('Inner ring fixed');expect(JSON.stringify(shape)).toBe(before);
 expect(()=>inspectPlanetaryMotion(shape,r,0)).toThrow('1–256');
},30_000);
