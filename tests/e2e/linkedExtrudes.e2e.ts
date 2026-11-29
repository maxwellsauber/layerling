import { beforeAll, expect, it } from 'vitest';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { OcctKernel } from 'occt-wasm';
import { cadSketchRegions } from '@/lib/sketchCadProfile';
import { shapeFromCadMesh } from '@/lib/editorSketchCad';
import { refreshSketchReferences, unlinkExtrudeSketch } from '@/lib/sketchReferences';
import { rebuildVariableSketchBody } from '@/lib/rebuildVariableSketchBody';
import { editorHistoryEntry, hydrateEditorHistoryState } from '@/lib/editorHistory';
import { importLylProject, exportLylProject } from '@/lib/lylProject';
import { DEFAULT_SNAP_GRID, DEFAULT_WORKPLANE_WORKSPACE } from '@/lib/workplaneSettings';
import type { SketchProfile, WorkplaneShape } from '@/types/layerling';
let cad:OcctKernel;
beforeAll(async()=>{cad=await OcctKernel.init({wasm:join(dirname(fileURLToPath(import.meta.resolve('occt-wasm'))),'occt-wasm.wasm')});});
function rectangle(width:number):SketchProfile{return {
  points:[{id:'a',x:-width/2,z:-5},{id:'b',x:width/2,z:-5},{id:'c',x:width/2,z:5},{id:'d',x:-width/2,z:5}],
  segments:[{id:'ab',startId:'a',endId:'b'},{id:'bc',startId:'b',endId:'c'},{id:'cd',startId:'c',endId:'d'},{id:'da',startId:'d',endId:'a'}],
  constraints:[{id:'h',kind:'horizontal',a:'a',b:'b'},{id:'v',kind:'vertical',a:'b',b:'c'}],
};}
function build(source:WorkplaneShape,profile:SketchProfile){
  const region=cadSketchRegions(profile)[0];
  const edges=region.outer.steps.map(({from,to})=>cad.makeLineEdge({x:from.x+source.x,y:source.elevation??0,z:from.z+source.z},{x:to.x+source.x,y:source.elevation??0,z:to.z+source.z}));
  const wire=cad.makeWire(edges),face=cad.makeFace(wire),solid=cad.extrude(face,0,source.height,0);
  expect(cad.isValid(solid)).toBe(true);
  const mesh=cad.tessellate(solid,{linearDeflection:.05,angularDeflection:.16});
  const result=shapeFromCadMesh({...source,sketchProfile:profile},mesh.positions,mesh.normals,mesh.indices,cad.toBREP(solid))!;
  for(const handle of [solid,face,wire,...edges])cad.release(handle);
  return result;
}
function volume(shape:WorkplaneShape){const solid=cad.fromBREP(shape.cadBrep!);try{expect(cad.isValid(solid)).toBe(true);return cad.getVolume(solid);}finally{cad.release(solid);}}
const rebuild=(shape:WorkplaneShape,profile:SketchProfile)=>rebuildVariableSketchBody(shape,profile,async(body,p)=>build(body,p),async()=>{throw Error('No modifiers in this fixture');});
it('updates two real Extrudes, detaches one editable sketch, and persists references and undo/redo',async()=>{
  const base:WorkplaneShape={id:'A',name:'Sketch A',kind:'mesh',x:0,z:0,elevation:0,size:20,width:20,depth:10,height:2,rotation:0,color:'#f00',sketchOperation:'extrude',sketchProfile:rectangle(20)};
  let scene=[build(base,base.sketchProfile!),build({...base,id:'B',height:8,x:50,sketchSourceId:'A'},base.sketchProfile!),build({...base,id:'C',height:18,x:100,elevation:15,sketchSourceId:'A'},base.sketchProfile!)];
  const history=[editorHistoryEntry(scene,[])];
  scene=await refreshSketchReferences([build(scene[0],rectangle(30)),...scene.slice(1)],scene,rebuild);
  expect(volume(scene[1])).toBeCloseTo(30*10*8,4);expect(volume(scene[2])).toBeCloseTo(30*10*18,4);
  expect(scene[2].elevation).toBeCloseTo(15);expect(scene[2].x).toBeCloseTo(100);
  history.push(editorHistoryEntry(scene,[]));
  let index=0;scene=scene.map(shape=>shape.id==='C'?unlinkExtrudeSketch(shape,scene[0],()=>`detached-${++index}`):shape);
  const detached=scene[2];history.push(editorHistoryEntry(scene,[]));
  scene=await refreshSketchReferences([build(scene[0],rectangle(40)),...scene.slice(1)],scene,rebuild);
  expect(volume(scene[1])).toBeCloseTo(40*10*8,4);expect(scene[2]).toBe(detached);expect(volume(scene[2])).toBeCloseTo(30*10*18,4);
  scene[2]=build(scene[2],rectangle(12));expect(volume(scene[2])).toBeCloseTo(12*10*18,4);
  history.push(editorHistoryEntry(scene,[]));
  const saved=await exportLylProject({projectName:'Linked Extrudes',projectId:'test',createdAt:1,modifiedAt:2,shapes:scene,history,historyIndex:3,assets:[],workspace:DEFAULT_WORKPLANE_WORKSPACE,snapGrid:DEFAULT_SNAP_GRID,placementElevation:0});
  const loaded=await importLylProject(saved);
  expect(loaded.shapes[1].sketchSourceId).toBe('A');expect(loaded.shapes[2].sketchSourceId).toBeUndefined();expect(loaded.shapes[2].sketchProfile?.constraints).toHaveLength(2);
  expect(volume(loaded.shapes[1])).toBeCloseTo(3200,4);
  const undo=hydrateEditorHistoryState(loaded.history[1].shapes,loaded.history,1),redo=hydrateEditorHistoryState(loaded.shapes,loaded.history,3);
  expect(undo.entries[undo.index].shapes[2].sketchSourceId).toBe('A');expect(redo.entries[redo.index].shapes[2].sketchSourceId).toBeUndefined();
  const missing=await refreshSketchReferences(loaded.shapes.slice(1),loaded.shapes,rebuild);expect(missing[0].sketchSourceId).toBe('A');expect(volume(missing[0])).toBeCloseTo(3200,4);
  const missingFile=await exportLylProject({...loaded,shapes:missing,history:[editorHistoryEntry(missing,[])],historyIndex:0});
  expect((await importLylProject(missingFile)).shapes[0].sketchSourceId).toBe('A');
  const triangle:SketchProfile={points:[{id:'one',x:-20,z:-5},{id:'two',x:20,z:-5},{id:'three',x:0,z:5}],segments:[{id:'bottom',startId:'one',endId:'two'},{id:'right',startId:'two',endId:'three'},{id:'left',startId:'three',endId:'one'}]};
  const topologyChanged=await refreshSketchReferences([build(loaded.shapes[0],triangle),...loaded.shapes.slice(1)],loaded.shapes,rebuild);
  expect(topologyChanged[1].sketchProfile?.points).toHaveLength(3);expect(volume(topologyChanged[1])).toBeCloseTo(1600,4);
});
