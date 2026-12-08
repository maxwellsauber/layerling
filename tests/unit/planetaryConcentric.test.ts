// @vitest-environment jsdom
import {beforeAll,it,expect,afterEach} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {defaultPlanetary,outerPlanetaryState,solvePlanetary,planetaryStageMotion,planetaryComponentCount} from '@/lib/planetary/model';
import {buildPlanetary} from '@/lib/planetary/geometry';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
import {createShapeObject} from '@/components/workplane/viewportShapeObjects';
import {setMotionPreview,clearMotionPreview,stepPlanetaryPreviews} from '@/lib/planetary/motionPreview';
import {planetaryProject} from '@/lib/planetary/exports';
import {unzipSync,strFromU8} from 'fflate';
let r:ManifoldToplevel;beforeAll(async()=>{r=await manifoldModule();r.setup();});afterEach(()=>clearMotionPreview('concentric'));
const state=()=>({...defaultPlanetary(),outerStage:{diameter:120,planets:6,rim:3}});
it('builds a real two-stage concentric bearing with one connected compound ring/sun',async()=>{
 const s=state(),shape=buildPlanetary(s,'concentric',r);expect(shape.groupedShapes).toHaveLength(planetaryComponentCount(s));expect(shape.width).toBeCloseTo(120,3);
 const compound=mountObjectSolid(shape.groupedShapes![1],r);try{expect(compound.status()).toBe('NoError');const pieces=compound.decompose();expect(pieces).toHaveLength(1);pieces.forEach(p=>p.delete());}finally{compound.delete();}
 const model=strFromU8(unzipSync(await planetaryProject(shape))['3D/3dmodel.model']);expect((model.match(/<mesh>/g)??[])).toHaveLength(15);
},30_000);
it('couples the outer sun to the inner ring and leaves the outer-ring input independent',()=>{
 const s=state(),q=solvePlanetary(outerPlanetaryState(s)),m=planetaryStageMotion(q,.5,-.2);expect(q.sun*(m.sun-m.carrier)+q.ring*(m.ring-m.carrier)).toBeCloseTo(0,10);
 const shape=buildPlanetary(s,'concentric',r),source=JSON.stringify(shape),object=createShapeObject(shape,false,undefined,false);
 setMotionPreview('concentric',{playing:false,angle:.5,outerAngle:-.2});stepPlanetaryPreviews([{object}],0);
 const outer=object.userData.planetaryMotion.outer;expect(outer.planets).toHaveLength(6);expect(outer.ring.rotation.y).toBeCloseTo(.2);expect(outer.planets[0].orbit.rotation.y).toBeCloseTo(-m.carrier);expect(JSON.stringify(shape)).toBe(source);
},30_000);

it('checks real two-stage motion without treating outer planets as inner ones',async()=>{
 const {inspectPlanetaryMotion,planetaryMass}=await import('@/lib/planetary/analysis'),shape=buildPlanetary(state(),'check-concentric',r);
 expect(inspectPlanetaryMotion(shape,r,4).collisions).toEqual([]);const mass=planetaryMass(shape);expect(mass.components).toHaveLength(15);expect(mass.components[8].reflected).toBe(0);expect(mass.reflectedInertia).toBeGreaterThan(0);
},30_000);
