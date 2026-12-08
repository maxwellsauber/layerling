// @vitest-environment jsdom
import {describe,it,expect,afterEach,vi} from 'vitest';
import {createShapeObject} from '@/components/workplane/viewportShapeObjects';
import {buildPlanetary} from '@/lib/planetary/geometry';
import {Group,Vector3,Mesh,BoxGeometry,MeshStandardMaterial} from 'three';
import {defaultPlanetary,solvePlanetary,planetaryMotion} from '@/lib/planetary/model';
import {bindHousingInspection,bindPlanetaryPreview,wrapPlanetaryPart,stepPlanetaryPreviews,setMotionPreview,getMotionPreview,clearMotionPreview} from '@/lib/planetary/motionPreview';
afterEach(()=>clearMotionPreview('test'));
function fixture(){const state=defaultPlanetary(),q=solvePlanetary(state),object=new Group(),sun=new Group(),ring=wrapPlanetaryPart(new Group(),1,state.planets,q),child=new Group();child.position.set(q.orbit,5,0);const planet=wrapPlanetaryPart(child,2,state.planets,q);object.add(sun,ring.object,planet.object);bindPlanetaryPreview(object,'test',state,ring.ring,[planet.planet!]);return {state,q,object,sun,ring:ring.ring!,planet:planet.planet!,child,records:[{object}]};}
describe('ephemeral planetary motion preview',()=>{
 it('plays, pauses, reverses and resets without altering manufacturing configuration',()=>{
  const f=fixture(),source=JSON.stringify(f.state);setMotionPreview('test',{playing:true,rpm:30});stepPlanetaryPreviews(f.records,.1);
  const angle=getMotionPreview('test').angle;expect(angle).toBeCloseTo(Math.PI/10);expect(f.ring.rotation.y).toBeCloseTo(-angle);expect(f.sun.rotation.y).toBe(0);
  const v=planetaryMotion(f.q,angle);expect(f.planet.orbit.rotation.y).toBeCloseTo(-v.carrier);expect(f.planet.spin.rotation.y).toBeCloseTo(-(v.planet-v.carrier));
  f.object.updateMatrixWorld(true);const position=f.child.getWorldPosition(new Vector3());expect(position.x).toBeCloseTo(f.q.orbit*Math.cos(v.carrier));expect(position.z).toBeCloseTo(f.q.orbit*Math.sin(v.carrier));
  setMotionPreview('test',{playing:false});stepPlanetaryPreviews(f.records,.1);expect(getMotionPreview('test').angle).toBe(angle);
  setMotionPreview('test',{playing:true,reverse:true});stepPlanetaryPreviews(f.records,.1);expect(getMotionPreview('test').angle).toBeCloseTo(0);
  setMotionPreview('test',{playing:false,angle:0});stepPlanetaryPreviews(f.records,0);expect(f.ring.rotation.y).toBeCloseTo(0);expect(JSON.stringify(f.state)).toBe(source);
 });
 it('restores the manufacturing pose on inspector cleanup, including frozen matrices',()=>{
  const f=fixture();f.object.traverse(p=>{p.updateMatrix();p.matrixAutoUpdate=false;});setMotionPreview('test',{playing:true});stepPlanetaryPreviews(f.records,.1);expect(f.ring.rotation.y).not.toBe(0);
  clearMotionPreview('test');expect(stepPlanetaryPreviews(f.records,0)).toBe(true);expect(f.ring.rotation.y).toBeCloseTo(0);expect(f.planet.orbit.rotation.y).toBeCloseTo(0);expect(stepPlanetaryPreviews(f.records,0)).toBe(false);
 });
 it('animates the actual frozen viewport assembly without editing its source meshes',()=>{
  const shape=buildPlanetary(defaultPlanetary(),'test'),before=JSON.stringify(shape),object=createShapeObject(shape,false,undefined,false);
  setMotionPreview('test',{playing:true});expect(stepPlanetaryPreviews([{object}],.1)).toBe(true);
  const binding=object.userData.planetaryMotion;expect(binding.planets).toHaveLength(6);expect(binding.ring.rotation.y).not.toBe(0);
  expect(binding.ring.matrixAutoUpdate).toBe(false);expect(JSON.stringify(shape)).toBe(before);
  clearMotionPreview('test');stepPlanetaryPreviews([{object}],0);expect(binding.ring.rotation.y).toBeCloseTo(0);
 });
 it('caps background-tab catchup and clamps speed',()=>{
  const f=fixture();setMotionPreview('test',{playing:true,rpm:999});stepPlanetaryPreviews(f.records,60);expect(getMotionPreview('test').rpm).toBe(60);expect(getMotionPreview('test').angle).toBeCloseTo(Math.PI*.2);
 });
});

