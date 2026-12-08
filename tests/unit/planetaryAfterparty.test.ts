// @vitest-environment jsdom
import {it,expect} from 'vitest';
import manifoldModule from 'manifold-3d';
import {loadTextFonts} from '@/lib/textFonts';
import {buildForestCarousel} from '@/lib/planetary/forestCarousel';
import {buildSideDrive} from '@/lib/planetary/sideDrive';
import {sideDriveIsComplete} from '@/lib/planetary/sideDriveIntegrity';
import {inspectSideDrive} from '@/lib/planetary/sideDriveAnalysis';
import {sideDriveSpareProject,SIDE_DRIVE_SPARES} from '@/lib/planetary/exports';
import {restoreGroupedChildren} from '@/lib/editorBooleans';
import {boundsForShapesOfVertices} from '@/lib/editorMeshCore';
import {exportLylProject,importLylProject} from '@/lib/lylProject';
import {DEFAULT_WORKPLANE_WORKSPACE} from '@/lib/workplaneSettings';
import {unzipSync,strFromU8} from 'fflate';
it('builds the complete heartbeat show, preserves it and exports real grounded replacements',async()=>{
 const r=await manifoldModule();r.setup();await loadTextFonts();const shapes=buildForestCarousel(r,true,true),shape=shapes[0],s=shape.sideDrive!;
 expect(s.upperStory!.cam!.profile).toBe('heartbeat');expect(s.upperStory!.secondWave).toBe('opposed');expect(s.crankArrangement).toBe('under-base');expect(s.artwork!.some(a=>a.target==='centerpiece')).toBe(true);expect(s.artwork!.some(a=>a.target==='backdrop')).toBe(true);expect(sideDriveIsComplete(shape)).toBe(true);expect(inspectSideDrive(shape,r,9).collisions.slice(0,5)).toEqual([]);
 const saved=(await importLylProject(await exportLylProject({projectId:'afterparty',projectName:shape.name,createdAt:1,modifiedAt:2,shapes,history:[],historyIndex:0,assets:[],snapGrid:1,placementElevation:0,workspace:DEFAULT_WORKPLANE_WORKSPACE}))).shapes[0];expect(sideDriveIsComplete(saved)).toBe(true);expect(saved.sideDrive!.upperStory).toEqual(s.upperStory);
 const print=buildSideDrive({...s,layout:'print'},r,'afterparty-print'),parts=restoreGroupedChildren(print);expect(sideDriveIsComplete(print)).toBe(true);expect(parts.filter(p=>p.sideDriveRole==='artwork-post')).toHaveLength(12);
 for(const p of parts){expect(boundsForShapesOfVertices([p]).minY).toBeCloseTo(0,3);if(p.sideDriveRole==='artwork-post'||p.sideDriveRole==='upper-flange')expect(p.rotationX).toBe(180);}
 for(const set of ['columns','wave','grip','artwork'] as const){const xml=strFromU8(unzipSync(await sideDriveSpareProject(print,set))['3D/3dmodel.model']);expect(xml.match(/<item /g)).toHaveLength(parts.filter(p=>(SIDE_DRIVE_SPARES[set] as readonly string[]).includes(p.sideDriveRole!)).length);}
},180_000);
