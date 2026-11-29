import {beforeAll,describe,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {defaultDisplayFrame,backingOutline,backingEdgeClearance,backingDimensions,validateDisplayFrame} from '@/lib/displayFrame/model';
import {buildDisplayFrame} from '@/lib/displayFrame/geometry';
import {DEFAULT_CORNER_BLOCK} from '@/lib/terrain/frameAssembly';
import {meshForShape} from '@/lib/editorMeshCore';
let runtime:ManifoldToplevel;
beforeAll(async()=>{runtime=await manifoldModule();runtime.setup();});
describe('independent total backing edge clearance',()=>{
 it('reproduces the 38 to 38.6 mm calibration and preserves legacy sizing',()=>{
  const s=defaultDisplayFrame();s.width=30;s.depth=40;delete s.backingEdgeClearance;
  expect(backingEdgeClearance(s)).toBe(.8);expect(backingDimensions(s)).toEqual({width:38,depth:48});
  s.backingEdgeClearance=.2;expect(backingDimensions(s).width).toBeCloseTo(38.6);expect(backingDimensions(s).depth).toBeCloseTo(48.6);expect(s.boardThickness).toBe(3);
 });
 for(const assembly of ['mitered','blocks'] as const)it(`sets actual 0.2 mm total play in ${assembly} frames without modifying connectors or grooves`,()=>{
  const s=defaultDisplayFrame();s.width=180;s.depth=220;s.frame.cornerAssembly=assembly;
  if(assembly==='blocks')s.frame.cornerBlock={...DEFAULT_CORNER_BLOCK,style:'cube',cube:{size:55,recessDepth:2,insideOverlap:2}};
  s.backingEdgeClearance=.8;const old=buildDisplayFrame(s,'back-fit',runtime);s.backingEdgeClearance=.2;const next=buildDisplayFrame(s,'back-fit',runtime);
  expect(next.backing.width-old.backing.width).toBeCloseTo(.6);expect(next.backing.depth-old.backing.depth).toBeCloseTo(.6);expect(next.backing.height).toBe(old.backing.height);
  expect(next.kit.rails).toEqual(old.kit.rails);expect(next.kit.clips).toEqual(old.kit.clips);expect(next.kit.acrylic).toEqual(old.kit.acrylic);
  expect(next.kit.dimensions.innerWidth+2*next.kit.dimensions.grooveDepth-next.backing.width).toBeCloseTo(.2);
  expect(next.kit.dimensions.innerDepth+2*next.kit.dimensions.grooveDepth-next.backing.depth).toBeCloseTo(.2);
  const solid=(p:typeof next.backing)=>{const mesh=meshForShape(p),input=new runtime.Mesh({numProp:3,vertProperties:new Float32Array(mesh.vertices.flat()),triVerts:new Uint32Array(mesh.faces.flat())});input.merge();return new runtime.Manifold(input);};
  const board=solid(next.backing);try{for(const p of next.kit.rails){const rail=solid(p),overlap=board.intersect(rail);try{expect(overlap.volume()).toBeLessThan(.001);}finally{rail.delete();overlap.delete();}}}finally{board.delete();}
 });
 it('rounds the production backing without changing its bounds or the frame',()=>{
  const s=defaultDisplayFrame();expect(s.backingCornerRadius).toBe(2);
  s.backingCornerRadius=0;const square=buildDisplayFrame(s,'radius',runtime);
  for(const radius of [2,5]){
   s.backingCornerRadius=radius;const rounded=buildDisplayFrame(s,'radius',runtime);
   expect(rounded.backing.width).toBeCloseTo(square.backing.width);expect(rounded.backing.depth).toBeCloseTo(square.backing.depth);expect(rounded.backing.height).toBe(square.backing.height);
   expect(rounded.kit.rails).toEqual(square.kit.rails);expect(rounded.kit.clips).toEqual(square.kit.clips);
   const mesh=meshForShape(rounded.backing),xs=mesh.vertices.map(v=>v[0]),zs=mesh.vertices.map(v=>v[2]);
   const xmax=Math.max(...xs),zmax=Math.max(...zs);
   expect(mesh.vertices.some(v=>Math.abs(v[0]-xmax)<.001&&Math.abs(v[2]-zmax)<.001)).toBe(false);
   expect(rounded.printParts.find(p=>p.id==='radius-print-backing')?.elevation).toBe(0);
  }
 });
 it('shares a dimensionally exact rounded footprint for print and laser exports',()=>{
  const points=backingOutline(40,50,2);expect(points).toHaveLength(68);
  expect(Math.max(...points.map(p=>p[0]))).toBe(20);expect(Math.min(...points.map(p=>p[0]))).toBe(-20);
  expect(Math.max(...points.map(p=>p[1]))).toBe(25);expect(Math.min(...points.map(p=>p[1]))).toBe(-25);
  expect(backingOutline(40,50,0)).toHaveLength(4);
  const s=defaultDisplayFrame();for(const radius of [-1,NaN,100]){s.backingCornerRadius=radius;expect(()=>validateDisplayFrame(s)).toThrow(/Backing corner radius/);}
 });
 it('validates total clearance independently of connector clearance',()=>{
  const s=defaultDisplayFrame();for(const value of [-.1,2.1,NaN]){s.backingEdgeClearance=value;expect(()=>validateDisplayFrame(s)).toThrow(/Backing edge clearance/);}
  for(const value of [0,.2,2]){s.backingEdgeClearance=value;expect(()=>validateDisplayFrame(s)).not.toThrow();}
 });
});
