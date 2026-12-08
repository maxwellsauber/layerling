// @vitest-environment jsdom
import {beforeAll,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {buildAxialCartridge,axialCartridgePrintParts} from '@/lib/planetary/axialCartridge';
import {defaultPlanetary} from '@/lib/planetary/model';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
import {probeAxialTranslation} from '@/lib/planetary/analysis';
import {boundsForShapesOfVertices} from '@/lib/editorMeshCore';
let r:ManifoldToplevel;beforeAll(async()=>{r=await manifoldModule();r.setup();});
it.each([.2,.3,.5])('defines %.2f mm axial window with unchanged native moving-gear height',gap=>{
 const state={...defaultPlanetary(),height:8},kit=buildAxialCartridge(state,r,gap),solids=kit.parts.map(p=>mountObjectSolid(p,r));
 try{
  expect(kit.recipe.upperStopY-kit.recipe.lowerStopY-state.height).toBeCloseTo(gap,6);
  for(const [i,part]of kit.parts.entries()){expect(solids[i].status()).toBe('NoError');if(kit.movingIds.includes(part.id)){
   const b=solids[i].boundingBox();expect(b.max[1]-b.min[1]).toBeCloseTo(state.height,5);
   const probes=probeAxialTranslation(solids[i],[solids[0],solids[1]],[0,gap/2-.02,gap/2+.02]);
   for(const direction of probes){expect(direction.probes[0].blocked).toBe(false);expect(direction.probes[1].blocked).toBe(false);expect(direction.probes[2].blocked).toBe(true);}
  }}
 }finally{solids.forEach(s=>s.delete());}
},30_000);
it('prints separate grounded parts and keeps axial and flank settings independent',()=>{
 const state={...defaultPlanetary(),height:8},a=buildAxialCartridge(state,r,.2),b=buildAxialCartridge(state,r,.5),c=buildAxialCartridge({...state,normalGap:.2},r,.2);
 expect(a.solution.sunBacklash).toBe(b.solution.sunBacklash);expect(a.solution.ringBacklash).toBe(b.solution.ringBacklash);
 expect(c.recipe.totalAxialGap).toBe(a.recipe.totalAxialGap);expect(c.solution.sunBacklash).not.toBe(a.solution.sunBacklash);
 const before=JSON.stringify(a.parts),parts=axialCartridgePrintParts(a.parts);expect(parts).toHaveLength(state.planets+6);
 for(const p of parts)expect(boundsForShapesOfVertices([p]).minY).toBeCloseTo(0,5);expect(JSON.stringify(a.parts)).toBe(before);
 expect(()=>buildAxialCartridge(state,r,.1)).toThrow('0.20–1.00');
},30_000);

it('round trips separate native print parts and packages explicit design/probe data with blank measured results',async()=>{
 const {axialCartridgeProject,axialCartridgePacket}=await import('@/lib/planetary/axialCartridge'),{importLylProject}=await import('@/lib/lylProject'),{unzipSync,strFromU8}=await import('fflate');
 const state={...defaultPlanetary(),height:8};const project=await importLylProject(await axialCartridgeProject(state,r,.3));
 expect(project.shapes).toHaveLength(1);expect(project.shapes[0].axialCartridge).toMatchObject({version:1,layout:'print',totalAxialGap:.3});expect(project.shapes[0].groupedShapes).toHaveLength(state.planets+7);expect(project.shapes[0].groupedShapes!.some(p=>p.kind==='text'&&p.text==='AX 0.30')).toBe(true);
 expect(project.shapes.every(p=>!p.planetary&&!p.sideDrive)).toBe(true);
 const {axialCartridgePrintProject}=await import('@/lib/planetary/exports');await expect(axialCartridgePrintProject(project.shapes[0])).resolves.toBeInstanceOf(Uint8Array);
 const files=unzipSync(await axialCartridgePacket(state,r,.3));expect(JSON.parse(strFromU8(files['recipe.json']))).toMatchObject({gearType:'spur',gearHeight:8,totalAxialGap:.3});
 const probes=JSON.parse(strFromU8(files['AXIAL-PROBES.json']));expect(probes.parts).toHaveLength(state.planets+1);expect(probes.scope).toContain('Not measured');
 const csv=strFromU8(files['RESULTS.csv']).trim().split('\n');expect(csv[0].split(',')).toHaveLength(csv[1].split(',').length);expect(csv[1].split(',')[5]).toBe('');
 const model=strFromU8(unzipSync(files['Axial-cartridge-print.3mf'])['3D/3dmodel.model']);expect(model.match(/<item /g)).toHaveLength(state.planets+7);
},30_000);

it('checks the assembled spur cartridge through distributed sun-input poses without frame or lid intersections',async()=>{
 const {planetaryStageMotion}=await import('@/lib/planetary/model'),{planetaryMotionCycle,motionSampleTurns}=await import('@/lib/planetary/motionCycle');
 const state={...defaultPlanetary(),height:8},kit=buildAxialCartridge(state,r,.3),bodies=kit.parts.map(p=>mountObjectSolid(p,r)),before=JSON.stringify(kit.parts),period=planetaryMotionCycle(state,'sun');
 try{for(let sample=0;sample<13;sample++){
  const angle=motionSampleTurns(sample,13,period)*2*Math.PI,m=planetaryStageMotion(kit.solution,angle,0);
  const posed=bodies.map((body,index)=>{
   const moving=kit.movingIds.indexOf(kit.parts[index].id);if(moving<0)return body.translate([0,0,0]);if(moving===0)return body.rotate([0,-angle*180/Math.PI,0]);
   const a=(moving-1)*2*Math.PI/state.planets,x=kit.solution.orbit*Math.cos(a),z=kit.solution.orbit*Math.sin(a),centered=body.translate([-x,0,-z]),turned=centered.rotate([0,-m.planet*180/Math.PI,0]);
   try{return turned.translate([kit.solution.orbit*Math.cos(a+m.carrier),0,kit.solution.orbit*Math.sin(a+m.carrier)]);}finally{centered.delete();turned.delete();}
  });
  try{for(let a=0;a<posed.length;a++)for(let b=a+1;b<posed.length;b++){
   const x=posed[a].boundingBox(),y=posed[b].boundingBox();if(x.max.some((v,k)=>v<=y.min[k])||y.max.some((v,k)=>v<=x.min[k]))continue;
   const hit=posed[a].intersect(posed[b]);try{expect(hit.volume(),`${kit.parts[a].name} / ${kit.parts[b].name}`).toBeLessThan(.005);}finally{hit.delete();}
  }}finally{posed.forEach(p=>p.delete());}
 }}finally{bodies.forEach(b=>b.delete());}
 expect(JSON.stringify(kit.parts)).toBe(before);
},30_000);

it('previews the native cartridge with fixed housing, driven sun and independent lid explosion',async()=>{
 const {buildAxialCartridgeShape}=await import('@/lib/planetary/axialCartridge'),{defaultAxialCartridge,axialCartridgeIsComplete}=await import('@/lib/planetary/axialCartridgeModel');
 const {createShapeObject}=await import('@/components/workplane/viewportShapeObjects'),{setMotionPreview,stepPlanetaryPreviews,clearMotionPreview}=await import('@/lib/planetary/motionPreview');
 const shape=buildAxialCartridgeShape(defaultAxialCartridge(),r,'cartridge-native'),before=JSON.stringify(shape),object=createShapeObject(shape,false,undefined,false),binding=object.userData.planetaryMotion;
 expect(axialCartridgeIsComplete(shape)).toBe(true);expect(binding.forcedDrive).toBe('sun');expect(binding.planets).toHaveLength(6);
 const lid=binding.extraLayers.find((p:any)=>p.object.userData.axialCartridgeRole==='lid'),housing=binding.extraLayers.find((p:any)=>p.object.userData.axialCartridgeRole==='housing');
 expect(binding.inspectionMaterials.length).toBeGreaterThan(0);
 setMotionPreview(shape.id,{angle:1,explode:5,inspectHousing:true});stepPlanetaryPreviews([{object}],0);
 for(const entry of binding.inspectionMaterials)expect(entry.material.opacity).toBeCloseTo(entry.opacity*.12);
 expect(binding.sun.rotation.y).toBeCloseTo(-1);expect(lid.object.position.y).toBeCloseTo(lid.y+10);expect(housing.object.position.y).toBeCloseTo(housing.y);expect(binding.planets[0].orbit.rotation.y).not.toBe(0);
 expect(JSON.stringify(shape)).toBe(before);clearMotionPreview(shape.id);stepPlanetaryPreviews([{object}],0);expect(binding.sun.rotation.y).toBeCloseTo(0);expect(lid.object.position.y).toBeCloseTo(lid.y);for(const entry of binding.inspectionMaterials)expect(entry.material.opacity).toBe(entry.opacity);
},30_000);
it('exports a complete native print layout as independent objects and rejects stretched or missing parts',async()=>{
 const {buildAxialCartridgeShape}=await import('@/lib/planetary/axialCartridge'),{defaultAxialCartridge}=await import('@/lib/planetary/axialCartridgeModel'),{axialCartridgePrintProject}=await import('@/lib/planetary/exports'),{unzipSync,strFromU8}=await import('fflate');
 const shape=buildAxialCartridgeShape({...defaultAxialCartridge(),layout:'print'},r),before=JSON.stringify(shape),bytes=await axialCartridgePrintProject(shape),xml=strFromU8(unzipSync(bytes)['3D/3dmodel.model']);
 expect(xml.match(/<item /g)).toHaveLength(13);expect(xml).not.toContain('<components>');expect(JSON.stringify(shape)).toBe(before);
 await expect(axialCartridgePrintProject({...shape,width:shape.width*2})).rejects.toThrow('Viewport scaling');
 await expect(axialCartridgePrintProject({...shape,axialCartridge:{...shape.axialCartridge!,totalAxialGap:.7}})).rejects.toThrow('Apply cartridge settings');
 await expect(axialCartridgePrintProject({...shape,groupedShapes:shape.groupedShapes!.slice(1)})).rejects.toThrow('missing');
},30_000);

it('keeps visible planet correspondence when another planet is hidden for inspection',async()=>{
 const {buildAxialCartridgeShape}=await import('@/lib/planetary/axialCartridge'),{defaultAxialCartridge}=await import('@/lib/planetary/axialCartridgeModel'),{createShapeObject}=await import('@/components/workplane/viewportShapeObjects');
 const shape=buildAxialCartridgeShape(defaultAxialCartridge(),r,'hidden-cartridge'),first=shape.groupedShapes!.find(p=>p.axialCartridgeRole==='planet')!;shape.groupedShapes=shape.groupedShapes!.map(p=>p===first?{...p,hidden:true}:p);
 const object=createShapeObject(shape,false,undefined,false),binding=object.userData.planetaryMotion;expect(binding.planets).toHaveLength(5);
 expect(binding.planets[0].spin.position.x).toBeCloseTo(binding.solution.orbit*Math.cos(Math.PI/3));expect(binding.planets[0].spin.position.z).toBeCloseTo(binding.solution.orbit*Math.sin(Math.PI/3));
},30_000);
