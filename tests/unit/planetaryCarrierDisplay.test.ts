// @vitest-environment jsdom
import {beforeAll,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {defaultCarrierGearbox,axialCartridgeIsComplete} from '@/lib/planetary/axialCartridgeModel';
import {buildAxialCartridgeShape} from '@/lib/planetary/axialCartridge';
import {restoreGroupedChildren} from '@/lib/editorBooleans';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
let r:ManifoldToplevel;beforeAll(async()=>{r=await manifoldModule();r.setup();});
for(const mode of ['none','cam','slider-crank'] as const)it(`builds connected display geometry: ${mode}`,()=>{
 const s={...defaultCarrierGearbox(),displayDeck:true,inputDrive:'crank' as const,outputMotion:mode},root=buildAxialCartridgeShape(s,r,'display');
 expect(axialCartridgeIsComplete(root)).toBe(true);
 for(const p of restoreGroupedChildren(root)){const b=mountObjectSolid(p,r);try{expect(b.volume(),p.name).toBeGreaterThan(0);expect(b.status(),p.name).toBe('NoError');}finally{b.delete();}}
},30_000);
it('builds a physically keyed second stage and stationary support columns',()=>{
 const root=buildAxialCartridgeShape({...defaultCarrierGearbox(),stages:2,inputDrive:'crank'},r,'stack');
 expect(axialCartridgeIsComplete(root)).toBe(true);expect(root.groupedShapes?.some(p=>p.axialCartridgeRole==='stage')).toBe(true);
},30_000);
it('builds the linked removable Sasquatch scene without modifying artwork sources',async()=>{
 const {buildCarrierScene}=await import('@/lib/planetary/carrierScene');const shapes=buildCarrierScene(r),root=shapes[0];expect(shapes).toHaveLength(4);expect(axialCartridgeIsComplete(root)).toBe(true);expect(root.axialCartridge?.artwork).toHaveLength(5);
 expect(root.groupedShapes?.filter(p=>p.axialCartridgeRole==='artwork')).toHaveLength(5);
},30_000);
for(const mode of ['cam','slider-crank'] as const)it(`keeps the physical ${mode} mechanism clear through a sampled full output cycle`,async()=>{
 const {carrierMotionPose}=await import('@/lib/planetary/carrierDisplayModel');
 const root=buildAxialCartridgeShape({...defaultCarrierGearbox(),displayDeck:true,outputMotion:mode,inputDrive:'crank'},r,'sweep'),parts=restoreGroupedChildren(root),fixed=parts.filter(p=>['housing','lid','display-frame','guide'].includes(p.axialCartridgeRole!)).map(p=>mountObjectSolid(p,r));
 const moving=parts.filter(p=>['carrier','motion-slider','motion-rod','motion-cap'].includes(p.axialCartridgeRole!));
 const bodies=moving.map(p=>mountObjectSolid(p,r));
 try{for(let n=0;n<16;n++){
  const angle=n*Math.PI/8,pose=carrierMotionPose(angle,mode),neutral=carrierMotionPose(0,mode);
  for(const [i,p] of moving.entries()){
   const role=p.axialCartridgeRole;let body;
   if(role==='carrier')body=bodies[i].rotate([0,-angle*180/Math.PI,0]);
   else if(role==='motion-slider'||role==='motion-cap'&&moving.filter(p=>p.axialCartridgeRole==='motion-cap').indexOf(p)===1)body=bodies[i].translate([pose.slider-neutral.slider,0,0]);
   else if(role==='motion-rod'){const a=bodies[i].translate([-6,0,0]),b=a.rotate([0,-pose.rodAngle*180/Math.PI,0]);body=b.translate([pose.x,0,pose.z]);a.delete();b.delete();}
   else body=bodies[i].translate([pose.x-6,0,pose.z]);
   try{for(const f of fixed){const overlap=body.intersect(f);try{expect(overlap.volume(),`${p.id} at output ${n}/16; moving ${JSON.stringify(body.boundingBox())}; fixed ${JSON.stringify(f.boundingBox())}`).toBeLessThan(.03);}finally{overlap.delete();}}}finally{body.delete();}
  }
 }}finally{bodies.forEach(p=>p.delete());fixed.forEach(p=>p.delete());}
},30_000);
it('uses the actual cascaded reduction and closed linkage equations in transient preview',async()=>{
 const {createShapeObject}=await import('@/components/workplane/viewportShapeObjects'),{setMotionPreview,clearMotionPreview,stepPlanetaryPreviews}=await import('@/lib/planetary/motionPreview'),{carrierMotionPose}=await import('@/lib/planetary/carrierDisplayModel');
 const root=buildAxialCartridgeShape({...defaultCarrierGearbox(),stages:2,inputDrive:'crank',outputMotion:'slider-crank'},r,'preview'),before=JSON.stringify(root),object=createShapeObject(root,false,undefined,false);
 setMotionPreview(root.id,{angle:1.7,focus:'output'});stepPlanetaryPreviews([{object}],0,0);
 const first=object.userData.planetaryMotion,upper=first.coupled[0].userData.planetaryMotion,angle=1.7/first.solution.ratio,output=angle/upper.solution.ratio,pose=carrierMotionPose(output,'slider-crank');
 expect(upper.sun.rotation.y).toBeCloseTo(-angle);expect(upper.carrier.rotation.y).toBeCloseTo(-output);expect(upper.mechanism.slider.position.x).toBeCloseTo(pose.slider-38);expect(upper.mechanism.rod.rotation.y).toBeCloseTo(-pose.rodAngle);expect(Math.hypot(pose.slider-pose.x,pose.z)).toBeCloseTo(32);expect(JSON.stringify(root)).toBe(before);
 expect(first.roleMaterials.filter((p:{role:string})=>p.role==='housing').every((p:{material:{opacity:number}})=>p.material.opacity<.2)).toBe(true);
 clearMotionPreview(root.id);
},30_000);
it('keeps linked sources editable across save, insertion and source refresh, and packages independent print bodies',async()=>{
 const {buildCarrierScene}=await import('@/lib/planetary/carrierScene'),{exportLylProject,importLylProject}=await import('@/lib/lylProject'),{DEFAULT_WORKPLANE_WORKSPACE}=await import('@/lib/workplaneSettings'),{preparePlanetaryExample}=await import('@/lib/planetary/insertExample'),{refreshCarrierArtwork}=await import('@/lib/planetary/carrierDisplayModel'),{carrierBuildArchive}=await import('@/lib/planetary/exports'),{unzipSync,strFromU8}=await import('fflate'),{boundsForShapesOfVertices}=await import('@/lib/editorMeshCore');
 const shapes=buildCarrierScene(r),saved=await exportLylProject({projectId:'display',projectName:'Sasquatch',createdAt:1,modifiedAt:2,shapes,history:[],historyIndex:0,assets:[],snapGrid:1,placementElevation:0,workspace:DEFAULT_WORKPLANE_WORKSPACE});
 const restored=(await importLylProject(saved)).shapes,root=restored[0];expect(axialCartridgeIsComplete(root)).toBe(true);expect(root.axialCartridge?.generatedFor?.length).toBeLessThan(4000);
 const incoming=preparePlanetaryExample(restored,[],[],[]).shapes;expect(incoming[0].axialCartridge?.artwork?.[0].sourceId).toBe(incoming[1].id);
 const sourceBefore=JSON.stringify(restored[1]);const changed={...restored[1],width:restored[1].width*1.1};const refreshed=refreshCarrierArtwork(root.axialCartridge!,[changed,...restored.slice(2)]);expect(refreshed).not.toBe(root.axialCartridge);expect(refreshed.generatedFor).toBeUndefined();expect(JSON.stringify(restored[1])).toBe(sourceBefore);
 const print=buildAxialCartridgeShape({...root.axialCartridge!,layout:'print'},r,'print-scene'),files=unzipSync(await carrierBuildArchive(print));
 expect(Object.keys(files).filter(p=>p.endsWith('.stl'))).toHaveLength(print.groupedShapes!.length);expect(strFromU8(files['ASSEMBLY.txt'])).toContain('STL files');expect(strFromU8(files['PARTS.csv'])).toContain('quantity');
 const model=unzipSync(files['Carrier-gearbox.3mf']);expect(Object.keys(model).some(k=>/config|settings/i.test(k))).toBe(false);expect((strFromU8(model['3D/3dmodel.model']).match(/<item /g)??[])).toHaveLength(print.groupedShapes!.length);
 for(const p of restoreGroupedChildren(print))expect(boundsForShapesOfVertices([p]).minY,p.name).toBeCloseTo(0,4);
},30_000);
it('exports both coupled stages as independent grounded bodies while retaining editable nested recipes',async()=>{
 const {axialCartridgePrintProject}=await import('@/lib/planetary/exports'),{carrierPrintBodies}=await import('@/lib/planetary/carrierDisplayModel'),{boundsForShapesOfVertices}=await import('@/lib/editorMeshCore'),{unzipSync,strFromU8}=await import('fflate');
 const root=buildAxialCartridgeShape({...defaultCarrierGearbox(),stages:2,inputDrive:'crank',layout:'print'},r,'print-stack');expect(axialCartridgeIsComplete(root)).toBe(true);const bodies=carrierPrintBodies(root);expect(bodies).toHaveLength(61);for(const p of bodies)expect(boundsForShapesOfVertices([p]).minY,p.name).toBeCloseTo(0,4);
 expect((strFromU8(unzipSync(await axialCartridgePrintProject(root))['3D/3dmodel.model']).match(/<item /g)??[])).toHaveLength(61);
},30_000);
it('keeps the rotating interstage key clear of the upper housing and inside its matching sun socket',()=>{
 const root=buildAxialCartridgeShape({...defaultCarrierGearbox(),stages:2,inputDrive:'crank'},r,'keyed-stack'),parts=restoreGroupedChildren(root),upper=parts.find(p=>p.axialCartridgeRole==='stage')!,upperParts=restoreGroupedChildren(upper);
 const carrier=mountObjectSolid(parts.find(p=>p.axialCartridgeRole==='carrier')!,r),housing=mountObjectSolid(upperParts.find(p=>p.axialCartridgeRole==='housing')!,r),sun=mountObjectSolid(upperParts.find(p=>p.axialCartridgeRole==='sun')!,r),base=mountObjectSolid(parts.find(p=>p.axialCartridgeRole==='housing')!,r);
 try{for(const angle of [0,15,45,90,135,225,315]){const moving=carrier.rotate([0,angle,0]),driven=sun.rotate([0,angle,0]);try{for(const b of [housing,base,driven]){const overlap=moving.intersect(b);try{expect(overlap.volume(),`key at ${angle}`).toBeLessThan(.03);}finally{overlap.delete();}}}finally{moving.delete();driven.delete();}}}finally{carrier.delete();housing.delete();sun.delete();base.delete();}
},30_000);
it('keeps the complete animated Sasquatch scene clear of its fixed scenery and guides in sampled poses',async()=>{
 const {buildCarrierScene}=await import('@/lib/planetary/carrierScene'),{carrierMotionPose}=await import('@/lib/planetary/carrierDisplayModel');const root=buildCarrierScene(r)[0],parts=restoreGroupedChildren(root),state=root.axialCartridge!;
 const target=(p:typeof parts[number])=>state.artwork?.find(a=>a.id===p.sideDriveAttachmentKey)?.target;
 const fixed=parts.filter(p=>['housing','guide'].includes(p.axialCartridgeRole!)||['artwork','artwork-screw'].includes(p.axialCartridgeRole!)&&target(p)==='housing').map(p=>mountObjectSolid(p,r));
 const moving=parts.filter(p=>p.axialCartridgeRole==='carrier'||p.axialCartridgeRole==='motion-slider'||['artwork','artwork-screw'].includes(p.axialCartridgeRole!)&&target(p)!=='housing'),bodies=moving.map(p=>mountObjectSolid(p,r));
 try{for(let i=0;i<16;i++){const angle=i*Math.PI/8,pose=carrierMotionPose(angle,'cam');for(const [j,p]of moving.entries()){const body=p.axialCartridgeRole==='motion-slider'||target(p)==='slider'?bodies[j].translate([pose.slider-6,0,0]):bodies[j].rotate([0,-angle*180/Math.PI,0]);try{for(const b of fixed){const overlap=body.intersect(b);try{expect(overlap.volume(),`${p.name} at pose ${i}`).toBeLessThan(.03);}finally{overlap.delete();}}}finally{body.delete();}}}}finally{bodies.forEach(p=>p.delete());fixed.forEach(p=>p.delete());}
},30_000);
it('mounts a second figure on the intermediate carrier with a different physical output speed',async()=>{
 const {makePlanetaryAttachment}=await import('@/lib/planetary/attachments'),{kitPrimitive}=await import('@/lib/planetary/crankMount'),{createShapeObject}=await import('@/components/workplane/viewportShapeObjects'),{setMotionPreview,clearMotionPreview,stepPlanetaryPreviews}=await import('@/lib/planetary/motionPreview');
 const source={...kitPrimitive('cylinder',6,6,2),id:'two-speeds-source',name:'Editable badge'};
 const artwork=[{...makePlanetaryAttachment(source,'fast-figure'),target:'intermediate' as const,removable:true,x:64},{...makePlanetaryAttachment(source,'slow-figure'),target:'output' as const,removable:true,x:0}];
 const root=buildAxialCartridgeShape({...defaultCarrierGearbox(),stages:2,inputDrive:'crank',artwork},r,'two-speeds');expect(axialCartridgeIsComplete(root)).toBe(true);
 const physical=restoreGroupedChildren(root),upperBody=mountObjectSolid(physical.find(p=>p.axialCartridgeRole==='stage')!,r),lowerHousing=mountObjectSolid(physical.find(p=>p.axialCartridgeRole==='housing')!,r);
 try{for(const part of physical.filter(p=>['artwork','artwork-screw'].includes(p.axialCartridgeRole!))){const body=mountObjectSolid(part,r);try{for(let angle=0;angle<360;angle+=45){const posed=body.rotate([0,angle,0]);try{for(const fixed of [upperBody,lowerHousing]){const overlap=posed.intersect(fixed);try{expect(overlap.volume(),`${part.name} at ${angle}`).toBeLessThan(.03);}finally{overlap.delete();}}}finally{posed.delete();}}}finally{body.delete();}}}finally{upperBody.delete();lowerHousing.delete();}
 const object=createShapeObject(root,false,undefined,false);setMotionPreview(root.id,{angle:2});stepPlanetaryPreviews([{object}],0,0);const first=object.userData.planetaryMotion,second=first.coupled[0].userData.planetaryMotion;
 expect(first.outputAccessories).toHaveLength(2);expect(second.outputAccessories).toHaveLength(2);expect(first.outputAccessories[0].rotation.y).toBeCloseTo(-2/first.solution.ratio);expect(second.outputAccessories[0].rotation.y).toBeCloseTo(-2/first.solution.ratio/second.solution.ratio);clearMotionPreview(root.id);
},30_000);
