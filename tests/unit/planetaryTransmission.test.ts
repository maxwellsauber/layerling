// @vitest-environment jsdom
import {beforeAll,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {loadTextFonts} from '@/lib/textFonts';
import {defaultSideDrive} from '@/lib/planetary/sideDriveModel';
import {buildSideDrive} from '@/lib/planetary/sideDrive';
import {sideDriveIsComplete} from '@/lib/planetary/sideDriveIntegrity';
import {inspectSideDrive} from '@/lib/planetary/sideDriveAnalysis';
import {buildForestCarousel} from '@/lib/planetary/forestCarousel';
let r:ManifoldToplevel;beforeAll(async()=>{r=await manifoldModule();r.setup();await loadTextFonts();});
it('builds the physical under-base transfer and checks distributed poses',()=>{
 const shape=buildSideDrive({...defaultSideDrive(),crankArrangement:'under-base'},r,'transfer');expect(sideDriveIsComplete(shape)).toBe(true);expect(inspectSideDrive(shape,r,9).collisions.slice(0,8)).toEqual([]);
},90_000);
it('combines the full waving forest and under-base drive',()=>{
 const s=buildForestCarousel(r)[0].sideDrive!;const shape=buildSideDrive({...s,crankArrangement:'under-base'},r,'forest-transfer');expect(sideDriveIsComplete(shape)).toBe(true);expect(inspectSideDrive(shape,r,9).collisions.slice(0,8)).toEqual([]);
},90_000);

it.each(['together','opposed'] as const)('drives two articulated dancers %s',timing=>{
 const s=buildForestCarousel(r)[0].sideDrive!;const shape=buildSideDrive({...s,upperStory:{...s.upperStory!,secondWave:timing}},r,'twins');expect(sideDriveIsComplete(shape)).toBe(true);expect(inspectSideDrive(shape,r,13).collisions.slice(0,8)).toEqual([]);
},90_000);
it('roundtrips the combined drive, animates both timing choices and exports grounded independent parts',async()=>{
 const {exportLylProject,importLylProject}=await import('@/lib/lylProject'),{DEFAULT_WORKPLANE_WORKSPACE}=await import('@/lib/workplaneSettings'),{createShapeObject}=await import('@/components/workplane/viewportShapeObjects'),{setMotionPreview,clearMotionPreview,stepPlanetaryPreviews}=await import('@/lib/planetary/motionPreview');
 const s=buildForestCarousel(r)[0].sideDrive!,state={...s,crankArrangement:'under-base' as const,upperStory:{...s.upperStory!,cam:{eccentric:8,phase:120},secondWave:'opposed' as const}},shape=buildSideDrive(state,r,'full-show');
 expect(sideDriveIsComplete(shape)).toBe(true);expect(inspectSideDrive(shape,r,17).collisions.slice(0,8)).toEqual([]);
 const saved=(await importLylProject(await exportLylProject({projectId:'full-show',projectName:'Full show',createdAt:1,modifiedAt:2,shapes:[shape],history:[],historyIndex:0,assets:[],snapGrid:1,placementElevation:0,workspace:DEFAULT_WORKPLANE_WORKSPACE}))).shapes[0];
 expect(saved.sideDrive!.crankArrangement).toBe('under-base');expect(saved.sideDrive!.upperStory!.secondWave).toBe('opposed');expect(sideDriveIsComplete(saved)).toBe(true);
 const before=JSON.stringify(saved),o=createShapeObject(saved,false,undefined,false),binding=o.userData.sideDriveMotion,first=binding.stationary.find((n:any)=>n.role==='upper-wave-arm'),second=binding.stationary.find((n:any)=>n.role==='upper-second-wave-arm');
 try{setMotionPreview(saved.id,{angle:1});stepPlanetaryPreviews([{object:o}],0);expect(first.object.rotation.z).not.toBe(0);expect(second.object.rotation.z).toBeCloseTo(-first.object.rotation.z,8);expect(binding.inputs.find((n:any)=>n.userData.sideDriveRole==='transfer-idler-1').rotation.y).toBeCloseTo(1);expect(JSON.stringify(saved)).toBe(before);}finally{clearMotionPreview(saved.id);}
 const print=buildSideDrive({...state,layout:'print'},r,'full-show-print'),{restoreGroupedChildren}=await import('@/lib/editorBooleans'),{boundsForShapesOfVertices}=await import('@/lib/editorMeshCore'),{sideDrivePrintProject}=await import('@/lib/planetary/exports'),{unzipSync,strFromU8}=await import('fflate');expect(sideDriveIsComplete(print)).toBe(true);const parts=restoreGroupedChildren(print);for(const part of parts)expect(boundsForShapesOfVertices([part]).minY).toBeCloseTo(0,3);const xml=strFromU8(unzipSync(await sideDrivePrintProject(print))['3D/3dmodel.model']);expect(xml.match(/<item /g)).toHaveLength(parts.length);
},120_000);
