// @vitest-environment jsdom
import {beforeAll,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {loadTextFonts} from '@/lib/textFonts';
import {buildForestCarousel} from '@/lib/planetary/forestCarousel';
import {withKineticShowcase} from '@/lib/planetary/kineticShowcase';
import {buildSideDrive} from '@/lib/planetary/sideDrive';
import {sideDriveIsComplete} from '@/lib/planetary/sideDriveIntegrity';
import {inspectSideDrive} from '@/lib/planetary/sideDriveAnalysis';
import {restoreGroupedChildren} from '@/lib/editorBooleans';
import {boundsForShapesOfVertices} from '@/lib/editorMeshCore';
let r:ManifoldToplevel;beforeAll(async()=>{r=await manifoldModule();r.setup();await loadTextFonts();});
it.each(['inner','outer'] as const)('assembles replaceable D columns on the %s concentric ring and exports them independently',async ring=>{
 const state=withKineticShowcase(buildForestCarousel(r)[0].sideDrive!),s={...state,upperStory:{...state.upperStory!,ring}},shape=buildSideDrive(s,r,'D-cage');expect(sideDriveIsComplete(shape)).toBe(true);expect(inspectSideDrive(shape,r,13).collisions.slice(0,6)).toEqual([]);
 const print=buildSideDrive({...s,layout:'print'},r,'D-cage-print');expect(sideDriveIsComplete(print)).toBe(true);const mechanism=restoreGroupedChildren(print).find(p=>p.sideDriveRole==='mechanism')!;const gearFloors=restoreGroupedChildren(mechanism).map(p=>boundsForShapesOfVertices([p]).minY);expect(Math.max(...gearFloors)-Math.min(...gearFloors)).toBeLessThan(.2);const parts=restoreGroupedChildren(print),columns=parts.filter(p=>p.sideDriveRole==='upper-column');expect(columns).toHaveLength(6);expect(parts.filter(p=>p.sideDriveRole==='upper-column-bolt')).toHaveLength(12);for(const c of columns){expect(c.rotationX).toBe(180);expect(boundsForShapesOfVertices([c]).minY).toBeCloseTo(0,3);}
 const {sideDrivePrintProject}=await import('@/lib/planetary/exports'),{unzipSync,strFromU8}=await import('fflate');const xml=strFromU8(unzipSync(await sideDrivePrintProject(print))['3D/3dmodel.model']);expect(xml.match(/<item /g)).toHaveLength(parts.length);
},180_000);
