// @vitest-environment jsdom
import {beforeAll,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {loadTextFonts} from '@/lib/textFonts';
import {buildForestCarousel} from '@/lib/planetary/forestCarousel';
import {buildSideDrive} from '@/lib/planetary/sideDrive';
import {sideDriveIsComplete} from '@/lib/planetary/sideDriveIntegrity';
import {inspectSideDrive} from '@/lib/planetary/sideDriveAnalysis';
let r:ManifoldToplevel;beforeAll(async()=>{r=await manifoldModule();r.setup();await loadTextFonts();});
it.each(['inner','outer'] as const)('drives the concentric cage from the %s ring',ring=>{
 const base=buildForestCarousel(r)[0].sideDrive!,s={...base,concentric:true,outerDiameter:160,crankArrangement:'under-base' as const,upperStory:{...base.upperStory!,ring}};const shape=buildSideDrive(s,r,'concentric-story');expect(sideDriveIsComplete(shape)).toBe(true);expect(inspectSideDrive(shape,r,11).collisions.slice(0,5)).toEqual([]);
},120_000);

it.each(['rise-dwell-fall','double-bounce'] as const)('builds the actual %s face-cam groove and matched follower',profile=>{
 const base=buildForestCarousel(r)[0].sideDrive!,s={...base,upperStory:{...base.upperStory!,cam:{eccentric:4,phase:60,profile},secondWave:'opposed' as const}};const shape=buildSideDrive(s,r,'profile-story');expect(sideDriveIsComplete(shape)).toBe(true);expect(inspectSideDrive(shape,r,17).collisions.slice(0,5)).toEqual([]);
},120_000);

it('builds and preserves the complete showcase with assembly highlighting and manufacturing export',async()=>{
 const {withKineticShowcase}=await import('@/lib/planetary/kineticShowcase'),{exportLylProject,importLylProject}=await import('@/lib/lylProject'),{DEFAULT_WORKPLANE_WORKSPACE}=await import('@/lib/workplaneSettings'),{createShapeObject}=await import('@/components/workplane/viewportShapeObjects'),{setMotionPreview,clearMotionPreview,stepPlanetaryPreviews}=await import('@/lib/planetary/motionPreview'),{sideDriveAssemblySteps}=await import('@/lib/planetary/sideDriveAssembly');
 const s=withKineticShowcase(buildForestCarousel(r)[0].sideDrive!),shape=buildSideDrive(s,r,'epic-show');expect(sideDriveIsComplete(shape)).toBe(true);expect(inspectSideDrive(shape,r,21).collisions.slice(0,5)).toEqual([]);
 const saved=(await importLylProject(await exportLylProject({projectId:'epic',projectName:'Epic',createdAt:1,modifiedAt:2,shapes:[shape],history:[],historyIndex:0,assets:[],snapGrid:1,placementElevation:0,workspace:DEFAULT_WORKPLANE_WORKSPACE}))).shapes[0];expect(saved.sideDrive!.upperStory).toEqual(s.upperStory);expect(sideDriveIsComplete(saved)).toBe(true);expect(saved.sideDrive!.artwork!.some(a=>a.target==='upper-second')).toBe(true);
 const before=JSON.stringify(saved),o=createShapeObject(saved,false,undefined,false),b=o.userData.sideDriveMotion;try{setMotionPreview(saved.id,{angle:1,assemblyStep:1,explode:10});stepPlanetaryPreviews([{object:o}],0);expect(b.materials.some((m:any)=>m.material.opacity<m.opacity)).toBe(true);expect(b.explodeParts.some((p:any)=>p.object.position.y>p.y)).toBe(true);expect(sideDriveAssemblySteps(s)[1].hardware).toContain('M4');setMotionPreview(saved.id,{assemblyStep:-1,explode:0});stepPlanetaryPreviews([{object:o}],0);expect(b.materials.every((m:any)=>m.material.opacity===m.opacity)).toBe(true);expect(JSON.stringify(saved)).toBe(before);}finally{clearMotionPreview(saved.id);}
 const print=buildSideDrive({...s,layout:'print'},r,'epic-print'),{restoreGroupedChildren}=await import('@/lib/editorBooleans'),{boundsForShapesOfVertices}=await import('@/lib/editorMeshCore'),{sideDrivePrintProject}=await import('@/lib/planetary/exports'),{unzipSync,strFromU8}=await import('fflate');expect(sideDriveIsComplete(print)).toBe(true);const parts=restoreGroupedChildren(print);for(const p of parts)expect(boundsForShapesOfVertices([p]).minY).toBeCloseTo(0,3);const xml=strFromU8(unzipSync(await sideDrivePrintProject(print))['3D/3dmodel.model']);expect(xml.match(/<item /g)).toHaveLength(parts.length);
},180_000);
