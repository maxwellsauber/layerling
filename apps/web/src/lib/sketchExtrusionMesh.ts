import type {OcctKernel,ShapeHandle} from 'occt-wasm';
import {Earcut} from 'three/src/extras/Earcut.js';
import {cadMeshHasOpenEdges} from './cadMeshAccuracy';
import {nestOutlines} from './sketchContainment';
import {tessellateWithRuledStrips} from './cadRuledStrips';
import {closeFlatMeshGaps,withLeftOutPoints,type IndexedMesh} from './meshHoleFill';

function capArea(mesh:IndexedMesh,height:number){
 let area=0;
 for(let t=0;t<mesh.indices.length;t+=3){const v=[0,1,2].map(k=>mesh.indices[t+k]*3);
  if(v.every(i=>Math.abs(mesh.positions[i+1]-height)<1e-5))area+=Math.abs((mesh.positions[v[1]]-mesh.positions[v[0]])*(mesh.positions[v[2]+2]-mesh.positions[v[0]+2])-(mesh.positions[v[2]]-mesh.positions[v[0]])*(mesh.positions[v[1]+2]-mesh.positions[v[0]+2]))/2;
 }
 return area;
}
/** Reuse the actual side-wall rim: no resampling or change to the exact CAD body. */
export function repairExtrusionCaps(mesh:IndexedMesh,height:number):IndexedMesh|null{
 const positions=Array.from(mesh.positions),normals=Array.from(mesh.normals),indices:number[]=[],rims=[new Map<string,string>(),new Map<string,string>()],points=new Map<string,number>();
 const key=(i:number)=>`${Math.round(positions[i*3]*1e5)},${Math.round(positions[i*3+2]*1e5)}`;
 const plane=(i:number,y:number)=>Math.abs(positions[i*3+1]-y)<1e-5;
 for(let t=0;t<mesh.indices.length;t+=3){const tri=Array.from(mesh.indices.slice(t,t+3));
  if(tri.every(i=>plane(i,0))||tri.every(i=>plane(i,height)))continue;
  indices.push(...tri);
  for(let k=0;k<3;k++)for(const [side,y]of [0,height].entries()){
   const a=tri[k],b=tri[(k+1)%3];if(!plane(a,y)||!plane(b,y))continue;
   const ka=key(a),kb=key(b);if(ka===kb)continue;
   // Touching solids can have branching rims. Their caps are repaired per
   // native solid by the caller instead of guessing which branch is a loop.
   if(rims[side].has(ka))return null;
   rims[side].set(ka,kb);points.set(`${side}:${ka}`,a);points.set(`${side}:${kb}`,b);
  }
 }
 for(const [side,y]of [0,height].entries()){
  const next=new Map(rims[side]),loops:{ids:number[];polygon:{x:number;z:number}[];area:number}[]=[];
  while(next.size){const first=next.keys().next().value!,ids:number[]=[];let at=first;
   do{const to=next.get(at);if(to===undefined)return null;ids.push(points.get(`${side}:${at}`)!);next.delete(at);at=to;}while(at!==first);
   if(ids.length<3)return null;
   const polygon=ids.map(i=>({x:positions[i*3],z:positions[i*3+2]})),area=Math.abs(polygon.reduce((sum,p,i)=>{const q=polygon[(i+1)%polygon.length];return sum+p.x*q.z-q.x*p.z;},0))/2;
   loops.push({ids,polygon,area});
  }
  if(!loops.length)return null;
  for(const region of nestOutlines(loops.map(loop=>({item:loop,polygon:loop.polygon,area:loop.area})))){
   const rings=[region.outer,...region.holes],flat:number[]=[],holes:number[]=[],vertices:number[]=[];
   for(const [i,ring]of rings.entries()){if(i)holes.push(vertices.length);for(const id of ring.ids){flat.push(positions[id*3],positions[id*3+2]);vertices.push(id);}}
   const triangles=withLeftOutPoints(Earcut.triangulate(flat,holes,2),vertices.length,holes);if(!triangles)return null;
   const base=positions.length/3;
   for(const id of vertices){positions.push(positions[id*3],y,positions[id*3+2]);normals.push(0,side===0?-1:1,0);}
   for(let t=0;t<triangles.length;t+=3){const [a,b,c]=triangles.slice(t,t+3),turn=(flat[b*2]-flat[a*2])*(flat[c*2+1]-flat[a*2+1])-(flat[c*2]-flat[a*2])*(flat[b*2+1]-flat[a*2+1]);
    indices.push(...((turn>0)===(side===0)?[a,b,c]:[a,c,b]).map(i=>base+i));
   }
  }
 }
 const remap=new Map<number,number>(),out:number[]=[],normal:number[]=[],triangles:number[]=[];
 for(const id of indices){let mapped=remap.get(id);if(mapped===undefined){mapped=remap.size;remap.set(id,mapped);out.push(...positions.slice(id*3,id*3+3));normal.push(...normals.slice(id*3,id*3+3));}triangles.push(mapped);}
 return {positions:new Float32Array(out),normals:new Float32Array(normal),indices:new Uint32Array(triangles),vertexCount:out.length/3,triangleCount:triangles.length/3};
}

/** OCCT can produce valid Bézier solids with caps crossing their concavity.
 * Detect substantial disagreement with the exact prism area, then retriangulate
 * caps from existing ruled-wall boundaries. Ordinary tessellation is unchanged. */
export function tessellateSketchExtrusion(cad:OcctKernel,solid:ShapeHandle,options:{linearDeflection:number;angularDeflection:number},height:number):IndexedMesh{
 const mesh=closeFlatMeshGaps(tessellateWithRuledStrips(cad,solid,options)),expected=Math.abs(cad.getVolume(solid))/height;
 if(expected<1e-8||Math.abs(capArea(mesh,height)-expected)<=expected*.01)return mesh;
 const repaired=repairExtrusionCaps(mesh,height);
 if(repaired&&!cadMeshHasOpenEdges(repaired)&&Math.abs(capArea(repaired,height)-expected)<=expected*.01)return repaired;
 const solids=cad.getSubShapes(solid,'solid');
 try{
  if(solids.length>1){
   const parts=solids.map(s=>tessellateSketchExtrusion(cad,s,options,height)),positions:number[]=[],normals:number[]=[],indices:number[]=[];
   for(const p of parts){const offset=positions.length/3;for(const x of p.positions)positions.push(x);for(const x of p.normals)normals.push(x);for(const x of p.indices)indices.push(x+offset);}
   return {positions:new Float32Array(positions),normals:new Float32Array(normals),indices:new Uint32Array(indices),vertexCount:positions.length/3,triangleCount:indices.length/3};
  }
 }finally{solids.forEach(s=>cad.release(s));}
 throw Error('The extruded sketch cap could not be meshed to match its curved outline. Adjust the curve or split the outline and try again.');
}
