// @vitest-environment jsdom
import {beforeAll,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {buildSideDrive} from '@/lib/planetary/sideDrive';
import {defaultSideDrive,sideDriveKey,validateSideDrive,type SideDriveArtwork} from '@/lib/planetary/sideDriveModel';
import {makePlanetaryAttachment,containsPlanetary} from '@/lib/planetary/attachments';
import {refreshSideDriveArtwork} from '@/lib/planetary/sideDriveArtwork';
import {kitPrimitive} from '@/lib/planetary/crankMount';
import {restoreGroupedChildren} from '@/lib/editorBooleans';
import {boundsForShapes} from '@/lib/editorMeshCore';
import {sideDrivePrintProject} from '@/lib/planetary/exports';
import {exportLylProject,importLylProject} from '@/lib/lylProject';
import {DEFAULT_WORKPLANE_WORKSPACE} from '@/lib/workplaneSettings';
let r:ManifoldToplevel;beforeAll(async()=>{r=await manifoldModule();r.setup();});
const source=()=>({...kitPrimitive('cylinder',3,3,2),id:'art-source',name:'Tiny ornament'});
function ornament(target:SideDriveArtwork['target']='all-planets'):SideDriveArtwork{return {...makePlanetaryAttachment(source(),'ornament'),target};}
it('builds actual front artwork on moving planets and fixed base while preserving source',()=>{
 const art=ornament(),base={...ornament('base'),id:'base-art',x:-23},before=JSON.stringify(art.source),shape=buildSideDrive({...defaultSideDrive(),artwork:[art,base]},r);
 const parts=restoreGroupedChildren(shape),mechanism=parts.find(p=>p.sideDriveRole==='mechanism')!,gears=restoreGroupedChildren(mechanism);
 expect(gears[2].height).toBeGreaterThan(defaultSideDrive().height+1);expect(gears[3].height).toBe(gears[2].height);
 expect(shape.sideDrive!.generatedFor).toBe(sideDriveKey(shape.sideDrive!));expect(JSON.stringify(art.source)).toBe(before);expect(containsPlanetary(shape)).toBe(true);
},30_000);
it('round trips source assets and exports decorated print parts without stale markers',async()=>{
 const shape=buildSideDrive({...defaultSideDrive(),layout:'print',artwork:[ornament()]},r);
 const bytes=await exportLylProject({projectId:'art',projectName:'Cranky art',createdAt:1,modifiedAt:2,shapes:[shape],history:[],historyIndex:0,assets:[],snapGrid:1,placementElevation:0,workspace:DEFAULT_WORKPLANE_WORKSPACE});
 const saved=await importLylProject(bytes),restored=saved.shapes[0];
 expect(restored.sideDrive!.artwork![0].source.importedMesh!.positions.length).toBeGreaterThan(0);expect(restored.sideDrive!.generatedFor).toBe(sideDriveKey(restored.sideDrive!));
 expect((await sideDrivePrintProject(restored)).length).toBeGreaterThan(500);
 for(const p of restoreGroupedChildren(restored))expect(boundsForShapes([p]).minY).toBeCloseTo(0,4);
 await expect(sideDrivePrintProject({...restored,sideDrive:{...restored.sideDrive!,artwork:[{...restored.sideDrive!.artwork![0],scale:.8}]}})).rejects.toThrow('Apply drive settings');
},30_000);
it('refreshes linked sources and preserves missing-source snapshots without claiming current geometry',()=>{
 const s={...defaultSideDrive(),artwork:[ornament('base')]},next=refreshSideDriveArtwork(s,[{...source(),height:3}]);
 expect(next).not.toBe(s);expect(next.artwork![0].target).toBe('base');expect(next.artwork![0].source.height).toBeCloseTo(3);expect(next.generatedFor).toBeUndefined();
 const missing=refreshSideDriveArtwork(next,[]);expect(missing.artwork![0].unresolved).toContain('missing');expect(missing.artwork![0].source).toBe(next.artwork![0].source);expect(refreshSideDriveArtwork(missing,[])).toBe(missing);
});
it('rejects disconnected artwork and references to another mechanism',()=>{
 expect(()=>buildSideDrive({...defaultSideDrive(),artwork:[{...ornament(),offset:10}]},r)).toThrow('overlap');
 const assembly={...source(),sideDrive:defaultSideDrive()};expect(()=>makePlanetaryAttachment(assembly,'bad')).toThrow('outside');
 expect(()=>validateSideDrive({...defaultSideDrive(),artwork:[ornament('outer-ring')]})).toThrow('concentric');
},30_000);

it('refreshes artwork through native scene references while keeping the axis and part IDs',async()=>{
 const {needsPlanetaryReferenceRefresh,refreshPlanetaryReferences}=await import('@/lib/planetary/references');
 const shape=buildSideDrive({...defaultSideDrive(),artwork:[ornament()]},r,'linked-drive');shape.x+=30;shape.z+=20;
 const ids=shape.groupedShapes!.map(p=>p.id),axis=[shape.x+shape.sideDriveAxis![0],shape.z+shape.sideDriveAxis![1]],changed={...source(),height:3};
 expect(needsPlanetaryReferenceRefresh([changed,shape])).toBe(true);
 const next=await refreshPlanetaryReferences([changed,shape],async()=>{throw Error('Wrong worker');},async(s,id)=>buildSideDrive(s,r,id));
 expect(next[1].sideDrive!.artwork![0].source.height).toBeCloseTo(3);expect(next[1].groupedShapes!.map(p=>p.id)).toEqual(ids);
 expect(next[1].x+next[1].sideDriveAxis![0]).toBeCloseTo(axis[0]);expect(next[1].z+next[1].sideDriveAxis![1]).toBeCloseTo(axis[1]);
},30_000);

it.each(['assembled','print'] as const)('builds removable keyed artwork with native cross screws: %s',layout=>{
 const art={...ornament('planet-1'),connector:{kind:'hex-screw' as const,clearance:.25}},shape=buildSideDrive({...defaultSideDrive(),layout,artwork:[art]},r,'mounted');
 expect(shape.sideDrive!.artwork![0].connector?.kind).toBe('hex-screw');
 const parts=restoreGroupedChildren(shape),gear=restoreGroupedChildren(parts.find(p=>p.sideDriveRole==='mechanism')!)[2];
 if(layout==='assembled'){expect(gear.groupedShapes).toHaveLength(3);expect(gear.groupedShapes!.some(p=>p.sideDriveRole==='artwork-screw')).toBe(true);}
 else{expect(parts.filter(p=>p.sideDriveRole==='artwork')).toHaveLength(1);expect(parts.filter(p=>p.sideDriveRole==='artwork-screw')).toHaveLength(1);for(const p of parts)expect(boundsForShapes([p]).minY).toBeCloseTo(0,4);}
},30_000);

it('exports repeated removable ornaments independently and rejects missing connector parts',async()=>{
 const {sideDriveIsComplete}=await import('@/lib/planetary/sideDriveIntegrity'),{unzipSync,strFromU8}=await import('fflate');
 const shape=buildSideDrive({...defaultSideDrive(),layout:'print',artwork:[{...ornament(),connector:{kind:'hex-screw',clearance:.25}}]},r,'repeated-mounts');
 expect(sideDriveIsComplete(shape)).toBe(true);expect(shape.groupedShapes!.filter(p=>p.sideDriveRole==='artwork')).toHaveLength(6);
 const xml=strFromU8(unzipSync(await sideDrivePrintProject(shape))['3D/3dmodel.model']);expect(xml.match(/<item /g)).toHaveLength(25);
 const incomplete={...shape,groupedShapes:shape.groupedShapes!.filter((p,i)=>i!==shape.groupedShapes!.findIndex(c=>c.sideDriveRole==='artwork-screw'))};expect(sideDriveIsComplete(incomplete)).toBe(false);
 await expect(sideDrivePrintProject(incomplete)).rejects.toThrow('incomplete');
},30_000);
it('round trips a mounted assembly and keeps the ornaments on the animated planet wrappers',async()=>{
 const {createShapeObject}=await import('@/components/workplane/viewportShapeObjects'),{setMotionPreview,clearMotionPreview,stepPlanetaryPreviews}=await import('@/lib/planetary/motionPreview');
 const shape=buildSideDrive({...defaultSideDrive(),artwork:[{...ornament('planet-1'),connector:{kind:'hex-screw',clearance:.25}}]},r,'mounted-preview');
 const restored=(await importLylProject(await exportLylProject({projectId:'mounted',projectName:'Mounted',createdAt:1,modifiedAt:2,shapes:[shape],history:[],historyIndex:0,assets:[],snapGrid:1,placementElevation:0,workspace:DEFAULT_WORKPLANE_WORKSPACE}))).shapes[0];
 const before=JSON.stringify(restored),object=createShapeObject(restored,false,undefined,false),binding=object.userData.sideDriveMotion,planet=binding.mechanism.userData.planetaryMotion.planets[0];
 const roles:string[]=[];planet.spin.traverse((p:any)=>{if(p.userData.sideDriveRole)roles.push(p.userData.sideDriveRole);});expect(roles).toContain('artwork');expect(roles).toContain('artwork-screw');
 setMotionPreview(restored.id,{angle:1});stepPlanetaryPreviews([{object}],0);expect(planet.orbit.rotation.y).not.toBe(0);expect(JSON.stringify(restored)).toBe(before);clearMotionPreview(restored.id);
},30_000);

it('preserves removable ornament and screw IDs when switching nested assembly to print layout',async()=>{
 const {retainSideDriveIds}=await import('@/lib/planetary/sideDriveArtwork');
 const s={...defaultSideDrive(),artwork:[{...ornament('planet-1'),connector:{kind:'hex-screw' as const,clearance:.25}}]},assembled=buildSideDrive(s,r,'stable-mounts');
 const get=(p:any):any[]=>[p,...(p.groupedShapes??[]).flatMap(get)],old=get(assembled).filter(p=>p.sideDriveAttachmentKey);old.forEach((p,i)=>p.id=`imported-part-${i}`);
 const next=retainSideDriveIds(buildSideDrive({...s,layout:'print'},r,'stable-mounts'),assembled),parts=get(next).filter(p=>p.sideDriveAttachmentKey);
 expect(parts.map(p=>p.id).sort()).toEqual(old.map(p=>p.id).sort());
},30_000);

it('includes actual removable socket geometry in conservative radial sweep guides',async()=>{
 const {sideDriveFootprintCircles}=await import('@/lib/planetary/footprints'),{sideDriveMechanism}=await import('@/lib/planetary/sideDriveModel'),{solvePlanetary}=await import('@/lib/planetary/model');
 const s={...defaultSideDrive(),artwork:[{...ornament('planet-1'),connector:{kind:'hex-screw' as const,clearance:.25}}]},shape=buildSideDrive(s,r),before=JSON.stringify(shape),q=solvePlanetary(sideDriveMechanism(s));
 const circles=sideDriveFootprintCircles(s,shape.sideDriveAxis!,shape.groupedShapes),outside=circles.find(c=>c.name==='Inner decorated planet sweep outer bound')!;
 expect(circles).toHaveLength(6);expect(outside.radius).toBeGreaterThan(q.orbit+8);expect(JSON.stringify(shape)).toBe(before);
},30_000);
