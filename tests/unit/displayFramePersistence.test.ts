import {describe,it,expect} from 'vitest';
import {strFromU8,unzipSync,zipSync,strToU8} from 'fflate';
import {defaultDisplayFrame,displayFrameKey,compactDisplayFrameState} from '@/lib/displayFrame/model';
import {exportLylProject,importLylProject} from '@/lib/lylProject';
import {editorHistoryEntry} from '@/lib/editorHistory';
import {DEFAULT_WORKPLANE_WORKSPACE} from '@/lib/workplaneSettings';
import type {WorkplaneShape} from '@/types/layerling';
function source():WorkplaneShape{
 const positions:number[]=[],n=2048,r=8,h=4;
 const tri=(...points:number[][])=>positions.push(...points.flat());
 for(let i=0;i<n;i++){
  const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n,p=[r*Math.cos(a),0,r*Math.sin(a)],q=[r*Math.cos(b),0,r*Math.sin(b)],u=[p[0],h,p[2]],v=[q[0],h,q[2]];
  tri(p,u,v);tri(p,v,q);tri([0,0,0],p,q);tri([0,h,0],v,u);
 }
 return {id:'revolve',name:'Sketch revolve',kind:'mesh',x:0,z:0,elevation:0,width:16,depth:16,height:h,size:16,rotation:0,color:'#0ff',sketchOperation:'revolve',sketchRevolve:{startAngle:0,sweepAngle:360,sides:64,quality:8},sketchProfile:{points:[{id:'a',x:0,z:0},{id:'b',x:r,z:0},{id:'c',x:r,z:h},{id:'d',x:0,z:h}],segments:[{id:'ab',kind:'line',startId:'a',endId:'b'},{id:'bc',kind:'line',startId:'b',endId:'c'},{id:'cd',kind:'line',startId:'c',endId:'d'},{id:'da',kind:'line',startId:'d',endId:'a'}]},importedMesh:{positions,baseWidth:16,baseDepth:16,baseHeight:h,triangleCount:positions.length/9,sourceFormat:'json'}};
}
function frame(art:WorkplaneShape){const state=defaultDisplayFrame();state.content=[art];state.contentHeight=art.height;return {id:'frame',name:'Display Frame',kind:'box',width:172,depth:232,height:30,size:232,x:0,z:0,elevation:0,rotation:0,color:'#aaa',displayFrame:state,groupedShapes:[art]} as WorkplaneShape;}
function legacyKey(s:NonNullable<WorkplaneShape['displayFrame']>){const {generatedFor,exploded,showLooseScrews,...settings}=s;void generatedFor;void exploded;void showLooseScrews;return JSON.stringify(['display-frame-solid-hinge-neck-5',settings]);}
function input(shapes:WorkplaneShape[]){return {projectId:'frame-storage',projectName:'Framed revolve',createdAt:1,modifiedAt:2,shapes,history:[],historyIndex:0,assets:[],snapGrid:1,placementElevation:0,workspace:DEFAULT_WORKPLANE_WORKSPACE} as Parameters<typeof exportLylProject>[0];}
describe('framed revolve persistence',()=>{
 it('uses compact generation markers and migrates legacy markers without hiding stale settings',()=>{
  const s=frame(source()).displayFrame!;s.generatedFor=legacyKey(s);expect(s.generatedFor.length).toBeGreaterThan(500000);
  const compact=compactDisplayFrameState(s);expect(compact.generatedFor).toBe(displayFrameKey(s));expect(compact.generatedFor!.length).toBeLessThan(100);
  const changed={...s,width:s.width+1};expect(compactDisplayFrameState(changed).generatedFor).not.toBe(displayFrameKey(changed));
 });
 it('stores source mesh assets once across frame contents, visible artwork and undo states',async()=>{
  const art=source(),original=frame(art),a={...original,displayFrame:{...original.displayFrame!,generatedFor:legacyKey(original.displayFrame!)}},b={...a,x:2};
  const request=input([b]);request.history=[editorHistoryEntry([a],[]),editorHistoryEntry([b],[])];request.historyIndex=1;
  const bytes=await exportLylProject(request),files=unzipSync(bytes),json=strFromU8(files['project.json']),doc=JSON.parse(json);
  expect(json.length).toBeLessThan(100000);expect(doc.assets.filter((a:{kind:string})=>a.kind==='derived-mesh')).toHaveLength(1);expect(json).not.toContain('"positions":');
  const restored=await importLylProject(bytes),saved=restored.shapes[0];expect(saved.displayFrame!.content[0].importedMesh!.positions).toEqual(art.importedMesh!.positions);expect(saved.displayFrame!.content[0].sketchProfile).toEqual(art.sketchProfile);expect(saved.displayFrame!.content[0].sketchOperation).toBe('revolve');expect(restored.history).toHaveLength(2);expect(displayFrameKey(saved.displayFrame!)).toBe(saved.displayFrame!.generatedFor);
  // Reference traversal must reject corrupt/cyclic frame sources as well.
  const node=doc.states[0].nodes.find((n:{displayFrameContentNodeIds?:string[]})=>n.displayFrameContentNodeIds);node.displayFrameContentNodeIds=[node.nodeId];files['project.json']=strToU8(JSON.stringify(doc));await expect(importLylProject(zipSync(files))).rejects.toThrow(/Cyclic/);
 });
 it('still opens legacy frame projects with inline source geometry and compacts them on the next save',async()=>{
  const art=source(),shape=frame(art),files=unzipSync(await exportLylProject(input([shape]))),doc=JSON.parse(strFromU8(files['project.json']));
  for(const state of doc.states){const node=state.nodes.find((n:{displayFrameContentNodeIds?:string[]})=>n.displayFrameContentNodeIds);if(node){delete node.displayFrameContentNodeIds;node.definition.displayFrame={...shape.displayFrame,generatedFor:legacyKey(shape.displayFrame!)};}}
  files['project.json']=strToU8(JSON.stringify(doc));const old=await importLylProject(zipSync(files));expect(old.shapes[0].displayFrame!.content[0].importedMesh!.positions).toEqual(art.importedMesh!.positions);
  const resaved=unzipSync(await exportLylProject(input(old.shapes)));expect(strFromU8(resaved['project.json']).length).toBeLessThan(100000);
 });

});
