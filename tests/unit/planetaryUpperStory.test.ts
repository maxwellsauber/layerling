// @vitest-environment jsdom
import {beforeAll,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {loadTextFonts} from '@/lib/textFonts';
import {buildForestCarousel} from '@/lib/planetary/forestCarousel';
import {withUpperStory} from '@/lib/planetary/sideDriveStory';
import {buildSideDrive} from '@/lib/planetary/sideDrive';
import {inspectSideDrive} from '@/lib/planetary/sideDriveAnalysis';
import {sideDriveIsComplete} from '@/lib/planetary/sideDriveIntegrity';
import {sideDrivePrintProject} from '@/lib/planetary/exports';
let r:ManifoldToplevel;beforeAll(async()=>{r=await manifoldModule();r.setup();await loadTextFonts();});
it.each(['none','cam','slider-crank'] as const)('builds the forest upper cage with real %s drive and sampled clearance',mode=>{
 const s=withUpperStory(buildForestCarousel(r,false)[0].sideDrive!),shape=buildSideDrive({...s,upperStory:{...s.upperStory!,motion:mode}},r,'upper-forest');
 const ids:string[]=[];const visit=(p:any)=>{ids.push(p.id);p.groupedShapes?.forEach(visit);};visit(shape);expect(new Set(ids).size).toBe(ids.length);expect(sideDriveIsComplete(shape)).toBe(true);expect(shape.height).toBeGreaterThan(140);
 const hits=inspectSideDrive(shape,r,13).collisions;expect(hits.slice(0,6)).toEqual([]);
},90_000);
it('exports independent upper guide, screws and sockets in a complete print kit',async()=>{
 const s=withUpperStory(buildForestCarousel(r,false)[0].sideDrive!),shape=buildSideDrive({...s,layout:'print'},r);
 expect(sideDriveIsComplete(shape)).toBe(true);
 const {unzipSync,strFromU8}=await import('fflate'),{restoreGroupedChildren}=await import('@/lib/editorBooleans'),{boundsForShapesOfVertices}=await import('@/lib/editorMeshCore');
 const parts=restoreGroupedChildren(shape);expect(parts.filter(p=>p.sideDriveRole==='upper-deck')).toHaveLength(1);expect(parts.filter(p=>p.sideDriveRole==='upper-deck-bolt')).toHaveLength(6);
 for(const part of parts)expect(boundsForShapesOfVertices([part]).minY).toBeCloseTo(0,3);
 const xml=strFromU8(unzipSync(await sideDrivePrintProject(shape))['3D/3dmodel.model']);expect(xml.match(/<item /g)).toHaveLength(parts.length);
},60_000);
it('preserves upper options in native projects and drives the upper follower from the same ring',async()=>{
 const {exportLylProject,importLylProject}=await import('@/lib/lylProject'),{DEFAULT_WORKPLANE_WORKSPACE}=await import('@/lib/workplaneSettings');
 const {createShapeObject}=await import('@/components/workplane/viewportShapeObjects'),{setMotionPreview,clearMotionPreview,stepPlanetaryPreviews}=await import('@/lib/planetary/motionPreview');
 const shape=buildSideDrive(withUpperStory(buildForestCarousel(r,false)[0].sideDrive!),r,'show-preview');
 const saved=(await importLylProject(await exportLylProject({projectId:'show',projectName:'Show',createdAt:1,modifiedAt:2,shapes:[shape],history:[],historyIndex:0,assets:[],snapGrid:1,placementElevation:0,workspace:DEFAULT_WORKPLANE_WORKSPACE}))).shapes[0];
 const {retainSideDriveIds}=await import('@/lib/planetary/sideDriveArtwork');
 const legacy={...saved,groupedShapes:saved.groupedShapes!.map((p,i)=>i===0?{...p,id:saved.id}:p)},repaired=retainSideDriveIds(saved,legacy),allIds:string[]=[];
 const collect=(p:any)=>{allIds.push(p.id);p.groupedShapes?.forEach(collect);};collect(repaired);expect(repaired.id).toBe(saved.id);expect(new Set(allIds).size).toBe(allIds.length);
 expect(saved.sideDrive!.upperStory).toEqual({rise:80,motion:'cam'});expect(saved.sideDrive!.artwork!.filter(a=>a.target.startsWith('upper-'))).toHaveLength(2);expect(sideDriveIsComplete(saved)).toBe(true);
 const before=JSON.stringify(saved),object=createShapeObject(saved,false,undefined,false),b=object.userData.sideDriveMotion,slider=b.stationary.find((n:any)=>n.role==='upper-slider'),tree=b.stationary.find((n:any)=>n.role==='sun-cap');
 const {Box3}=await import('three'),{boundsForShapesOfVertices}=await import('@/lib/editorMeshCore');
 const rendered=new Box3().setFromObject(object,true),production=boundsForShapesOfVertices([saved]);expect(rendered.max.y-rendered.min.y).toBeCloseTo(production.maxY-production.minY,3);
 const x=slider.object.position.x,treePosition=tree.object.position.clone();
 try{setMotionPreview(saved.id,{angle:1});stepPlanetaryPreviews([{object}],0);expect(slider.object.position.x).not.toBe(x);expect(b.mechanism.userData.planetaryMotion.ring.rotation.y).not.toBe(0);expect(tree.object.position.equals(treePosition)).toBe(true);expect(JSON.stringify(saved)).toBe(before);}finally{clearMotionPreview(saved.id);}
},60_000);
