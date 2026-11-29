import {beforeAll,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {defaultDisplayFrame} from '@/lib/displayFrame/model';
import {buildDisplayFrame} from '@/lib/displayFrame/geometry';
import {DEFAULT_CORNER_BLOCK} from '@/lib/terrain/frameAssembly';
import {meshForShape} from '@/lib/editorMeshCore';
import type {WorkplaneShape} from '@/types/layerling';
let runtime:ManifoldToplevel;
beforeAll(async()=>{runtime=await manifoldModule();runtime.setup();});
function solid(p:WorkplaneShape){const m=meshForShape(p),input=new runtime.Mesh({numProp:3,vertProperties:new Float32Array(m.vertices.flat()),triVerts:new Uint32Array(m.faces.flat())});input.merge();return new runtime.Manifold(input);}
it('engages both retaining shoulders as the joint opens',()=>{
 for(const pull of [.2,.4]){
  const s=defaultDisplayFrame();s.width=150;s.depth=180;s.frame.profileWidth=26;s.frame.cornerAssembly='blocks';s.frame.clipShoulderPull=pull;s.frame.cornerBlock={...DEFAULT_CORNER_BLOCK,style:'cube',cube:{size:40,recessDepth:2,insideOverlap:2,slim:true}};
  const k=buildDisplayFrame(s,'retention',runtime).kit,clip=solid(k.clips[0]),bounds=clip.boundingBox(),axis=bounds.max[0]-bounds.min[0]>bounds.max[2]-bounds.min[2]?0:2,mid=(bounds.min[axis]+bounds.max[axis])/2,hosts=k.rails.map(solid);
  const pair=hosts.map((h,i)=>{const v=h.intersect(clip);try{const b=v.boundingBox();return {h,i,volume:v.volume(),sign:Math.sign((b.min[axis]+b.max[axis])/2-mid)};}finally{v.delete();}}).filter(p=>p.volume>.001);
  const samples=Array.from({length:13},(_,i)=>i*.25).map(gap=>{let v=0;for(const p of pair){const delta:[number,number,number]=[0,0,0];delta[axis]=p.sign*gap/2;const moved=p.h.translate(delta),overlap=moved.intersect(clip);v+=overlap.volume();overlap.delete();moved.delete();}return [gap,+v.toFixed(4)];});
  expect(pair).toHaveLength(2);expect(pair.map(p=>p.sign).sort()).toEqual([-1,1]);
  // Rigid overlap is a geometric interference measurement, not a force
  // or flexible-contact simulation. Opening the joint consumes engagement
  // rather than exposing a 3 mm interval of unloaded latch clearance.
  expect(samples[12][1]).toBeGreaterThan(samples[0][1]*3);
  for(let i=1;i<5;i++)expect(samples[i][1]).toBeGreaterThan(samples[i-1][1]);
  hosts.forEach(h=>h.delete());clip.delete();
 }
});

it('exports axial retaining lands on both ends of the straight clip',()=>{
 const s=defaultDisplayFrame();s.width=150;s.depth=180;s.frame.cornerAssembly='blocks';s.frame.cornerBlock={...DEFAULT_CORNER_BLOCK,style:'cube',cube:{size:45,recessDepth:2,slim:true}};
 const mesh=meshForShape(buildDisplayFrame(s,'lands',runtime).kit.printClips[0]);
 for(const sign of [-1,1]){
  let area=0;
  for(const face of mesh.faces){const [a,b,c]=face.map(i=>mesh.vertices[i]);
   if(![a,b,c].every(p=>Math.abs(p[0]-sign*18.55)<.001))continue;
   const dy=b[1]-a[1],dz=b[2]-a[2],ey=c[1]-a[1],ez=c[2]-a[2];
   area+=Math.abs(dy*ez-dz*ey)/2;
  }
  // A face perpendicular to withdrawal provides a positive retaining
  // land; the previous 45-degree rear cam had no such face.
  expect(area).toBeGreaterThan(1);
 }
});
