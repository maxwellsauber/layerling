import type {CrossSection,Manifold,ManifoldToplevel} from 'manifold-3d';
type SlopeMesh={numProp:number;vertProperties:Float32Array;triVerts:Uint32Array};
const continuousMeshes=new WeakMap<ManifoldToplevel,Map<string,SlopeMesh>>();
/** Existing lid/stacking-foot transition, shared by shaped acrylic seats and bezels. Z-up kernel coordinates. */
export function profileSlope(runtime:ManifoldToplevel,low:CrossSection,lowZ:number,high:CrossSection,highZ:number,continuous=false,clearance=0):Manifold{
 const key=continuous?JSON.stringify([low.toPolygons(),high.toPolygons(),lowZ,highZ,clearance]):undefined;
 let cache=continuousMeshes.get(runtime);if(!cache){cache=new Map();continuousMeshes.set(runtime,cache);}
 const cached=key?cache.get(key):undefined;if(cached){const input=new runtime.Mesh({...cached,vertProperties:new Float32Array(cached.vertProperties),triVerts:new Uint32Array(cached.triVerts)});input.merge();const restored=new runtime.Manifold(input);if(restored.status()==='NoError')return restored;restored.delete();cache.delete(key!);}
 const owned=new Set<{delete():void}>(),keep=<T extends {delete():void}>(x:T)=>{owned.add(x);return x;};let result:Manifold|undefined;
 const prism=(a:CrossSection,z:number,h:number)=>keep(keep(a.extrude(h-z)).translate([0,0,z]));
 try{
  const convex=(a:CrossSection)=>a.area()>0&&keep(a.hull()).area()-a.area()<1e-3*a.area()+.01;
  if(continuous&&clearance>0){const base=keep(profileSlope(runtime,low,lowZ,high,highZ,true)),brush=keep(runtime.Manifold.cube([2*clearance,2*clearance,2*clearance],true));result=base.minkowskiSum(brush);}
  else if(convex(low)&&convex(high))result=runtime.Manifold.hull([prism(low,lowZ,lowZ+.001),prism(high,highZ-.001,highZ)]);
  else if(continuous){
   // Use a continuous skin, never a stack of thin extrusions: stacked
   // transitions leave terraces and near-zero shelves in mating cutters.
   const height=highZ-lowZ;
   if(height<=.001)throw Error('A profile transition needs positive height.');
   // Triangulate the band between nested profiles instead of a 3D Minkowski
   // sum over every triangle of the filled profile. Both mating boundaries
   // remain exact, with one continuous sloping skin and no stacked shelves.
   const band=keep(high.subtract(low)),loops=band.toPolygons();
   const signedArea=(loop:number[][])=>loop.reduce((area,p,i)=>{const q=loop[(i+1)%loop.length];return area+p[0]*q[1]-q[0]*p[1];},0);
   const lowLoops=loops.filter(p=>signedArea(p)<0).map(p=>p.slice().reverse()),highLoops=loops.filter(p=>signedArea(p)>0);
   if(low.toPolygons().length!==1||high.toPolygons().length!==1||lowLoops.length!==1||highLoops.length!==1){
    const cone=keep(runtime.Manifold.cylinder(height-.001,0,height,64));
    const swept=keep(prism(low,lowZ,lowZ+.001).minkowskiSum(cone));
    result=swept.intersect(prism(high,lowZ,highZ));
   }else{
    const lowPoints=new Set(lowLoops.flat().map(([x,y])=>`${x},${y}`));
    const vertices:number[]=[],triangles:number[]=[],indices=new Map<string,number>();
    const vertex=(x:number,y:number,z:number)=>{const key=`${x},${y},${z}`;let i=indices.get(key);if(i===undefined){i=vertices.length/3;indices.set(key,i);vertices.push(x,y,z);}return i;};
    const face=(loops:ReturnType<CrossSection['toPolygons']>,level:(x:number,y:number)=>number,reverse:boolean)=>{
     const points=loops.flat(),ids=points.map(([x,y])=>vertex(x,y,level(x,y)));
     for(const [a,b,c]of runtime.triangulate(loops,undefined,false))triangles.push(ids[a],ids[reverse?c:b],ids[reverse?b:c]);
    };
    face(lowLoops,()=>lowZ,true);face(highLoops,()=>highZ,false);
    face(band.toPolygons(),(x,y)=>lowPoints.has(`${x},${y}`)?lowZ:highZ,true);
    const input=new runtime.Mesh({numProp:3,vertProperties:new Float32Array(vertices),triVerts:new Uint32Array(triangles)});input.merge();
    result=new runtime.Manifold(input);
   }
  }
  else{const pieces:Manifold[]=[];for(let z=lowZ+.1;z<highZ+1e-9;z+=.1)pieces.push(prism(keep(keep(low.offset(z-lowZ,'Miter',2,48)).intersect(high)),z-.1,z));result=pieces.length?runtime.Manifold.union(pieces):prism(high,lowZ,highZ);}
  if(key&&result.status()==='NoError'){const mesh=result.getMesh();if(mesh.triVerts.length<=600000){cache.set(key,{numProp:mesh.numProp,vertProperties:new Float32Array(mesh.vertProperties),triVerts:new Uint32Array(mesh.triVerts)});while(cache.size>2)cache.delete(cache.keys().next().value!);}}
  return result;
 }finally{for(const x of owned)if(x!==result)x.delete();}
}
