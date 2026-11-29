import {beforeAll,describe,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {defaultDisplayFrame} from '@/lib/displayFrame/model';
import {buildDisplayFrame} from '@/lib/displayFrame/geometry';
import {displayFrameArchive} from '@/lib/displayFrame/exports';
import {meshForShape,setManifoldAssetBase} from '@/lib/editorMeshCore';
import {unzipSync,strFromU8} from 'fflate';
let runtime:ManifoldToplevel;
beforeAll(async()=>{runtime=await manifoldModule();runtime.setup();setManifoldAssetBase(new URL('../../node_modules/manifold-3d/',import.meta.url).href);});
describe('rail manufacturing orientation',()=>{
 it('puts every long outside edge flat on the bed with the grooved edge upward',()=>{
  const s=defaultDisplayFrame();s.frame.profileWidth=47;s.frame.miterRelief={enabled:true,depth:.25,contactBand:1.2};
  const r=buildDisplayFrame(s,'edge',runtime),height=r.kit.dimensions.height-3;
  for(const p of r.kit.printRails){
   expect(p.elevation).toBe(0);expect(p.height).toBeCloseTo(47,3);expect(p.depth).toBeCloseTo(height,3);
   const mesh=meshForShape(p),input=new runtime.Mesh({numProp:3,vertProperties:new Float32Array(mesh.vertices.flat()),triVerts:new Uint32Array(mesh.faces.flat())});input.merge();const solid=new runtime.Manifold(input);
   const bed=runtime.Manifold.cube([p.width+.2,.1,p.depth+.2]).translate([-p.width/2-.1,0,-p.depth/2-.1]),contact=solid.intersect(bed);
   try{expect(contact.volume()/(p.width*p.depth*.1)).toBeGreaterThan(.98);}finally{solid.delete();bed.delete();contact.delete();}
  }
  expect(r.kit.clips.every(p=>Math.abs(p.height-5.6)<.001)).toBe(true);
  for(const p of r.kit.coupon.slice(0,2))expect(p.height).toBeCloseTo(47,3);
 });
 it('exports grounded edge-down STL and 3MF rails without changing the assembled model',async()=>{
  const s=defaultDisplayFrame();const r=buildDisplayFrame(s,'export-edge',runtime),assembly=JSON.stringify(r.shape),files=unzipSync(await displayFrameArchive(s,r));
  const file=Object.keys(files).find(k=>k.endsWith('North-rail-1-of-1.stl'))!,bytes=files[file],view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),zs:number[]=[];
  for(let i=0;i<view.getUint32(80,true);i++)for(let j=0;j<3;j++)zs.push(view.getFloat32(84+i*50+12+j*12+8,true));
  expect(Math.min(...zs)).toBeCloseTo(0,4);expect(Math.max(...zs)).toBeCloseTo(s.frame.profileWidth,3);
  const xml=strFromU8(unzipSync(files['frame-plate-1.3mf'])['3D/3dmodel.model']);
  const z=[...xml.matchAll(/<vertex\b[^>]*\bz="([^"]+)"/g)].map(m=>Number(m[1]));expect(z.length).toBeGreaterThan(0);expect(Math.min(...z)).toBeCloseTo(0,4);expect(Math.max(...z)).toBeCloseTo(s.frame.profileWidth,3);
  expect(JSON.stringify(r.shape)).toBe(assembly);expect(strFromU8(files['assembly.txt'])).toContain('long outside edge');
 });
});
