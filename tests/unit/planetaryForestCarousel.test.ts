// @vitest-environment jsdom
import {beforeAll,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {loadTextFonts} from '@/lib/textFonts';
import {withForestScenery} from '@/lib/planetary/forestScenery';
import {buildForestCarousel,forestCarouselProject} from '@/lib/planetary/forestCarousel';
import {individualDancers} from '@/lib/planetary/danceFormation';
import {sideDriveIsComplete} from '@/lib/planetary/sideDriveIntegrity';
import {inspectSideDrive} from '@/lib/planetary/sideDriveAnalysis';
import {buildSideDrive} from '@/lib/planetary/sideDrive';
import {sideDriveKey,validateSideDrive,defaultSideDrive,sideDriveMeasures,sideDriveMechanism} from '@/lib/planetary/sideDriveModel';
import {solvePlanetary} from '@/lib/planetary/model';
import {importLylProject} from '@/lib/lylProject';
import {sideDrivePrintProject} from '@/lib/planetary/exports';
import {restoreGroupedChildren} from '@/lib/editorBooleans';
import {boundsForShapes} from '@/lib/editorMeshCore';
import {unzipSync,strFromU8} from 'fflate';
let r:ManifoldToplevel;beforeAll(async()=>{r=await manifoldModule();r.setup();await loadTextFonts();});
it('builds a real stationary tree with six individually editable spinning dancers',()=>{
 const [shape,figure,tree]=buildForestCarousel(r,false);expect(sideDriveIsComplete(shape)).toBe(true);
 expect(shape.sideDrive!.artwork!.map(a=>a.target)).toEqual(['planet-1','planet-2','planet-3','planet-4','planet-5','planet-6','centerpiece','backdrop','backdrop','backdrop','backdrop']);
 const m=sideDriveMeasures(shape.sideDrive!),q=solvePlanetary(sideDriveMechanism(shape.sideDrive!));
 expect(m.axis-shape.sideDrive!.reach-18).toBeGreaterThan(q.orbit+12);
 expect(figure.rotationX).toBe(90);expect(tree.height).toBeGreaterThan(30);
 const fixed=restoreGroupedChildren(shape).find(p=>p.sideDriveRole==='sun-cap')!;expect(fixed.groupedShapes).toHaveLength(3);
 expect(shape.sideDrive!.generatedFor).toBe(sideDriveKey(shape.sideDrive!));
},30_000);
it('keeps the tree and dancers clear over distributed full-repeat poses',()=>{
 const shape=buildForestCarousel(r,false)[0],result=inspectSideDrive(shape,r,19);expect(result.collisions).toEqual([]);
},60_000);
it('preserves the new target and linked sources in projects and grounded independent print accessories',async()=>{
 const restored=await importLylProject(await forestCarouselProject(r,false)),shape=restored.shapes[0],state=shape.sideDrive!;
 expect(restored.shapes).toHaveLength(3);expect(state.artwork!.find(a=>a.target==='centerpiece')).toBeDefined();expect(state.display?.height).toBe(100);expect(state.generatedFor).toBe(sideDriveKey(state));
 const before=JSON.stringify(shape),print=buildSideDrive({...state,layout:'print'},r,'forest-print');expect(sideDriveIsComplete(print)).toBe(true);
 const parts=restoreGroupedChildren(print);expect(parts.filter(p=>p.sideDriveRole==='artwork')).toHaveLength(7);
 for(const p of parts)expect(boundsForShapes([p]).minY).toBeCloseTo(0,4);
 const xml=strFromU8(unzipSync(await sideDrivePrintProject(print))['3D/3dmodel.model']);expect(xml.match(/<item /g)).toHaveLength(parts.length);
 expect(JSON.stringify(shape)).toBe(before);
},60_000);
it('expands formations without mutating linked artwork and rejects invalid stationary mounts',()=>{
 const state=buildForestCarousel(r,false)[0].sideDrive!,one={...state.artwork![0],id:'repeat',target:'all-planets' as const,rotation:10},input={...state,artwork:[one,state.artwork!.find(a=>a.target==='centerpiece')!]},before=JSON.stringify(input);
 const next=individualDancers(input,'repeat','alternating',true);expect(next.map(a=>a.target)).toEqual(['planet-1','planet-3','planet-5','centerpiece']);expect(JSON.stringify(input)).toBe(before);
 expect(next.slice(0,3).map(a=>a.rotation)).toEqual([10,190,10]);
 expect(individualDancers(input,'repeat','circle').slice(0,3).map(a=>a.rotation)).toEqual([10,70,130]);
 expect(()=>validateSideDrive({...state,artwork:[{...state.artwork!.find(a=>a.target==='centerpiece')!,x:2}]})).toThrow('centered');
},30_000);

it('animates both dancer motions while the tree stays fixed and saved geometry stays untouched',async()=>{
 const {createShapeObject}=await import('@/components/workplane/viewportShapeObjects'),{setMotionPreview,clearMotionPreview,stepPlanetaryPreviews}=await import('@/lib/planetary/motionPreview');
 const shape=buildForestCarousel(r,false)[0],before=JSON.stringify(shape),object=createShapeObject(shape,false,undefined,false),binding=object.userData.sideDriveMotion;
 const center=binding.stationary.find((p:any)=>p.role==='sun-cap').object,rotation=center.quaternion.clone(),position=center.position.clone(),planet=binding.mechanism.userData.planetaryMotion.planets[0];
 try{setMotionPreview(shape.id,{angle:1});stepPlanetaryPreviews([{object}],0);expect(planet.orbit.rotation.y).not.toBe(0);expect(planet.spin.rotation.y).not.toBe(0);expect(center.quaternion.equals(rotation)).toBe(true);expect(center.position.equals(position)).toBe(true);expect(JSON.stringify(shape)).toBe(before);}finally{clearMotionPreview(shape.id);}
},30_000);

it('adds scenery idempotently while retaining existing artwork and settings',()=>{
 const state=defaultSideDrive(),before=JSON.stringify(state),next=withForestScenery(state),twice=withForestScenery(next);
 expect(next.artwork).toHaveLength(4);expect(twice.artwork).toEqual(next.artwork);expect(JSON.stringify(state)).toBe(before);expect(next.diameter).toBe(state.diameter);
});
