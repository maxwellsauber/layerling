// @vitest-environment jsdom
import {beforeAll,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {loadTextFonts} from '@/lib/textFonts';
import {buildForestCarousel} from '@/lib/planetary/forestCarousel';
import {withUpperStory} from '@/lib/planetary/sideDriveStory';
import {buildSideDrive} from '@/lib/planetary/sideDrive';
import {sideDriveIsComplete} from '@/lib/planetary/sideDriveIntegrity';
import {inspectSideDrive} from '@/lib/planetary/sideDriveAnalysis';
import {carrierMotionPose} from '@/lib/planetary/carrierDisplayModel';
import {validateCam} from '@/lib/planetary/camCartridge';
let r:ManifoldToplevel;beforeAll(async()=>{r=await manifoldModule();r.setup();await loadTextFonts();});
it.each([{eccentric:2,phase:0},{eccentric:8,phase:120}])('builds a removable native cam and clears distributed poses: %j',cam=>{
 const base=withUpperStory(buildForestCarousel(r,false)[0].sideDrive!),s={...base,upperStory:{...base.upperStory!,cam}},shape=buildSideDrive(s,r,'cam-kit');
 expect(sideDriveIsComplete(shape)).toBe(true);const hits=inspectSideDrive(shape,r,13).collisions;expect(hits.slice(0,4)).toEqual([]);
},90_000);
it('uses physical eccentricity and indexed phase in the same pose equations',()=>{
 expect(carrierMotionPose(0,'cam',{eccentric:4,phase:180}).slider).toBeCloseTo(-4);expect(carrierMotionPose(0,'cam',{eccentric:8,phase:0}).stroke).toBe(16);
 expect(()=>validateCam({eccentric:4,phase:30})).toThrow('60°');
});

it.each([{eccentric:6,phase:0},{eccentric:8,phase:120}])('drives a physically separate waving arm through its slot: %j',cam=>{
 const base=withUpperStory(buildForestCarousel(r,false)[0].sideDrive!),s={...base,upperStory:{...base.upperStory!,cam,wave:true}},shape=buildSideDrive(s,r,'waving-forest');
 expect(sideDriveIsComplete(shape)).toBe(true);expect(shape.groupedShapes!.filter(p=>p.sideDriveRole==='upper-wave-arm')).toHaveLength(1);
 expect(inspectSideDrive(shape,r,17).collisions.slice(0,5)).toEqual([]);
},90_000);

it('persists cam/hand options, matches transient poses, and exports only one cartridge when requested',async()=>{
 const {exportLylProject,importLylProject}=await import('@/lib/lylProject'),{DEFAULT_WORKPLANE_WORKSPACE}=await import('@/lib/workplaneSettings'),{sideDriveCamProject,sideDrivePrintProject}=await import('@/lib/planetary/exports'),{unzipSync,strFromU8}=await import('fflate'),{restoreGroupedChildren}=await import('@/lib/editorBooleans'),{boundsForShapesOfVertices}=await import('@/lib/editorMeshCore');
 const base=withUpperStory(buildForestCarousel(r,false)[0].sideDrive!),state={...base,upperStory:{...base.upperStory!,cam:{eccentric:4,phase:180},wave:true}},shape=buildSideDrive(state,r,'wave-persistent');
 const restored=(await importLylProject(await exportLylProject({projectId:'wave',projectName:'Wave',createdAt:1,modifiedAt:2,shapes:[shape],history:[],historyIndex:0,assets:[],snapGrid:1,placementElevation:0,workspace:DEFAULT_WORKPLANE_WORKSPACE}))).shapes[0];
 expect(restored.sideDrive!.upperStory!.cam).toEqual({eccentric:4,phase:180});expect(restored.sideDrive!.upperStory!.wave).toBe(true);expect(sideDriveIsComplete(restored)).toBe(true);
 const {createShapeObject}=await import('@/components/workplane/viewportShapeObjects'),{setMotionPreview,clearMotionPreview,stepPlanetaryPreviews}=await import('@/lib/planetary/motionPreview'),{wavingArmAngle}=await import('@/lib/planetary/wavingArm'),{sideDriveMotion}=await import('@/lib/planetary/sideDriveModel');
 const before=JSON.stringify(restored),object=createShapeObject(restored,false,undefined,false),binding=object.userData.sideDriveMotion,hand=binding.stationary.find((n:any)=>n.role==='upper-wave-arm').object;
 try{setMotionPreview(restored.id,{angle:1});stepPlanetaryPreviews([{object}],0);const angle=sideDriveMotion(state,1).ring,pose=carrierMotionPose(angle,'cam',state.upperStory.cam),neutral=carrierMotionPose(0,'cam',state.upperStory.cam);expect(hand.rotation.z).toBeCloseTo(wavingArmAngle(pose.slider)-wavingArmAngle(neutral.slider));expect(JSON.stringify(restored)).toBe(before);}finally{clearMotionPreview(restored.id);}
 const print=buildSideDrive({...state,layout:'print'},r,'wave-print');expect(sideDriveIsComplete(print)).toBe(true);const parts=restoreGroupedChildren(print);for(const p of parts)expect(boundsForShapesOfVertices([p]).minY).toBeCloseTo(0,3);
 expect(parts.find(p=>p.sideDriveRole==='upper-wave-arm')!.rotationX).toBe(90);
 const xml=strFromU8(unzipSync(await sideDriveCamProject(print))['3D/3dmodel.model']);expect(xml.match(/<item /g)).toHaveLength(1);expect(xml).toContain('8 mm stroke cam');
 const complete=strFromU8(unzipSync(await sideDrivePrintProject(print))['3D/3dmodel.model']);expect(complete.match(/<item /g)).toHaveLength(parts.length);
},90_000);

it('keeps clicker track identity when the waving cage replaces the driven ring',()=>{
 const s=withUpperStory(buildForestCarousel(r,false)[0].sideDrive!);
 const shape=buildSideDrive({...s,clicker:{mode:'click',engagement:.25,wire:1.2},upperStory:{...s.upperStory!,cam:{eccentric:6,phase:0},wave:true}},r,'wave-clicker');
 expect(sideDriveIsComplete(shape)).toBe(true);
},90_000);
