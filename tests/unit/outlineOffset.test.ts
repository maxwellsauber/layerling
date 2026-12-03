// @vitest-environment jsdom
import {beforeAll,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {rememberManifoldRuntime} from '@/lib/manifoldHandle';
import {sketchOffsetGeometry,offsetGeometryProfile,updateSketchOffsets} from '@/lib/sketchOffsets';
import {orderedSketchPaths} from '@/lib/sketchSmoothHandles';
import {buildShadowbox} from '@/lib/shadowbox/geometry';
import {defaultShadowbox,shadowboxOutlineAllowance} from '@/lib/shadowbox/model';
import type {SketchProfile,SketchOffset} from '@/types/layerling';
let runtime:ManifoldToplevel;
beforeAll(async()=>{runtime=await manifoldModule();runtime.setup();rememberManifoldRuntime(runtime);});
const xy=[[0,0],[20,0],[20,9],[30,9],[30,0],[50,0],[50,20],[30,20],[30,11],[20,11],[20,20],[0,20]];
function profile():SketchProfile{return {points:xy.map(([x,z],i)=>({id:`p${i}`,x,z})),segments:xy.map((_,i)=>({id:`s${i}`,startId:`p${i}`,endId:`p${(i+1)%xy.length}`,kind:'line'}))};}
const ids=xy.map((_,i)=>`s${i}`);
it('Auto resolves concave round joins while legacy curve offsets keep their behavior',()=>{
 const p=profile(),copy=structuredClone(p);
 expect(()=>sketchOffsetGeometry(p,ids,2,'round')).toThrow(/concave/);
 const g=sketchOffsetGeometry(p,ids,2,'round',4,'auto');
 expect(g.outline).toBe(true);expect(g.loops).toHaveLength(1);expect(p).toEqual(copy);
});
it('retains every disconnected inset contour with correctly closed sketch segments',()=>{
 const p=profile(),g=sketchOffsetGeometry(p,ids,-2,'round',4,'outline');expect(g.loops).toHaveLength(2);
 const f:SketchOffset={id:'inset',sourceSegmentIds:ids,pointIds:[],segmentIds:[],distance:-2,join:'round',miterLimit:4,mode:'outline'};
 const derived=offsetGeometryProfile(f,g),paths=orderedSketchPaths(derived);expect(paths).toHaveLength(2);expect(paths.every(p=>p.closed)).toBe(true);
 const update=updateSketchOffsets({...p,offsets:[f]});expect(update.ok).toBe(true);
 if(!update.ok)return;
 const moved={...update.profile,points:update.profile.points.map(p=>p.id==='p0'?{...p,x:-2}:p)},next=updateSketchOffsets(moved,new Set(['p0']));expect(next.ok).toBe(true);
 if(next.ok){expect(next.profile.offsets![0].mode).toBe('outline');expect(next.profile.points.filter(p=>p.id.startsWith('inset-'))).not.toEqual(update.profile.points.filter(p=>p.id.startsWith('inset-')));}
});
it('rejects open outline offsets and insets that remove the whole profile',()=>{
 expect(()=>sketchOffsetGeometry(profile(),['s0'],2,'round',4,'outline')).toThrow(/closed/);
 expect(()=>sketchOffsetGeometry(profile(),ids,-100,'round',4,'outline')).toThrow(/entire outline/);
});
it('builds an enclosure around fine silhouette details using an explicit outside margin',()=>{
 const s={...defaultShadowbox(),width:120,height:80,profile:{name:'Narrow-neck silhouette',points:xy.map(([x,z])=>({x:(x-25)/50,z:(z-10)/20}))}};
 expect(()=>buildShadowbox(s,'narrow',runtime)).toThrow();
 const margin=shadowboxOutlineAllowance(s),r=buildShadowbox({...s,outlineMargin:margin},'surround',runtime);
 expect(r.parts).toHaveLength(3);expect(r.parts[0].width).toBeCloseTo(120+margin*2,2);expect(r.counts.front).toBeGreaterThan(0);
});

it('keeps analytic curves in Auto when they are usable',()=>{
 const p:SketchProfile={points:[{id:'a',x:0,z:0},{id:'b',x:20,z:0},{id:'c',x:20,z:20},{id:'d',x:0,z:20}],segments:['a','b','c','d'].map((id,i,all)=>({id:'edge'+i,startId:id,endId:all[(i+1)%4],kind:'line'}))};
 const result=sketchOffsetGeometry(p,p.segments.map(s=>s.id),2,'round',4,'auto');
 expect(result.outline).toBeUndefined();expect(result.kinds).toContain('bezier');
});
it('round-trips linked outline offsets and their generated contours in a project',async()=>{
 const {exportLylProject,importLylProject}=await import('@/lib/lylProject');
 const {editorHistoryEntry}=await import('@/lib/editorHistory');
 const {DEFAULT_SNAP_GRID,DEFAULT_WORKPLANE_WORKSPACE}=await import('@/lib/workplaneSettings');
 const f:SketchOffset={id:'saved-inset',sourceSegmentIds:ids,pointIds:[],segmentIds:[],distance:-2,join:'round',miterLimit:4,mode:'outline'};
 const updated=updateSketchOffsets({...profile(),offsets:[f]});expect(updated.ok).toBe(true);if(!updated.ok)return;
 const shape={id:'saved-outline',kind:'box' as const,name:'Outline',color:'#76543a',x:0,z:0,elevation:0,size:50,width:50,height:2,depth:20,rotation:0,sketchProfile:updated.profile};
 const shapes=[shape],history=[editorHistoryEntry(shapes,[])];
 const bytes=await exportLylProject({projectId:'outline-project',projectName:'Offset roundtrip',createdAt:1700000000000,modifiedAt:1700000000000,shapes,history,historyIndex:0,assets:[],workspace:DEFAULT_WORKPLANE_WORKSPACE,snapGrid:DEFAULT_SNAP_GRID,placementElevation:0});
 const restored=await importLylProject(bytes);expect(restored.shapes[0].sketchProfile!.offsets![0].mode).toBe('outline');
 const rebuilt=updateSketchOffsets(restored.shapes[0].sketchProfile!);expect(rebuilt.ok).toBe(true);
 if(rebuilt.ok)expect(orderedSketchPaths({points:rebuilt.profile.points.filter(p=>p.id.startsWith('saved-inset-')),segments:rebuilt.profile.segments.filter(s=>s.id.startsWith('saved-inset-'))})).toHaveLength(2);
});
