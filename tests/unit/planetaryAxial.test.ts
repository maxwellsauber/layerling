// @vitest-environment jsdom
import {beforeAll,describe,expect,it} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {planetaryCoupons} from '@/lib/planetary/calibration';
import {profileFromPlanetary,applyPlanetaryPrint,defaultPlanetaryPrint} from '@/lib/planetary/manufacturing';
import {buildPlanetary} from '@/lib/planetary/geometry';
import {defaultPlanetary,solvePlanetary,validatePlanetary} from '@/lib/planetary/model';
import {inspectPlanetaryAxial} from '@/lib/planetary/analysis';
let runtime:ManifoldToplevel;
beforeAll(async()=>{runtime=await manifoldModule();runtime.setup();});
describe('sampled axial interference',()=>{
 it('detects both herringbone axial obstructions without moving the saved assembly',()=>{
  const shape=buildPlanetary(defaultPlanetary(),'axial'),before=JSON.stringify(shape);
  const result=inspectPlanetaryAxial(shape,runtime);
  expect(result.planets).toHaveLength(6);
  for(const p of result.planets)for(const direction of p.directions){
   expect(direction.probes[0].blocked).toBe(false);
   expect(direction.firstBlocked).not.toBeNull();
   expect(direction.firstBlocked).toBeGreaterThan(0);
   expect(direction.probes.at(-1)!.overlapVolume).toBeGreaterThan(.005);
  }
  expect(JSON.stringify(shape)).toBe(before);
 },30_000);
 it('reports no obstruction when the sun and ring are absent from the sampled path',()=>{
  const shape=buildPlanetary(defaultPlanetary(),'no-retention');
  shape.groupedShapes=shape.groupedShapes!.map((p,i)=>i<2?{...p,x:p.x+500}:p);
  const result=inspectPlanetaryAxial(shape,runtime);
  expect(result.planets.every(p=>p.directions.every(d=>d.firstBlocked===null))).toBe(true);
 },30_000);
 it('checks outer planets against the compound sun and outer ring',()=>{
  const shape=buildPlanetary({...defaultPlanetary(),outerStage:{diameter:120,planets:6,rim:3}},'dual-axial',runtime);
  const result=inspectPlanetaryAxial(shape,runtime);
  expect(result.planets).toHaveLength(12);
  for(const p of result.planets)for(const d of p.directions){expect(d.probes[0].blocked).toBe(false);expect(d.firstBlocked).not.toBeNull();}
 },30_000);
});

describe('helix-projected axial design allowance',()=>{
 it('preserves allowance through fit profiles and independent coupon sweeps',()=>{
  const state={...defaultPlanetary(),axialAllowance:.1};
  const profile=profileFromPlanetary(state,defaultPlanetaryPrint());
  expect(applyPlanetaryPrint(defaultPlanetary(),JSON.parse(JSON.stringify(profile))).axialAllowance).toBe(.1);
  const coupons=planetaryCoupons(state,'axialAllowance',0,.2,.1);
  expect(coupons.map(c=>c.state.axialAllowance)).toEqual([0,.1,.2]);
  expect(coupons.every(c=>c.state.normalGap===state.normalGap)).toBe(true);
  expect(planetaryCoupons(state,'normalGap',.2,.2,.01)[0].state.axialAllowance).toBe(.1);
 });
 it('adds the pitch-circle projection without changing tooth counts or orbit',()=>{
  const s=defaultPlanetary(),q=solvePlanetary(s),a=solvePlanetary({...s,axialAllowance:.2});
  expect([a.sun,a.planet,a.ring,a.orbit]).toEqual([q.sun,q.planet,q.ring,q.orbit]);
  for(const key of ['backlash','sunBacklash','ringBacklash'] as const)expect(a[key]-q[key]).toBeCloseTo(.2*Math.tan(s.helix*Math.PI/180),12);
  expect(solvePlanetary({...s,axialAllowance:0})).toEqual(q);
  for(const axialAllowance of [-.01,.21,NaN])expect(()=>validatePlanetary({...s,axialAllowance})).toThrow();
 });
 it('uses native full-height bodies and compares raw axial interference, not free play',()=>{
  const base=buildPlanetary(defaultPlanetary(),'baseline'),treated=buildPlanetary({...defaultPlanetary(),axialAllowance:.2},'treated');
  expect(treated.groupedShapes!.map(p=>[p.height,p.elevation])).toEqual(base.groupedShapes!.map(p=>[p.height,p.elevation]));
  const before=inspectPlanetaryAxial(base,runtime),after=inspectPlanetaryAxial(treated,runtime);
  for(let i=0;i<after.planets.length;i++)for(let j=0;j<2;j++){
   const a=after.planets[i].directions[j].probes,b=before.planets[i].directions[j].probes;
   expect(a[0].blocked).toBe(false);
   expect(a.at(-1)!.blocked).toBe(true);
   expect(a.some((p,k)=>p.overlapVolume<b[k].overlapVolume-.001)).toBe(true);
  }
 },30_000);
});
