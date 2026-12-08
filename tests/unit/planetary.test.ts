// @vitest-environment jsdom
import {beforeAll,describe,expect,it} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {defaultPlanetary,planetaryKey,planetaryPhases,planetaryMotion,solvePlanetary,validatePlanetary,type PlanetarySolution} from '@/lib/planetary/model';
import {buildPlanetary} from '@/lib/planetary/geometry';
import {meshForShape} from '@/lib/editorMeshCore';
import {makeShapeFromAsset,planetaryAsset} from '@/lib/shapeCatalog';
import {cloneWorkplaneShapeTreeWithFreshIds,workplaneShapesEqual} from '@/lib/workplaneShapes';
import type {WorkplaneShape} from '@/types/layerling';
let r:ManifoldToplevel;
beforeAll(async()=>{r=await manifoldModule();r.setup();});
function solid(shape:WorkplaneShape){const m=meshForShape(shape),mesh=new r.Mesh({numProp:3,vertProperties:new Float32Array(m.vertices.flat()),triVerts:new Uint32Array(m.faces.flat())});mesh.merge();return new r.Manifold(mesh);}
const wrap=(v:number)=>Math.atan2(Math.sin(v),Math.cos(v));
describe('planetary configuration and phase',()=>{
 it('solves exact outside size without scaling calibrated gap or opening',()=>{
  const s=defaultPlanetary(),q=solvePlanetary(s);
  expect(q.ring).toBe(q.sun+2*q.planet);expect((q.sun+q.ring)%s.planets).toBe(0);
  expect(q.module*(q.ring+2.5)+2*s.rim).toBeCloseTo(s.diameter,10);expect(q.sunWall).toBeGreaterThanOrEqual(2);expect(q.planetGap).toBeGreaterThan(.8);
  expect(solvePlanetary({...s,diameter:90}).backlash).toBe(q.backlash);
 });
 it('independently phases every planet at both meshes',()=>{
  for(const [sun,planet,ring,count]of [[18,21,60,3],[18,18,54,4],[20,20,60,4],[24,18,60,6]]){
   const q={sun,planet,ring} as PlanetarySolution;
   for(let i=0;i<count;i++){
    const p=planetaryPhases(q,i,count);
    const sunPhase=sun*(p.orbit-p.sun)-Math.PI,planetInner=planet*(p.orbit+Math.PI-p.planet)-Math.PI;
    expect(wrap(sunPhase+planetInner-Math.PI)).toBeCloseTo(0,9);
    const ringPhase=ring*(p.orbit-p.ring),planetOuter=planet*(p.orbit-p.planet)-Math.PI;
    expect(wrap(ringPhase-planetOuter-Math.PI)).toBeCloseTo(0,9);
   }
  }
 });
 it('obeys Willis and the planet external mesh for a fixed sun',()=>{
  const q=solvePlanetary(defaultPlanetary()),v=planetaryMotion(q,.9);
  expect(q.sun*(v.sun-v.carrier)+q.ring*(v.ring-v.carrier)).toBeCloseTo(0,10);
  expect(q.sun*(v.sun-v.carrier)+q.planet*(v.planet-v.carrier)).toBeCloseTo(0,10);
 });
 it('rejects impossible dimensions, noninteger counts and corrupt saved state',()=>{
  expect(()=>solvePlanetary({...defaultPlanetary(),diameter:40,opening:35})).toThrow(/No compatible/);
  expect(()=>validatePlanetary({...defaultPlanetary(),planets:3.5})).toThrow();
  expect(()=>validatePlanetary({...defaultPlanetary(),height:NaN})).toThrow();
 });
 it('excludes only generated metadata from the geometry key',()=>{
  const s=defaultPlanetary();expect(planetaryKey({...s,generatedFor:'old'})).toBe(planetaryKey(s));
  expect(planetaryKey({...s,normalGap:.3})).not.toBe(planetaryKey(s));
 });
});
describe('planetary manufacturing assembly',()=>{
 it.each([23,25])('preserves a requested %s mm finger bore through the complete sun body',opening=>{
  const state={...defaultPlanetary(),opening},shape=buildPlanetary(state,`bore-${opening}`);
  const sun=shape.groupedShapes![0],mesh=meshForShape(sun);
  // Placement is centered here; edge relief enlarges the bore only at the ends.
  const radii=mesh.vertices.map(([x,,z])=>Math.hypot(x,z));
  expect(2*radii.reduce((a,b)=>Math.min(a,b),Infinity)).toBeCloseTo(opening,4);
  const body=solid(sun),cylinder=r.Manifold.cylinder(state.height+2,opening/2-.01,opening/2-.01,128);
  const turned=cylinder.rotate([-90,0,0]),bore=turned.translate([0,-1,0]);
  try{
   expect(body.status()).toBe('NoError');
   const overlap=body.intersect(bore);
   try{expect(overlap.volume()).toBeLessThan(.001);}finally{overlap.delete();}
  }finally{body.delete();cylinder.delete();turned.delete();bore.delete();}
 });
 it('produces manifold independent parts with correct counts and no static intersections',()=>{
  const shape=buildPlanetary(defaultPlanetary(),'spinner');expect(shape.groupOperation).toBe('bundle');expect(shape.groupedShapes).toHaveLength(8);
  const parts=shape.groupedShapes!.map(solid);
  try{
   for(const p of parts){expect(p.status()).toBe('NoError');expect(p.volume()).toBeGreaterThan(1);const pieces=p.decompose();expect(pieces).toHaveLength(1);pieces.forEach(p=>p.delete());}
   for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++){
    const overlap=parts[i].intersect(parts[j]);try{expect(overlap.volume(),`parts ${i}/${j}`).toBeLessThan(.005);}finally{overlap.delete();}
   }
  }finally{parts.forEach(p=>p.delete());}
 },30_000);
 it('keeps both meshes clear through a sampled motion trajectory',()=>{
  const s=defaultPlanetary(),q=solvePlanetary(s),shape=buildPlanetary(s,'moving'),parts=shape.groupedShapes!.map(solid);
  try{for(let step=1;step<=8;step++){
   const a=step*Math.PI/12,v=planetaryMotion(q,a),ring=parts[1].rotate([0,-v.ring*180/Math.PI,0]);
   try{for(let i=0;i<s.planets;i++){
    const baseAngle=2*Math.PI*i/s.planets,x=q.orbit*Math.cos(baseAngle),z=q.orbit*Math.sin(baseAngle);
    const p1=parts[i+2].translate([-x,0,-z]),p2=p1.rotate([0,-v.planet*180/Math.PI,0]),p3=p2.translate([q.orbit*Math.cos(baseAngle+v.carrier),0,q.orbit*Math.sin(baseAngle+v.carrier)]);
    try{for(const target of [parts[0],ring]){const overlap=p3.intersect(target);try{expect(overlap.volume(),`step ${step}, planet ${i}`).toBeLessThan(.005);}finally{overlap.delete();}}}finally{p1.delete();p2.delete();p3.delete();}
   }}finally{ring.delete();}
  }}finally{parts.forEach(p=>p.delete());}
 },30_000);
 it('creates an actual axial obstruction after lifting a planet beyond its running clearance',()=>{
  const shape=buildPlanetary(defaultPlanetary(),'retained'),parts=shape.groupedShapes!.map(solid),lifted=parts[2].translate([0,2,0]);
  try{const a=lifted.intersect(parts[0]),b=lifted.intersect(parts[1]);try{expect(a.volume()+b.volume()).toBeGreaterThan(.1);}finally{a.delete();b.delete();}}
  finally{lifted.delete();parts.forEach(p=>p.delete());}
 },30_000);
 it('supports native catalogue defaults and stable child identities on regeneration',()=>{
  const asset=makeShapeFromAsset(planetaryAsset);expect(asset.locked).toBe(false);expect(asset.hidden).toBe(false);
  const a=buildPlanetary(defaultPlanetary(),'stable'),b=buildPlanetary({...defaultPlanetary(),normalGap:.3},'stable');
  expect(a.groupedShapes!.map(p=>p.id)).toEqual(b.groupedShapes!.map(p=>p.id));
  expect(cloneWorkplaneShapeTreeWithFreshIds(a,'copy').groupedShapes!.map(p=>p.id)).not.toEqual(a.groupedShapes!.map(p=>p.id));
 });
});

it('offers a standalone native Cranky asset without a spare planetary placeholder',async()=>{
 const {crankyAsset}=await import('@/lib/shapeCatalog');const shape=makeShapeFromAsset(crankyAsset,{x:12,z:34,elevation:0});
 expect(shape.sideDrive).toMatchObject({motor:false,layout:'assembled',support:'printed',normalGap:.16});expect(shape.planetary).toBeUndefined();expect(shape.x).toBe(12);expect(shape.z).toBe(34);expect(shape.locked).toBe(false);
});
