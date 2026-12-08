// @vitest-environment jsdom
import {beforeAll,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {buildSideDrive} from '@/lib/planetary/sideDrive';
import {defaultSideDrive,sideDriveMeasures,sideDriveMotion} from '@/lib/planetary/sideDriveModel';
import {restoreGroupedChildren} from '@/lib/editorBooleans';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
let r:ManifoldToplevel;beforeAll(async()=>{r=await manifoldModule();r.setup();});
it.each([false,true])('builds a complete fixed-axis drive: motor=%s',motor=>{
 const state={...defaultSideDrive(),motor},shape=buildSideDrive(state,r);expect(shape.groupedShapes!.length).toBeGreaterThan(10);
 const all=restoreGroupedChildren(shape).flatMap(p=>p.groupedShapes?restoreGroupedChildren(p):[p]);
 const solids=all.map(p=>mountObjectSolid(p,r));
 try{for(let i=0;i<solids.length;i++)for(let j=i+1;j<solids.length;j++){
  const a=solids[i].boundingBox(),b=solids[j].boundingBox();if(a.max.some((v,k)=>v<=b.min[k])||b.max.some((v,k)=>v<=a.min[k]))continue;
  const hit=solids[i].intersect(solids[j]);try{expect(hit.volume(),`${all[i].name} / ${all[j].name}`).toBeLessThan(.005);}finally{hit.delete();}
 }}finally{solids.forEach(p=>p.delete());}
},30_000);
it('uses a common-module external pair with the correct reduction and direction',()=>{const s=defaultSideDrive(),d=sideDriveMeasures(s),m=sideDriveMotion(s,1);expect(m.ring).toBeCloseTo(-s.pinionTeeth/d.wheelTeeth);expect(d.axis).toBeCloseTo((d.wheelTeeth+s.pinionTeeth)*s.module/2);});

it('builds a mechanically coupled concentric side drive',()=>{
 const s={...defaultSideDrive(),concentric:true},shape=buildSideDrive(s,r),parts=restoreGroupedChildren(shape),mech=parts.find(p=>p.sideDriveRole==='mechanism')!;expect(mech.groupedShapes).toHaveLength(15);
 const all=parts.flatMap(p=>p.groupedShapes?restoreGroupedChildren(p):[p]),solids=all.map(p=>mountObjectSolid(p,r));
 try{for(let i=0;i<solids.length;i++)for(let j=i+1;j<solids.length;j++){
  const a=solids[i].boundingBox(),b=solids[j].boundingBox();if(a.max.some((v,k)=>v<=b.min[k])||b.max.some((v,k)=>v<=a.min[k]))continue;
  const hit=solids[i].intersect(solids[j]);try{expect(hit.volume(),`${all[i].name} / ${all[j].name}`).toBeLessThan(.005);}finally{hit.delete();}
 }}finally{solids.forEach(p=>p.delete());}
},30_000);

it('animates the fixed side shaft and both concentric stages without editing manufacturing geometry',async()=>{
 const {createShapeObject}=await import('@/components/workplane/viewportShapeObjects');
 const {setMotionPreview,stepPlanetaryPreviews,clearMotionPreview}=await import('@/lib/planetary/motionPreview');
 const s={...defaultSideDrive(),concentric:true},shape=buildSideDrive(s,r,'preview-drive'),before=JSON.stringify(shape),object=createShapeObject(shape,false,undefined,false);
 const binding=object.userData.sideDriveMotion;expect(binding).toBeTruthy();expect(binding.inputs.length).toBeGreaterThan(2);
 setMotionPreview(shape.id,{angle:.5,driveGuides:true});stepPlanetaryPreviews([{object}],0);const motion=sideDriveMotion(s,.5),p=binding.mechanism.userData.planetaryMotion;
 expect(binding.motionGuides.visible).toBe(true);expect(binding.inputArrow.rotation.y).toBeCloseTo(-.5);expect(binding.ringArrow.rotation.y).toBeCloseTo(-motion.ring);expect(binding.carrierArrow.rotation.y).toBeCloseTo(-motion.carrier);expect(binding.stationary.some((n:any)=>n.object===binding.motionGuides)).toBe(false);
 expect(p.ring.rotation.y).toBeCloseTo(-motion.ring);expect(p.outer.ring.rotation.y).toBeCloseTo(-motion.outer!.ring);
 for(const input of binding.inputs)expect(input.rotation.y).toBeCloseTo(-.5);
 expect(JSON.stringify(shape)).toBe(before);clearMotionPreview(shape.id);stepPlanetaryPreviews([{object}],0);expect(binding.inputs[0].rotation.y).toBeCloseTo(0);expect(binding.motionGuides.visible).toBe(false);
},30_000);
it('samples coordinated drive motion including stationary supports',async()=>{
 const {inspectSideDrive}=await import('@/lib/planetary/sideDriveAnalysis');const shape=buildSideDrive(defaultSideDrive(),r);
 const result=inspectSideDrive(shape,r,13);expect(result.collisions).toEqual([]);expect(result.scope).toContain('repeat');
},30_000);
it('round trips the complete native drive and generates a grounded print layout',async()=>{
 const {planetaryExampleProject}=await import('@/lib/planetary/examples');const {importLylProject}=await import('@/lib/lylProject');
 const {boundsForShapes}=await import('@/lib/editorMeshCore');
 const restored=await importLylProject(await planetaryExampleProject('side-crank-print',r));const shape=restored.shapes[0];expect(shape.sideDrive!.layout).toBe('print');
 const children=restoreGroupedChildren(shape);for(const p of children)expect(boundsForShapes([p]).minY).toBeCloseTo(0,4);
 expect(children.some(p=>p.sideDriveRole==='shaft')).toBe(true);expect(children.some(p=>p.sideDriveRole==='grip')).toBe(true);
},30_000);

it('exports the minimum manual print kit with one mechanism and independent accessories, without a slicer profile',async()=>{
 const {sideDrivePrintProject}=await import('@/lib/planetary/exports');
 const {unzipSync,strFromU8}=await import('fflate');
 const s={...defaultSideDrive(),layout:'print' as const,diameter:60,height:8,module:1,pinionTeeth:18,reach:20,gripHeight:12};
 const shape=buildSideDrive(s,r),before=JSON.stringify(shape),files=unzipSync(await sideDrivePrintProject(shape));
 const xml=strFromU8(files['3D/3dmodel.model']);
 expect(xml.match(/<build>([\s\S]*?)<\/build>/)![1].match(/<item /g)).toHaveLength(shape.groupedShapes!.length);
 const mechanism=xml.match(/name="Planetary mechanism — keep together"><components>(.*?)<\/components>/)!;
 expect(mechanism[1].match(/<component /g)).toHaveLength(8);
 expect(Object.keys(files).sort()).toEqual(['3D/3dmodel.model','[Content_Types].xml','_rels/.rels']);
 expect(xml).not.toMatch(/hilbert|top_surface_pattern|enable_support/i);
 expect(JSON.stringify(shape)).toBe(before);
 await expect(sideDrivePrintProject({...shape,sideDrive:{...s,layout:'assembled'}})).rejects.toThrow('Separate print parts');
},30_000);

it('packages exact drive settings and requested support setup without inventing test results',async()=>{
 const {sideDrivePrintArchive}=await import('@/lib/planetary/exports');const {unzipSync,strFromU8}=await import('fflate');
 const s={...defaultSideDrive(),layout:'print' as const},shape=buildSideDrive(s,r),files=unzipSync(await sideDrivePrintArchive(shape));
 expect(JSON.parse(strFromU8(files['recipe.json']))).toEqual(s);
 expect(JSON.parse(strFromU8(files['print-setup.json']))).toMatchObject({support:{enabled:true,type:'tree',topZDistance:.3},embeddedSlicerProfile:false});
 const notes=strFromU8(files['ASSEMBLY.txt']);expect(notes).toContain('Keep the planetary mechanism as one multipart object');expect(notes).toContain('NOT embedded');expect(notes).toContain('Tree supports');
 const csv=strFromU8(files['RESULTS.csv']).trimEnd().split('\n');expect(csv).toHaveLength(2);expect(csv[0].split(',')).toHaveLength(csv[1].split(',').length);expect(csv[1].replaceAll(',','')).toBe('');
 expect(Object.keys(unzipSync(files['Cranky-print-kit.3mf']))).not.toContain('Metadata/project_settings.config');
},30_000);

it('builds compact actual shaft and grip fit sets with clear radial-clearance labels',async()=>{
 const {sideDriveFitCoupons}=await import('@/lib/planetary/calibration');
 const state={...defaultSideDrive(),diameter:60,height:8,module:1,pinionTeeth:18,reach:20,gripHeight:12},sets=sideDriveFitCoupons(state,r);
 expect(sets).toHaveLength(3);const bushVolumes:number[]=[],gripVolumes:number[]=[];
 for(const [i,set]of sets.entries()){
  expect(set.sideDrive).toBeUndefined();const parts=restoreGroupedChildren(set);expect(parts).toHaveLength(7);
  expect(parts.map(p=>p.sideDriveRole).filter(Boolean).sort()).toEqual(['arm','arm-nut','grip','grip-cap','lower-bushing','shaft']);
  expect(parts.find(p=>p.kind==='text')!.text).toBe(`C ${[.15,.25,.35][i].toFixed(2)}`);
  for(const role of ['lower-bushing','grip']){const solid=mountObjectSolid(parts.find(p=>p.sideDriveRole===role)!,r);try{(role==='grip'?gripVolumes:bushVolumes).push(solid.volume());}finally{solid.delete();}}
  const solids=parts.filter(p=>p.kind!=='text').map(p=>mountObjectSolid(p,r));try{for(const solid of solids){expect(solid.status()).toBe('NoError');expect(solid.boundingBox().min[1]).toBeCloseTo(0,4);}}finally{solids.forEach(s=>s.delete());}
 }
 expect(bushVolumes[0]).toBeGreaterThan(bushVolumes[1]);expect(bushVolumes[1]).toBeGreaterThan(bushVolumes[2]);
 expect(gripVolumes[0]).toBeGreaterThan(gripVolumes[1]);expect(gripVolumes[1]).toBeGreaterThan(gripVolumes[2]);
 expect(()=>sideDriveFitCoupons({...state,motor:true},r)).toThrow('hand crank');
},30_000);

it('checks the exact compact first-print recipe through sampled assembled motion',async()=>{
 const {inspectSideDrive}=await import('@/lib/planetary/sideDriveAnalysis');
 const state={...defaultSideDrive(),diameter:60,height:8,module:1,pinionTeeth:18,reach:20,gripHeight:12};
 const result=inspectSideDrive(buildSideDrive(state,r),r,97);
 expect(result.collisions).toEqual([]);expect(result.samples).toBe(97);
},60_000);

it.each([false,true])('counts actual printed bodies and identifies purchased motor hardware: motor=%s',async motor=>{
 const {sideDrivePartsList}=await import('@/lib/planetary/sideDriveAnalysis');const state={...defaultSideDrive(),motor},shape=buildSideDrive(state,r);
 const parts=restoreGroupedChildren(shape).flatMap(p=>p.groupedShapes?restoreGroupedChildren(p):[p]),bom=sideDrivePartsList(state);
 expect(bom[0]).toContain(`${parts.length} printed bodies total`);
 expect(bom.join(' ')).toContain('2 printed upper-support screws');
 if(motor){expect(bom.join(' ')).toContain('4 purchased screws');expect(bom.join(' ')).not.toContain('1 retaining nut');}
 else expect(bom.join(' ')).toContain('1 retaining nut');
},30_000);

it.each(['608','625','695','623'] as const)('checks coordinated geometry with the %s bearing preset',async support=>{
 const {inspectSideDrive}=await import('@/lib/planetary/sideDriveAnalysis');const state={...defaultSideDrive(),support};
 const shape=buildSideDrive(state,r),parts=restoreGroupedChildren(shape);
 expect(parts.some(p=>p.sideDriveRole==='lower-bushing'||p.sideDriveRole==='upper-bushing')).toBe(false);
 expect(inspectSideDrive(shape,r,13).collisions).toEqual([]);
},30_000);

it('shows optional projected drive footprints without changing manufacturing geometry',async()=>{
 const {createShapeObject}=await import('@/components/workplane/viewportShapeObjects');
 const {setMotionPreview,stepPlanetaryPreviews,clearMotionPreview}=await import('@/lib/planetary/motionPreview');
 const state=defaultSideDrive(),shape=buildSideDrive(state,r,'footprint-drive'),before=JSON.stringify(shape),object=createShapeObject(shape,false,undefined,false);
 const footprint=object.userData.sideDriveMotion.footprints;expect(footprint.visible).toBe(false);expect(footprint.children).toHaveLength(3);
 setMotionPreview(shape.id,{footprints:true,angle:.3});stepPlanetaryPreviews([{object}],0);expect(footprint.visible).toBe(true);
 expect(footprint.children.map((p:{name:string})=>p.name)).toContain('Crank and grip swept footprint');
 const crank=footprint.children[2],points=crank.geometry.getAttribute('position'),d=sideDriveMeasures(state);
 expect(points.getX(0)).toBeCloseTo(shape.sideDriveAxis![0]+d.axis+state.reach+9,4);
 expect(JSON.stringify(shape)).toBe(before);clearMotionPreview(shape.id);stepPlanetaryPreviews([{object}],0);expect(footprint.visible).toBe(false);
},30_000);

it.each(['print','assembled'] as const)('recognizes the unscaled generated dimensions of a %s drive',async layout=>{
 const {planetaryHasNativeScale}=await import('@/lib/planetary/manufacturingScale');const shape=buildSideDrive({...defaultSideDrive(),layout},r);
 expect(planetaryHasNativeScale(shape)).toBe(true);expect(planetaryHasNativeScale({...shape,width:shape.width*2})).toBe(false);
},30_000);

it('refuses a stretched dedicated drive export instead of scaling shaft fits',async()=>{
 const {sideDrivePrintProject}=await import('@/lib/planetary/exports'),shape=buildSideDrive({...defaultSideDrive(),layout:'print'},r);
 await expect(sideDrivePrintProject({...shape,width:shape.width*1.2})).rejects.toThrow('shaft and gear clearances');
});

it('refuses a complete-kit export with missing small fasteners or missing planets',async()=>{
 const {sideDriveIsComplete}=await import('@/lib/planetary/sideDriveIntegrity'),{sideDrivePrintProject}=await import('@/lib/planetary/exports');
 const shape=buildSideDrive({...defaultSideDrive(),layout:'print'},r),before=JSON.stringify(shape);expect(sideDriveIsComplete(shape)).toBe(true);
 const missing={...shape,groupedShapes:shape.groupedShapes!.filter(p=>p.sideDriveRole!=='arm-nut')};expect(sideDriveIsComplete(missing)).toBe(false);await expect(sideDrivePrintProject(missing)).rejects.toThrow('incomplete');
 const planetMissing={...shape,groupedShapes:shape.groupedShapes!.map(p=>p.sideDriveRole==='mechanism'?{...p,groupedShapes:p.groupedShapes!.slice(1)}:p)};expect(sideDriveIsComplete(planetMissing)).toBe(false);
 expect(JSON.stringify(shape)).toBe(before);
},30_000);
it('prints the upper ring from a 45 degree annular lead-in while retaining its full native tooth face',()=>{
 const state={...defaultSideDrive(),concentric:true},d=sideDriveMeasures(state),oldState={...state,upperToothRamp:false};
 const compound=(s:typeof state)=>{const root=buildSideDrive(s,r),mechanism=restoreGroupedChildren(root).find(p=>p.sideDriveRole==='mechanism')!;return mountObjectSolid(restoreGroupedChildren(mechanism)[1],r);};
 const body=compound(state),old=compound(oldState),R=state.diameter/2,start=d.bottom+state.height+1;
 expect(d.upperRampRise).toBeCloseTo(state.module*(d.innerWheelTeeth+2)/2-R);expect(d.upperRampRise).toBeGreaterThan(0);expect(d.upperGearBottom-(state.height+1)).toBeCloseTo(d.upperRampRise);
 try{
  const mesh=body.getMesh();let count=0;
  for(let i=0;i<mesh.numVert;i++){const x=mesh.vertProperties[i*mesh.numProp],y=mesh.vertProperties[i*mesh.numProp+1],z=mesh.vertProperties[i*mesh.numProp+2],rise=y-start;if(rise>.001&&rise<d.upperRampRise-.001){count++;expect(Math.hypot(x,z)).toBeLessThanOrEqual(R+rise+.002);expect(Math.hypot(x,z)).toBeGreaterThanOrEqual(R-1.2-rise-.002);}}
  expect(count).toBeGreaterThan(12);
  const raw=r.Manifold.cylinder(5.8,R+20,R+20,128),turned=raw.rotate([-90,0,0]),clip=turned.translate([0,d.bottom+d.upperGearBottom+.1,0]),moved=old.translate([0,d.upperRampRise,0]),a=body.intersect(clip),b=moved.intersect(clip),missing=b.subtract(a),extra=a.subtract(b);
  try{expect(missing.volume()).toBeLessThan(.05);expect(extra.volume()).toBeLessThan(.05);}finally{raw.delete();turned.delete();clip.delete();moved.delete();a.delete();b.delete();missing.delete();extra.delete();}
 }finally{body.delete();old.delete();}
 expect(sideDriveMeasures({...state,upperToothRamp:undefined}).upperRampRise).toBeCloseTo(d.upperRampRise);
},30_000);
it('strengthens the spinning-grip cap with matching coarse threads without clamping the sleeve',async()=>{
 const {sideDriveGrip,sideDriveKey}=await import('@/lib/planetary/sideDriveModel'),{boundsForShapesOfVertices}=await import('@/lib/editorMeshCore');const s=defaultSideDrive(),d=sideDriveGrip(s),root=buildSideDrive(s,r),parts=restoreGroupedChildren(root),cap=parts.find(p=>p.sideDriveRole==='grip-cap')!,grip=parts.find(p=>p.sideDriveRole==='grip')!,arm=parts.find(p=>p.sideDriveRole==='arm')!;
 expect(d).toMatchObject({journal:10,screw:6,length:8});expect(cap.threadDiameter).toBe(6);expect(cap.threadPitch).toBe(2);
 const sleeve=mountObjectSolid(grip,r);try{for(const p of [cap,arm]){const other=mountObjectSolid(p,r);try{const overlap=sleeve.intersect(other);try{expect(overlap.volume()).toBeLessThan(.005);}finally{overlap.delete();}}finally{other.delete();}}}finally{sleeve.delete();}
 expect(boundsForShapesOfVertices([grip]).maxX-boundsForShapesOfVertices([grip]).minX).toBeCloseTo(18,4);
 expect(sideDriveKey({...s,reinforcedGrip:false})).not.toBe(sideDriveKey({...s,reinforcedGrip:undefined}));
},30_000);
it('tightens the planetary mesh and helix independently of shaft fits and full gear height',async()=>{
 const {tighterSideDriveFit,sideDriveMechanism,validateSideDrive}=await import('@/lib/planetary/sideDriveModel'),{solvePlanetary}=await import('@/lib/planetary/model');
 const s={...defaultSideDrive(),normalGap:.16,gearSettings:undefined,concentric:true},before=JSON.stringify(s),next=tighterSideDriveFit(s),a=sideDriveMechanism(s),b=sideDriveMechanism(next);validateSideDrive(next);expect(JSON.stringify(s)).toBe(before);
 expect(next.normalGap).toBe(.15);expect(b.helix).toBe(35);expect(b.axialAllowance).toBe(0);expect(next.clearance).toBe(s.clearance);expect(b.height).toBe(a.height);expect([b.sunTeeth,b.planetTeeth,b.ringTeeth]).toEqual([a.sunTeeth,a.planetTeeth,a.ringTeeth]);
 expect(solvePlanetary(b).backlash).toBeLessThan(solvePlanetary(a).backlash);expect(solvePlanetary(b).retentionTravel).toBeGreaterThan(solvePlanetary(a).retentionTravel);expect(buildSideDrive(next,r).groupedShapes).toBeTruthy();
},30_000);

it('defaults new crank assemblies to the confirmed follow-up fit and reinforced grip',async()=>{
 const {sideDriveMechanism}=await import('@/lib/planetary/sideDriveModel');const s=defaultSideDrive(),gear=sideDriveMechanism(s);expect(s.normalGap).toBe(.15);expect(gear.helix).toBe(35);expect(gear.axialAllowance).toBe(0);expect(s.reinforcedGrip).toBe(true);expect(s.upperToothRamp).toBe(true);expect(s.clearance).toBe(.25);
});
