import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {beforeAll,describe,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {strFromU8,unzipSync} from 'fflate';
import {defaultDisplayFrame} from '@/lib/displayFrame/model';
import {buildDisplayFrame} from '@/lib/displayFrame/geometry';
import {displayFrameProject,displayFrameArchive} from '@/lib/displayFrame/exports';
import {DEFAULT_CORNER_BLOCK} from '@/lib/terrain/frameAssembly';
import {setManifoldAssetBase} from '@/lib/editorMeshCore';
let runtime:ManifoldToplevel;
beforeAll(async()=>{runtime=await manifoldModule();runtime.setup();setManifoldAssetBase(new URL('../../node_modules/manifold-3d/',import.meta.url).href);});
describe('Display Frame multi-plate manufacturing project',()=>{
 for(const mode of ['none','bosses','pocket'] as const)it(`exports all production quantities, grounded parts and artwork in ${mode} mode`,async()=>{
  const s=defaultDisplayFrame();s.width=150;s.depth=180;s.contentHeight=10;s.contentWidth=s.contentDepth=60;
  s.content=[{id:'art',name:'Circle artwork',kind:'cylinder',color:'#18A0FF',width:60,depth:60,height:10,size:60,x:0,z:0,elevation:0,rotation:0}];s.mounting!.mode=mode;s.mounting!.artworkOffset=0;
  s.frame.profileWidth=30;s.frame.cornerAssembly='blocks';s.frame.cornerBlock={...DEFAULT_CORNER_BLOCK,style:'cube',cube:{size:55,recessDepth:2,insideOverlap:2}};
  s.stand=mode==='none';
  const result=buildDisplayFrame(s,'multi',runtime),bytes=await displayFrameProject(s,result),files=unzipSync(bytes),config=strFromU8(files['Metadata/model_settings.config']),model=strFromU8(files['3D/3dmodel.model']);
  const plates=[...config.matchAll(/<plate>([\s\S]*?)<\/plate>/g)].map(m=>m[1]);
  const plate=(name:string)=>plates.filter(p=>p.includes(`key="plater_name" value="${name}`));
  const count=(ps:string[])=>ps.reduce((n,p)=>n+(p.match(/<model_instance>/g)?.length??0),0);
  expect(count(plate('Backing'))).toBe(1);expect(count(plate('Rails'))).toBe(result.kit.printRails.length-4);expect(count(plate('Corner blocks'))).toBe(4);expect(count(plate('Connector clips'))).toBe(result.kit.printClips.length);expect(count(plate('Artwork'))).toBe(1);expect(count(plate('TEST - corner fit'))).toBe(result.kit.coupon.length);
  expect(count(plate('Screws'))).toBe(result.screws.length);
  const expected=result.printParts.length+result.kit.coupon.length+(mode==='bosses'?0:1);
  expect(model.match(/<item /g)).toHaveLength(expected);expect(config.match(/<model_instance>/g)).toHaveLength(expected);
  const vertices=[...model.matchAll(/<vertex x="([^"]+)" y="([^"]+)" z="([^"]+)"/g)].map(m=>m.slice(1).map(Number));expect(Math.min(...vertices.map(v=>v[2]))).toBeGreaterThanOrEqual(-.001);
  expect(config).not.toContain('Acrylic cover');expect(config).toContain('Circle artwork');
  if(mode==='bosses'){
   const archive=unzipSync(await displayFrameArchive(s,result));expect(archive['Display-Frame-Bambu-Project.3mf']).toBeDefined();expect(archive['START-HERE.txt']).toBeDefined();expect(archive['acrylic-cover.svg']).toBeDefined();expect(archive['screws-plate-1.3mf']).toBeDefined();
   if(process.env.LAYERLING_BAMBU_SMOKE){const {writeFileSync}=await import('node:fs');writeFileSync(join(tmpdir(),'layerling-real-frame-project.3mf'),bytes);}
  }
 });
});