it('supports a fixed ring / driven sun without rewriting the original kinematics',async()=>{
 const {planetaryPreviewMotion}=await import('@/lib/planetary/motionPreview'),q=solvePlanetary(defaultPlanetary()),m=planetaryPreviewMotion(q,.7,'sun');
 expect(m.ring).toBe(0);expect(m.sun).toBe(.7);expect(q.sun*(m.sun-m.carrier)+q.ring*(m.ring-m.carrier)).toBeCloseTo(0,10);
 expect(q.sun*(m.sun-m.carrier)+q.planet*(m.planet-m.carrier)).toBeCloseTo(0,10);
 const shape=buildPlanetary(defaultPlanetary(),'test'),object=createShapeObject(shape,false,undefined,false);
 setMotionPreview('test',{playing:false,drive:'sun',angle:.7,explode:12});stepPlanetaryPreviews([{object}],0);
 expect(object.userData.planetaryMotion.sun.rotation.y).toBeCloseTo(-.7);expect(object.userData.planetaryMotion.sun.position.y).toBe(12);
 expect(object.userData.planetaryMotion.planets[0].orbit.position.y).toBe(6);expect(object.userData.planetaryMotion.ring.rotation.y).toBeCloseTo(0);
 clearMotionPreview('test');stepPlanetaryPreviews([{object}],0);expect(object.userData.planetaryMotion.sun.position.y).toBe(0);
});
it('does not advance the same preview twice when two viewports render the same timestamp',()=>{
 const a=fixture(),b=fixture();setMotionPreview('test',{playing:true,rpm:60});stepPlanetaryPreviews(a.records,.1,100);const angle=getMotionPreview('test').angle;
 stepPlanetaryPreviews(b.records,.1,100);expect(getMotionPreview('test').angle).toBe(angle);
});

it('toggles nominal planetary orbit footprints without changing saved geometry',()=>{
 const state=defaultPlanetary(),shape=buildPlanetary(state,'test'),before=JSON.stringify(shape),object=createShapeObject(shape,false,undefined,false),outlines=object.userData.planetaryMotion.footprints;
 expect(outlines.children).toHaveLength(4);expect(outlines.visible).toBe(false);
 setMotionPreview('test',{footprints:true});stepPlanetaryPreviews([{object}],0);expect(outlines.visible).toBe(true);
 const sweep=outlines.children.find((p:{name:string})=>p.name==='Inner planet sweep outer boundary');expect(sweep).toBeTruthy();
 expect(JSON.stringify(shape)).toBe(before);clearMotionPreview('test');stepPlanetaryPreviews([{object}],0);expect(outlines.visible).toBe(false);
});

it('excludes nested non-solid guide bounds from bundle display scaling',async()=>{
 const footprintModule=await import('@/lib/planetary/footprints'),{bundle}=await import('@/lib/terrain/manufacturing');
 const original=footprintModule.createFootprints;
 const spy=vi.spyOn(footprintModule,'createFootprints').mockImplementation((circles,parent)=>original(circles.map(c=>({...c,radius:1000})),parent));
 try{
  const nested=bundle([buildPlanetary(defaultPlanetary(),'nested-spinner')],'outer-test','Nested spinner'),before=JSON.stringify(nested),object=createShapeObject(nested,false,undefined,false);
  const content=object.children.find(c=>c.userData.groupedShapeContent)!;expect(content).toBeTruthy();
  for(const scale of content.scale.toArray())expect(scale).toBeCloseTo(1,5);
  expect(JSON.stringify(nested)).toBe(before);
 }finally{spy.mockRestore();}
});

it('expands conservative rotating bounds to include modeled protrusions',async()=>{
 const {planetaryFootprintCircles}=await import('@/lib/planetary/footprints');
 const state={...defaultPlanetary(),crank:{reach:20,gripDiameter:10,gripHeight:18}},shape=buildPlanetary(defaultPlanetary(),'test'),parts=shape.groupedShapes!.map(p=>({...p}));
 parts[1]={...parts[1],width:140,depth:140};
 const circles=planetaryFootprintCircles(state,shape.planetaryAxis!,parts),bound=circles.find(c=>c.name==='Inner conservative ring/body radial bound')!;
 expect(bound.radius).toBeGreaterThan(69);expect(circles).toHaveLength(8);
 expect(circles.find(c=>c.name==='Inner ring outside footprint')!.radius).toBe(35);
});

it('fades only private inspection materials and restores them on cleanup',()=>{
 const f=fixture(),shared=new MeshStandardMaterial({opacity:.8}),housing=new Mesh(new BoxGeometry(),shared),gear=new Mesh(new BoxGeometry(),shared);shared.userData.cached=true;
 f.object.add(housing,gear);bindHousingInspection(f.object,[housing]);
 expect(housing.material).not.toBe(shared);expect(housing.material.userData.cached).toBeUndefined();
 setMotionPreview('test',{inspectHousing:true});stepPlanetaryPreviews(f.records,0);
 expect(housing.material.opacity).toBeCloseTo(.096);expect(housing.material.transparent).toBe(true);expect(housing.material.depthWrite).toBe(false);
 expect(gear.material.opacity).toBe(.8);expect(shared.transparent).toBe(false);
 clearMotionPreview('test');stepPlanetaryPreviews(f.records,0);
 expect(housing.material.opacity).toBe(.8);expect(housing.material.transparent).toBe(false);expect(housing.material.depthWrite).toBe(true);
});
