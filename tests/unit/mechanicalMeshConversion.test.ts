// @vitest-environment jsdom
import {beforeAll,expect,it} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {meshForShape} from '@/lib/editorMeshCore';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
import {positionsShape} from '@/lib/terrain/manufacturing';
import {kitMesh,kitPrimitive} from '@/lib/planetary/crankMount';
import type {WorkplaneShape} from '@/types/layerling';
let r:ManifoldToplevel;
beforeAll(async()=>{r=await manifoldModule();r.setup();});
function referenceMount(source:WorkplaneShape){
 const mesh=meshForShape(source),input=new r.Mesh({numProp:3,vertProperties:new Float32Array(mesh.vertices.flat()),triVerts:new Uint32Array(mesh.faces.flat())});input.merge();return new r.Manifold(input);
}
const variants:Partial<WorkplaneShape>[]=[{},
 {x:-37.25,z:12.5,elevation:4.75,rotation:33,rotationX:12.5,rotationZ:-71,width:17,depth:4.2,height:6.9},
 {mirrorX:true,rotation:20},{mirrorX:true,mirrorY:true},{mirrorX:true,mirrorY:true,mirrorZ:true},
 {extrudeTwist:30},{taperTopWidth:6,taperTopDepth:5},
 {width:17,depth:12,height:6,edgeResizeMode:'preserve',edgeTreatments:[{kind:'fillet',amount:.5,edgeCount:1}]}];
it.each(variants)('preserves the old kernel mesh for a transformed generated part: %j',patch=>{
 const raw=r.Manifold.cube([10,3,7]),base=kitMesh(raw,'part','Part');raw.delete();
 const source={...base,...patch},unchanged=JSON.stringify(source),old=referenceMount(source),next=mountObjectSolid(source,r);
 try{
  expect(next.status()).toBe('NoError');const a=old.getMesh(),b=next.getMesh();
  expect(b.triVerts).toEqual(a.triVerts);expect(b.vertProperties).toEqual(a.vertProperties);
  expect(next.boundingBox()).toEqual(old.boundingBox());expect(next.volume()).toBe(old.volume());
  expect(JSON.stringify(source)).toBe(unchanged);
 }finally{old.delete();next.delete();}
});
it('keeps native primitive and grouped fallback geometry unchanged',()=>{
 const box=kitPrimitive('box',10,7,3,2,4,1),group={...box,groupOperation:'bundle' as const,groupedShapes:[box],groupedBaseWidth:10,groupedBaseDepth:7,groupedBaseHeight:4};
 for(const shape of [box,group]){const a=referenceMount(shape),b=mountObjectSolid(shape,r);try{expect(b.getMesh().vertProperties).toEqual(a.getMesh().vertProperties);expect(b.getMesh().triVerts).toEqual(a.getMesh().triVerts);}finally{a.delete();b.delete();}}
});
it('expands kernel triangles identically and retains independent solid lifetimes',()=>{
 const body=r.Manifold.cube([10,3,7]),mesh=body.getMesh(),positions=Array.from(mesh.triVerts).flatMap(i=>Array.from(mesh.vertProperties.slice(i*mesh.numProp,i*mesh.numProp+3)));
 try{
  const shape=kitMesh(body,'part','Part','#123456');expect(shape).toEqual(positionsShape(positions,'part','Part','#123456'));
  const first=mountObjectSolid(shape,r),second=mountObjectSolid(shape,r);first.delete();try{expect(second.status()).toBe('NoError');expect(second.volume()).toBe(body.volume());}finally{second.delete();}
 }finally{body.delete();}
});
