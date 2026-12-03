// @vitest-environment jsdom
import {beforeAll,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {rememberManifoldRuntime} from '@/lib/manifoldHandle';
import {shadowboxProfileFromSketch} from '@/lib/shadowbox/sketchOutline';
import {loftProfileFromSketch} from '@/lib/loftSketch';
import type {SketchProfile,WorkplaneShape} from '@/types/layerling';
let runtime:ManifoldToplevel;
beforeAll(async()=>{runtime=await manifoldModule();runtime.setup();rememberManifoldRuntime(runtime);});
function rectangles(...boxes:number[][]):SketchProfile{
 const points:SketchProfile['points']=[],segments:SketchProfile['segments']=[];
 boxes.forEach(([x0,z0,x1,z1],n)=>{const xy=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];xy.forEach(([x,z],i)=>points.push({id:`p${n}-${i}`,x,z}));xy.forEach((_,i)=>segments.push({id:`s${n}-${i}`,startId:`p${n}-${i}`,endId:`p${n}-${(i+1)%4}`,kind:'line'}));});return {points,segments};
}
function source(profile:SketchProfile):WorkplaneShape{return {id:'silhouette-1',name:'Silhouette 1',kind:'mesh',sketchOperation:'extrude',sketchProfile:profile,color:'#ffffff',x:40,z:-20,elevation:12,width:40,depth:20,height:2,size:40,rotation:32};}
it('copies a finished grown silhouette without changing its source or the Loft importer',()=>{
 const shape=source({...rectangles([-20,-10,20,10]),stroke:{width:3,align:'grow',join:'round',cap:'flat'},silhouette:true}),before=structuredClone(shape);
 expect(()=>loftProfileFromSketch(shape)).toThrow();
 const result=shadowboxProfileFromSketch(shape,runtime);
 expect(result.name).toBe('Silhouette 1');expect(result.points.length).toBeGreaterThan(4);expect(result.sketchId).toBeUndefined();expect(shape).toEqual(before);
});
it('uses the exterior silhouette and fills internal holes for the enclosure',()=>{
 const shape=source(rectangles([-20,-10,20,10],[-5,-5,5,5]));
 expect(()=>loftProfileFromSketch(shape)).toThrow();
 const result=shadowboxProfileFromSketch(shape,runtime);expect(result.points).toHaveLength(4);
 const region=new runtime.CrossSection([result.points.map(p=>[p.x,p.z] as [number,number])]);try{expect(region.area()).toBeCloseTo(1);}finally{region.delete();}
});
it('does not silently discard disconnected source pieces',()=>{
 const shape=source(rectangles([-20,-10,-5,10],[5,-10,20,10]));
 expect(()=>shadowboxProfileFromSketch(shape,runtime)).toThrow(/disconnected/);
});
it('accepts plain closed sketches while giving a Shadowbox-specific error for nonplanar bodies',()=>{
 const shape=source(rectangles([-20,-10,20,10]));expect(shadowboxProfileFromSketch(shape,runtime).points).toHaveLength(4);
 expect(()=>shadowboxProfileFromSketch({...shape,sketchOperation:'revolve'},runtime)).toThrow(/flat sketch/);
});

it('copies the outer keyring ear while filling its internal mounting hole',()=>{
 const shape=source({...rectangles([-20,-10,20,10]),keyring:{side:'left',diameter:3,x:-22,z:0,ear:true}});
 const result=shadowboxProfileFromSketch(shape,runtime);expect(result.points.length).toBeGreaterThan(4);
 const region=new runtime.CrossSection([result.points.map(p=>[p.x,p.z] as [number,number])]);try{expect(region.toPolygons()).toHaveLength(1);}finally{region.delete();}
});
it('copies the filled outline of a stroked open path',()=>{
 const shape=source({points:[{id:'a',x:-20,z:0},{id:'b',x:20,z:0}],segments:[{id:'s',startId:'a',endId:'b',kind:'line'}],stroke:{width:4,align:'center',join:'round',cap:'round'}});
 expect(shadowboxProfileFromSketch(shape,runtime).points.length).toBeGreaterThan(4);
});
