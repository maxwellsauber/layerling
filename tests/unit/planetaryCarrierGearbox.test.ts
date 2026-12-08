// @vitest-environment jsdom
import {beforeAll,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {defaultCarrierGearbox,axialCartridgeIsComplete,cartridgeSolverState,axialCartridgeKey} from '@/lib/planetary/axialCartridgeModel';
import {buildAxialCartridgeShape} from '@/lib/planetary/axialCartridge';
import {carrierGearboxMeasures} from '@/lib/planetary/carrierGearbox';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
import {restoreGroupedChildren} from '@/lib/editorBooleans';
import {boundsForShapesOfVertices} from '@/lib/editorMeshCore';
import {createShapeObject} from '@/components/workplane/viewportShapeObjects';
import {setMotionPreview,clearMotionPreview,stepPlanetaryPreviews} from '@/lib/planetary/motionPreview';
import {solvePlanetary,planetaryStageMotion} from '@/lib/planetary/model';
import {exportLylProject,importLylProject} from '@/lib/lylProject';
import {DEFAULT_WORKPLANE_WORKSPACE} from '@/lib/workplaneSettings';
import {axialCartridgePrintProject} from '@/lib/planetary/exports';
import {unzipSync,strFromU8} from 'fflate';
let r:ManifoldToplevel;
beforeAll(async()=>{r=await manifoldModule();r.setup();});
it('builds a mechanically connected carrier, real journals, hollow output hub and separate retaining hardware',()=>{
 const s=defaultCarrierGearbox(),root=buildAxialCartridgeShape(s,r,'gearbox'),parts=restoreGroupedChildren(root);
 expect(axialCartridgeIsComplete(root)).toBe(true);expect(parts).toHaveLength(2*s.planets+9);
 expect(parts.filter(p=>p.axialCartridgeRole==='planet-cap')).toHaveLength(s.planets);
 for(const part of parts){const body=mountObjectSolid(part,r);try{expect(body.status(),part.name).toBe('NoError');expect(body.volume(),part.name).toBeGreaterThan(0);}finally{body.delete();}}
 const q=solvePlanetary(cartridgeSolverState(s)),d=carrierGearboxMeasures(s,q.orbit),carrier=parts.find(p=>p.axialCartridgeRole==='carrier')!,lid=parts.find(p=>p.axialCartridgeRole==='lid')!;
 const b=boundsForShapesOfVertices([carrier]);expect(b.maxY-b.minY).toBeCloseTo(7,4);expect(d.planetTop-d.plateTop).toBeCloseTo(.3);expect(d.plateBottom-s.totalAxialGap/2-(d.lidBottom+3)).toBeCloseTo(d.gap);
 const carrierBody=mountObjectSolid(carrier,r),lidBody=mountObjectSolid(lid,r);try{const overlap=carrierBody.intersect(lidBody);try{expect(overlap.volume()).toBeLessThan(.001);}finally{overlap.delete();}}finally{carrierBody.delete();lidBody.delete();}
},30_000);
it('keeps the moving carrier and journals clear of stationary geometry across sampled input poses',()=>{
 const s=defaultCarrierGearbox(),root=buildAxialCartridgeShape(s,r,'clearance'),parts=restoreGroupedChildren(root),q=solvePlanetary(cartridgeSolverState(s));
 const fixed=parts.filter(p=>['housing','lid','bolt'].includes(p.axialCartridgeRole!)).map(p=>mountObjectSolid(p,r));
 const moving=parts.filter(p=>['sun','planet','carrier','input-knob','input-cap','planet-cap'].includes(p.axialCartridgeRole!));
 const before=JSON.stringify(root),bodies=moving.map(p=>mountObjectSolid(p,r));
 try{for(const angle of [0,.37,1.2,2.7]){
  const m=planetaryStageMotion(q,angle,0);
  for(let i=0;i<moving.length;i++){
   const part=moving[i],role=part.axialCartridgeRole!,planet=role==='planet'||role==='planet-cap';
   let posed;
   if(planet){const box=bodies[i].boundingBox(),x=(box.min[0]+box.max[0])/2,z=(box.min[2]+box.max[2])/2;const local=bodies[i].translate([-x,0,-z]),spin=local.rotate([0,-m.planet*180/Math.PI,0]),alpha=Math.atan2(z,x)+m.carrier;posed=spin.translate([q.orbit*Math.cos(alpha),0,q.orbit*Math.sin(alpha)]);local.delete();spin.delete();}
   else posed=bodies[i].rotate([0,-(role==='carrier'?m.carrier:m.sun)*180/Math.PI,0]);
   try{for(const stationary of fixed){const overlap=posed.intersect(stationary);try{expect(overlap.volume(),`${role} at ${angle}`).toBeLessThan(.01);}finally{overlap.delete();}}}finally{posed.delete();}
  }
 }}finally{fixed.forEach(p=>p.delete());bodies.forEach(p=>p.delete());}
 expect(JSON.stringify(root)).toBe(before);
},30_000);
it('animates carrier output at the solved fixed-ring reduction while keeping viewport transforms out of the recipe',()=>{
 const s=defaultCarrierGearbox(),root=buildAxialCartridgeShape(s,r,'motion');root.planetaryAxis=[7,-3];root.groupedShapes=root.groupedShapes!.map(p=>({...p,x:p.x+7,z:p.z-3}));
 const source=JSON.stringify(root),object=createShapeObject(root,false,undefined,false),q=solvePlanetary(cartridgeSolverState(s));
 setMotionPreview(root.id,{angle:1.3,playing:false});stepPlanetaryPreviews([{object}],0,0);
 const binding=object.userData.planetaryMotion,m=planetaryStageMotion(q,1.3,0);
 expect(binding.carrier.children[0].matrix.elements[12]).toBeCloseTo(binding.carrier.children[0].position.x);expect(binding.carrier.children[0].matrix.elements[14]).toBeCloseTo(binding.carrier.children[0].position.z);expect(binding.carrier.rotation.y).toBeCloseTo(-m.carrier);expect(binding.sun.rotation.y).toBeCloseTo(-1.3);expect(binding.sunAccessories).toHaveLength(2);expect(binding.sunAccessories[0].rotation.y).toBeCloseTo(-1.3);
 expect(binding.planets).toHaveLength(2*s.planets);expect(q.ratio).toBeCloseTo(1+q.ring/q.sun);expect(JSON.stringify(root)).toBe(source);clearMotionPreview(root.id);
},30_000);
it('round trips the native gearbox and exports all grounded print parts independently',async()=>{
 const state={...defaultCarrierGearbox(),layout:'print' as const},root=buildAxialCartridgeShape(state,r,'print');
 expect(root.groupedShapes!.some(p=>p.kind==='text')).toBe(false);for(const p of restoreGroupedChildren(root))expect(boundsForShapesOfVertices([p]).minY,p.name).toBeCloseTo(0,4);
 const restored=(await importLylProject(await exportLylProject({projectId:'gearbox',projectName:'Carrier gearbox',createdAt:1,modifiedAt:2,shapes:[root],history:[],historyIndex:0,assets:[],snapGrid:1,placementElevation:0,workspace:DEFAULT_WORKPLANE_WORKSPACE}))).shapes[0];
 expect(restored.axialCartridge!.generatedFor).toBe(axialCartridgeKey(restored.axialCartridge!));expect(axialCartridgeIsComplete(restored)).toBe(true);
 const xml=strFromU8(unzipSync(await axialCartridgePrintProject(restored))['3D/3dmodel.model']);expect((xml.match(/<item /g)??[])).toHaveLength(2*state.planets+9);
},30_000);
it('creates the native Mechanics library seed for the existing geometry-worker insertion path',async()=>{
 const {carrierGearboxAsset,makeShapeFromAsset}=await import('@/lib/shapeCatalog');const seed=makeShapeFromAsset(carrierGearboxAsset);
 expect(seed.axialCartridge).toMatchObject({carrierOutput:true,diameter:90});expect(seed.planetary).toBeUndefined();expect(seed.sideDrive).toBeUndefined();
});
it('does not clamp or intersect the carrier with its input shaft, journals or retaining caps',()=>{
 const root=buildAxialCartridgeShape(defaultCarrierGearbox(),r,'bearing-clearance'),parts=restoreGroupedChildren(root),carrier=mountObjectSolid(parts.find(p=>p.axialCartridgeRole==='carrier')!,r);
 try{for(const p of parts.filter(p=>['sun','planet','planet-cap','input-knob','input-cap'].includes(p.axialCartridgeRole!))){const body=mountObjectSolid(p,r);try{const overlap=body.intersect(carrier);try{expect(overlap.volume(),p.name).toBeLessThan(.001);}finally{overlap.delete();}}finally{body.delete();}}}finally{carrier.delete();}
},30_000);
it('builds a retained spinning hand grip, grounded print parts and fixed housing mounts',async()=>{
 const s={...defaultCarrierGearbox(),inputDrive:'crank' as const,crankRadius:30,mountingEars:true},root=buildAxialCartridgeShape(s,r,'hand-crank'),parts=restoreGroupedChildren(root);
 expect(axialCartridgeIsComplete(root)).toBe(true);expect(parts).toHaveLength(23);
 const arm=parts.find(p=>p.axialCartridgeRole==='input-knob')!,grip=parts.find(p=>p.axialCartridgeRole==='crank-grip')!,cap=parts.find(p=>p.axialCartridgeRole==='grip-cap')!;
 const gripBody=mountObjectSolid(grip,r);
 try{for(const p of [arm,cap,...parts.filter(p=>['carrier','planet-cap','lid'].includes(p.axialCartridgeRole!))]){const body=mountObjectSolid(p,r);try{const overlap=gripBody.intersect(body);try{expect(overlap.volume(),p.name).toBeLessThan(.001);}finally{overlap.delete();}}finally{body.delete();}}}finally{gripBody.delete();}
 const object=createShapeObject(root,false,undefined,false);setMotionPreview(root.id,{angle:.8});stepPlanetaryPreviews([{object}],0,0);expect(object.userData.planetaryMotion.sunAccessories).toHaveLength(4);for(const accessory of object.userData.planetaryMotion.sunAccessories)expect(accessory.rotation.y).toBeCloseTo(-.8);clearMotionPreview(root.id);
 const housing=mountObjectSolid(parts.find(p=>p.axialCartridgeRole==='housing')!,r);try{for(const x of [-60,60]){const probe=r.Manifold.cylinder(6,2,2,32).rotate([90,0,0]).translate([x,5,0]),overlap=housing.intersect(probe);try{expect(overlap.volume()).toBeLessThan(.001);}finally{overlap.delete();probe.delete();}}}finally{housing.delete();}
 const print=buildAxialCartridgeShape({...s,layout:'print'},r,'crank-print');for(const p of restoreGroupedChildren(print))expect(boundsForShapesOfVertices([p]).minY,p.name).toBeCloseTo(0,4);
 const restored=(await importLylProject(await exportLylProject({projectId:'crank',projectName:'Crank gearbox',createdAt:1,modifiedAt:2,shapes:[root],history:[],historyIndex:0,assets:[],snapGrid:1,placementElevation:0,workspace:DEFAULT_WORKPLANE_WORKSPACE}))).shapes[0];expect(axialCartridgeIsComplete(restored)).toBe(true);expect(restored.axialCartridge).toMatchObject({inputDrive:'crank',mountingEars:true,crankRadius:30});
 const xml=strFromU8(unzipSync(await axialCartridgePrintProject(print))['3D/3dmodel.model']);expect((xml.match(/<item /g)??[])).toHaveLength(23);
},30_000);
it('rejects unsafe crank input dimensions',async()=>{
 const {validateAxialCartridge}=await import('@/lib/planetary/axialCartridgeModel');for(const crankRadius of [0,19,61,NaN])expect(()=>validateAxialCartridge({...defaultCarrierGearbox(),inputDrive:'crank',crankRadius})).toThrow(/Crank radius/);
});
