import {beforeAll,it,expect} from 'vitest';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import {OcctKernel} from 'occt-wasm';
import {cadSketchRegions} from '@/lib/sketchCadProfile';
import {pathWire} from '@/lib/sketchCadWire';
import {tessellateSketchExtrusion} from '@/lib/sketchExtrusionMesh';
import {cadMeshHasOpenEdges} from '@/lib/cadMeshAccuracy';
import fixture from '../fixtures/mirrored-concave-extrude.json';
import type {SketchProfile} from '@/types/layerling';
let cad:OcctKernel;
beforeAll(async()=>{cad=await OcctKernel.init({wasm:join(dirname(fileURLToPath(import.meta.resolve('occt-wasm'))),'occt-wasm.wasm')});});
function topArea(mesh:{positions:ArrayLike<number>;indices:ArrayLike<number>}){
 let area=0;for(let i=0;i<mesh.indices.length;i+=3){const p=[0,1,2].map(k=>Array.from({length:3},(_,j)=>mesh.positions[mesh.indices[i+k]*3+j]));if(p.every(p=>Math.abs(p[1]-10)<1e-5))area+=Math.abs((p[1][0]-p[0][0])*(p[2][2]-p[0][2])-(p[2][0]-p[0][0])*(p[1][2]-p[0][2]))/2;}return area;
}
function build(profile:SketchProfile){
 const solids=cadSketchRegions(profile).map(region=>{let face=cad.makeFace(pathWire(cad,region.outer));if(region.holes.length)face=cad.addHolesInFace(face,region.holes.map(h=>pathWire(cad,h)));return cad.extrude(face,0,10,0);});return cad.makeCompound(solids);
}
it('extrudes the mirrored concave curves without filling across their silhouette',()=>{
 const solid=build(fixture as SketchProfile),options={linearDeflection:.05,angularDeflection:.16};
 const raw=cad.tessellate(solid,options),closed=tessellateSketchExtrusion(cad,solid,options,10),expected=cad.getVolume(solid)/10;
 expect(cad.isValid(solid)).toBe(true);expect(expected).toBeCloseTo(3281.635125666172,5);
 expect(topArea(raw)-expected).toBeGreaterThan(400);
 expect(cadMeshHasOpenEdges(closed)).toBe(false);
 expect(Math.abs(topArea(closed)-expected)).toBeLessThan(expected*.002);
});

it('preserves holes, including collinear rim vertices, in repaired caps',()=>{
 const profile=structuredClone(fixture) as SketchProfile;
 const hole=[{id:'h0',x:10,z:70},{id:'h1',x:11,z:70},{id:'h2',x:12,z:70},{id:'h3',x:12,z:75},{id:'h4',x:10,z:75}];
 profile.points.push(...hole);profile.segments.push(...hole.map((p,i)=>({id:`hole-${i}`,startId:p.id,endId:hole[(i+1)%hole.length].id,kind:'line' as const})));
 const solid=build(profile),mesh=tessellateSketchExtrusion(cad,solid,{linearDeflection:.05,angularDeflection:.16},10),expected=cad.getVolume(solid)/10;
 expect(Math.abs(topArea(mesh)-expected)).toBeLessThan(expected*.002);expect(cadMeshHasOpenEdges(mesh)).toBe(false);
});
it('handles mirrored halves touching on their center seam without guessing a branching rim',()=>{
 const profile=structuredClone(fixture) as SketchProfile;for(const i of [0,1,7,8])profile.points[i].x=0;
 const solid=build(profile),mesh=tessellateSketchExtrusion(cad,solid,{linearDeflection:.05,angularDeflection:.16},10),expected=cad.getVolume(solid)/10;
 expect(Math.abs(topArea(mesh)-expected)).toBeLessThan(expected*.002);
});
it('leaves ordinary accurate rectangular extrusion tessellation unchanged',()=>{
 const solid=cad.extrude(cad.makeFace(cad.makeWire([cad.makeLineEdge({x:0,y:0,z:0},{x:20,y:0,z:0}),cad.makeLineEdge({x:20,y:0,z:0},{x:20,y:0,z:10}),cad.makeLineEdge({x:20,y:0,z:10},{x:0,y:0,z:10}),cad.makeLineEdge({x:0,y:0,z:10},{x:0,y:0,z:0})])),0,10,0),options={linearDeflection:.05,angularDeflection:.16};
 const raw=cad.tessellate(solid,options),mesh=tessellateSketchExtrusion(cad,solid,options,10);expect(mesh.indices).toEqual(raw.indices);expect(mesh.positions).toEqual(raw.positions);expect(topArea(mesh)).toBeCloseTo(200);
});
