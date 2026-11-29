import {beforeAll,describe,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {defaultDisplayFrame} from '@/lib/displayFrame/model';
import {buildDisplayFrame} from '@/lib/displayFrame/geometry';
import {DEFAULT_CORNER_BLOCK} from '@/lib/terrain/frameAssembly';
import {meshForShape} from '@/lib/editorMeshCore';
import type {WorkplaneShape} from '@/types/layerling';
let runtime:ManifoldToplevel;
beforeAll(async()=>{runtime=await manifoldModule();runtime.setup();});
function solid(p:WorkplaneShape){const m=meshForShape(p),input=new runtime.Mesh({numProp:3,vertProperties:new Float32Array(m.vertices.flat()),triVerts:new Uint32Array(m.faces.flat())});input.merge();return new runtime.Manifold(input);}
describe('rounded straight clip noses and blind travel stops',()=>{
 for(const {recessDepth,assembly,segmented} of [{recessDepth:0,assembly:'blocks',segmented:false},{recessDepth:2,assembly:'blocks',segmented:false},{recessDepth:6,assembly:'blocks',segmented:false},{recessDepth:2,assembly:'blocks',segmented:true},{recessDepth:0,assembly:'mitered',segmented:true}] as const)it(`stops both ends: ${assembly}, recess ${recessDepth}, segmented ${segmented}`,()=>{
  const s=defaultDisplayFrame();s.width=150;s.depth=180;s.frame.profileWidth=30;s.frame.cornerAssembly=assembly;s.frame.clipShoulderPull=.4;if(segmented){s.width=390;s.depth=410;s.frame.maxRailLength=160;s.frame.wallHanger=false;}
  s.frame.cornerBlock={...DEFAULT_CORNER_BLOCK,style:'cube',cube:{size:45,recessDepth,insideOverlap:2,slim:true}};
  const kit=buildDisplayFrame(s,'travel',runtime).kit,clip=solid(segmented?kit.clips.find(p=>p.name.includes('splice'))!:kit.clips[0]),hosts=kit.rails.map(solid),bounds=clip.boundingBox(),axis=bounds.max[0]-bounds.min[0]>bounds.max[2]-bounds.min[2]?0:2;
  try{
   for(const direction of [-1,1]){
    const contact=(travel:number)=>{
     const delta:[number,number,number]=[0,0,0];delta[axis]=direction*travel;
     const moved=clip.translate(delta),b=moved.boundingBox(),size:[number,number,number]=[1000,1000,1000],center:[number,number,number]=[0,0,0];
     size[axis]=1.5;center[axis]=direction===1?b.max[axis]-.75:b.min[axis]+.75;
     const mask=runtime.Manifold.cube(size,true).translate(center),tip=moved.intersect(mask);
     try{return hosts.reduce((sum,host)=>{const intersection=host.intersect(tip);try{return sum+intersection.volume();}finally{intersection.delete();}},0);}finally{[moved,mask,tip].forEach(m=>m.delete());}
    };
    expect(contact(0),'nose must clear the pocket when seated').toBeLessThan(.001);
    expect(contact(.25),'allow latch overtravel without wedging the nose').toBeLessThan(.001);
    expect(contact(.8),'nose must meet solid material before the other latch loses engagement').toBeGreaterThan(.1);
   }
  }finally{[clip,...hosts].forEach(m=>m.delete());}
 });
});
