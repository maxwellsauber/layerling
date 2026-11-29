import {beforeAll,describe,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {defaultDisplayFrame,artworkPositionLimits,validateDisplayFrame} from '@/lib/displayFrame/model';
import {buildDisplayFrame} from '@/lib/displayFrame/geometry';
import {meshForShape,setManifoldAssetBase} from '@/lib/editorMeshCore';
import {displayFrameProject,displayFrameArchive} from '@/lib/displayFrame/exports';
import {bundle} from '@/lib/terrain/manufacturing';
import {unzipSync,strFromU8} from 'fflate';
import type {WorkplaneShape} from '@/types/layerling';
let runtime:ManifoldToplevel;
beforeAll(async()=>{runtime=await manifoldModule();runtime.setup();setManifoldAssetBase(new URL('../../node_modules/manifold-3d/',import.meta.url).href);});
function state(){const s=defaultDisplayFrame();s.width=160;s.depth=200;s.contentWidth=80;s.contentDepth=100;s.contentHeight=10;s.content=[{id:'art',name:'Bracelet holder',kind:'box',color:'#00f',x:0,z:0,elevation:0,width:80,depth:100,height:10,size:100,rotation:0}];return s;}
function solid(p:WorkplaneShape){const m=meshForShape(p),input=new runtime.Mesh({numProp:3,vertProperties:new Float32Array(m.vertices.flat()),triVerts:new Uint32Array(m.faces.flat())});input.merge();return new runtime.Manifold(input);}
describe('artwork position within the frame',()=>{
 for(const mode of ['none','bosses','pocket','tabs'] as const)it(`moves artwork and its ${mode} attachment while keeping the frame fixed`,async()=>{
  const s=state();s.mounting!.mode=mode;s.mounting!.artworkOffset=0;const before=buildDisplayFrame(s,'position',runtime);s.artworkX=10;s.artworkY=20;const after=buildDisplayFrame(s,'position',runtime);
  const old=solid(before.mountedContent[0]),art=solid(after.mountedContent[0]),board=solid(after.backing);
  try{
   expect(art.boundingBox().min[0]-old.boundingBox().min[0]).toBeCloseTo(10,3);expect(art.boundingBox().min[2]-old.boundingBox().min[2]).toBeCloseTo(-20,3);expect(art.boundingBox().min[1]).toBeCloseTo(old.boundingBox().min[1],3);
   const overlap=art.intersect(board);try{expect(overlap.volume()).toBeLessThan(.001);}finally{overlap.delete();}
  }finally{old.delete();art.delete();board.delete();}
  before.mountHoles.forEach(([x,z],i)=>{expect(after.mountHoles[i][0]-x).toBeCloseTo(10,3);expect(after.mountHoles[i][1]-z).toBeCloseTo(-20,3);});
  before.mountParts.forEach((p,i)=>{expect(after.mountParts[i].x-p.x).toBeCloseTo(10,3);expect(after.mountParts[i].z-p.z).toBeCloseTo(-20,3);});
  expect(after.kit.rails).toEqual(before.kit.rails);expect(after.kit.clips).toEqual(before.kit.clips);expect(after.kit.acrylic).toEqual(before.kit.acrylic);expect(s.content[0].x).toBe(0);expect(s.content[0].z).toBe(0);
  expect((await displayFrameProject(s,after,'h2d')).length).toBeGreaterThan(100);
  if(mode==='pocket'){const files=unzipSync(await displayFrameArchive(s,after,'h2d')),settings=JSON.parse(strFromU8(files['settings.json']));expect(settings.artworkX).toBe(10);expect(settings.artworkY).toBe(20);}
 });
 it('preserves grouped artwork colors and printable layouts after repositioning',async()=>{
  const s=state(),base=s.content[0];s.content=[bundle([base,{...base,id:'detail',name:'Detail',width:20,depth:20,height:3,elevation:10,color:'#f00'}],'art-group','Holder')];s.contentHeight=13;s.mounting!.mode='bosses';s.mounting!.artworkOffset=0;s.artworkX=8;s.artworkY=14;
  const r=buildDisplayFrame(s,'group-position',runtime);expect(r.mountedContent[0].groupedShapes?.map(p=>p.color)).toEqual(['#00f','#f00']);
  const print=r.printParts.find(p=>p.id.includes('-mounted-art-'))!,body=solid(print);try{expect(body.boundingBox().min[1]).toBeCloseTo(0,4);expect(body.boundingBox().min[0]+body.boundingBox().max[0]).toBeCloseTo(0,4);expect(body.boundingBox().min[2]+body.boundingBox().max[2]).toBeCloseTo(0,4);}finally{body.delete();}
  expect((await displayFrameProject(s,r,'h2d')).length).toBeGreaterThan(100);
 });
 it('keeps existing projects centered and rejects out-of-bounds placement',()=>{
  const s=state();expect(artworkPositionLimits(s)).toEqual({x:40,y:50});expect(()=>validateDisplayFrame(s)).not.toThrow();
  for(const position of [{artworkX:41},{artworkY:51},{artworkX:NaN}])expect(()=>validateDisplayFrame({...s,...position})).toThrow(/Artwork position/);
  s.mounting!.mode='tabs';expect(artworkPositionLimits(s).x).toBeLessThan(40);
 });
});
