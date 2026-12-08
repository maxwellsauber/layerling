// @vitest-environment jsdom
import {beforeAll,afterEach,describe,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {strFromU8,unzipSync} from 'fflate';
import {buildPlanetary} from '@/lib/planetary/geometry';
import {defaultPlanetary,outerPlanetaryState,validatePlanetary} from '@/lib/planetary/model';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
import {inspectPlanetaryMotion} from '@/lib/planetary/analysis';
import {planetaryProject} from '@/lib/planetary/exports';
import {exportLylProject,importLylProject} from '@/lib/lylProject';
import {DEFAULT_WORKPLANE_WORKSPACE} from '@/lib/workplaneSettings';
import {createShapeObject} from '@/components/workplane/viewportShapeObjects';
import {setMotionPreview,clearMotionPreview,stepPlanetaryPreviews} from '@/lib/planetary/motionPreview';
const crank={reach:20,gripDiameter:10,gripHeight:18};
let r:ManifoldToplevel;
beforeAll(async()=>{r=await manifoldModule();r.setup();});
afterEach(()=>clearMotionPreview('crank'));
describe('integral hand crank',()=>{
 it('joins a bed-supported arm and grip to the ring without changing gear parts or identities',()=>{
  const base=buildPlanetary(defaultPlanetary(),'crank'),shape=buildPlanetary({...defaultPlanetary(),crank},'crank',r);
  expect(shape.groupedShapes).toHaveLength(8);
  for(let i=0;i<8;i++)expect(shape.groupedShapes![i].id).toBe(base.groupedShapes![i].id);
  for(const i of [0,2,3,4,5,6,7])expect(shape.groupedShapes![i].importedMesh).toEqual(base.groupedShapes![i].importedMesh);
  const part=shape.groupedShapes![1],body=mountObjectSolid(part,r),pieces=body.decompose();
  try{expect(body.status()).toBe('NoError');expect(pieces).toHaveLength(1);expect(part.elevation).toBe(0);expect(part.height).toBe(18);expect(shape.width).toBeGreaterThan(90);}finally{pieces.forEach(p=>p.delete());body.delete();}
  expect(inspectPlanetaryMotion(shape,r,8).collisions).toEqual([]);
 },30_000);
 it('adds exactly one crank to the outermost ring of a concentric mechanism',()=>{
  const state={...defaultPlanetary(),crank,outerStage:{diameter:120,planets:6,rim:3}},shape=buildPlanetary(state,'crank',r);
  expect(outerPlanetaryState(state).crank).toBeUndefined();
  expect(shape.groupedShapes!.filter(p=>p.name.includes('hand crank'))).toHaveLength(1);
  expect(shape.groupedShapes![8].name).toContain('hand crank');expect(shape.groupedShapes).toHaveLength(15);
  const check=inspectPlanetaryMotion(shape,r,4);expect(check.scope).toContain('outer-ring input turn');expect(check.collisions).toEqual([]);
  const object=createShapeObject(shape,false,undefined,false),before=JSON.stringify(shape);
  setMotionPreview('crank',{drive:'outer-ring',angle:.5});stepPlanetaryPreviews([{object}],0);
  expect(object.userData.planetaryMotion.ring.rotation.y).toBeCloseTo(0);
  expect(object.userData.planetaryMotion.outer.ring.rotation.y).toBeCloseTo(-.5);
  expect(object.userData.planetaryMotion.outer.planets[0].spin.rotation.y).not.toBe(0);
  expect(JSON.stringify(shape)).toBe(before);
 },30_000);
 it('preserves the crank recipe, asymmetric axis and body count in native and 3MF exports',async()=>{
  const shape=buildPlanetary({...defaultPlanetary(),crank},'crank',r);
  const bytes=await exportLylProject({projectId:'crank',projectName:'Hand crank',createdAt:1,modifiedAt:2,shapes:[shape],history:[],historyIndex:0,assets:[],snapGrid:1,placementElevation:0,workspace:DEFAULT_WORKPLANE_WORKSPACE});
  const saved=(await importLylProject(bytes)).shapes[0];
  expect(saved.planetary!.crank).toEqual(crank);saved.planetaryAxis!.forEach((v,i)=>expect(v).toBeCloseTo(shape.planetaryAxis![i]));
  const model=strFromU8(unzipSync(await planetaryProject(saved))['3D/3dmodel.model']);
  expect((model.match(/<mesh>/g)??[])).toHaveLength(8);
 },30_000);
 it('keeps the root connected at the minimum fluted rim and crank dimensions',()=>{
  const shape=buildPlanetary({...defaultPlanetary(),rim:2,grip:'fluted',gripDepth:1.5,height:6,crank:{reach:12,gripDiameter:8,gripHeight:8}},'small-crank',r);
  const body=mountObjectSolid(shape.groupedShapes![1],r),pieces=body.decompose();
  try{expect(body.status()).toBe('NoError');expect(pieces).toHaveLength(1);}finally{pieces.forEach(p=>p.delete());body.delete();}
 });
 it('rejects invalid settings and requires the existing CAD runtime',()=>{
  for(const patch of [{reach:NaN},{reach:11},{gripHeight:31},{gripDiameter:7}])expect(()=>validatePlanetary({...defaultPlanetary(),crank:{...crank,...patch}})).toThrow(/Crank/);
  expect(()=>buildPlanetary({...defaultPlanetary(),crank},'crank')).toThrow(/runtime/);
 });
});
