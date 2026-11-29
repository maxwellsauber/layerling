import {beforeAll,describe,it,expect} from 'vitest';
import module,{type ManifoldToplevel} from 'manifold-3d';
import {displayFrameForSelection,frameMounting} from '@/lib/displayFrame/model';
import {buildDisplayFrame} from '@/lib/displayFrame/geometry';
import {displayFrameArchive} from '@/lib/displayFrame/exports';
import {meshForShape,setManifoldAssetBase} from '@/lib/editorMeshCore';
import {threadSettings} from '@/lib/threadGeometry';
import type {WorkplaneShape} from '@/types/layerling';
import {unzipSync,strFromU8} from 'fflate';
let runtime:ManifoldToplevel;
beforeAll(async()=>{runtime=await module();runtime.setup();setManifoldAssetBase(new URL('../../node_modules/manifold-3d/',import.meta.url).href);});
function state(mode:'bosses'|'tabs'){
 const art:WorkplaneShape={id:'art',name:'Artwork',kind:'box',color:'#f00',x:0,z:0,elevation:0,width:80,depth:100,height:2,size:100,rotation:0};
 const s=displayFrameForSelection([art],{min:{x:-40,y:0,z:-50},max:{x:40,y:2,z:50}});s.mounting!.mode=mode;s.margin=20;s.width=120;s.depth=140;return s;
}
function solid(p:WorkplaneShape){const mesh=meshForShape(p),m=new runtime.Mesh({numProp:3,vertProperties:new Float32Array(mesh.vertices.flat()),triVerts:new Uint32Array(mesh.faces.flat())});m.merge();return new runtime.Manifold(m);}
describe('native printable coarse frame fasteners',()=>{
 for(const mode of ['bosses','tabs'] as const)it(`generates native screws and matching blind ${mode} threads without interference`,()=>{
  const s=state(mode),r=buildDisplayFrame(s,`${mode}-threaded`,runtime),board=solid(r.backing),art=solid(r.mountedContent[0]);
  expect(r.screws).toHaveLength(4);
  try{for(const screw of r.screws){expect(screw.kind).toBe('thread');const settings=threadSettings(screw);expect(settings.diameter).toBe(6);expect(settings.pitch).toBe(1.5);expect(settings.flankAngle).toBe(90);expect(settings.profile).toBe('custom');
   const male=solid(screw),parts=male.decompose();try{expect(male.status()).toBe('NoError');expect(parts).toHaveLength(1);for(const other of [board,art,...r.mountParts.map(solid)]){const collision=male.intersect(other);try{expect(collision.volume(),`${mode}: ${screw.name}`).toBeLessThan(.001);}finally{collision.delete();if(other!==board&&other!==art)other.delete();}}}finally{male.delete();parts.forEach(m=>m.delete());}
  }}finally{board.delete();art.delete();}
  for(const p of r.printParts.filter(p=>p.kind==='thread')){expect(p.elevation).toBe(0);expect(p.rotationX??0).toBe(0);}
 });
 for(const offset of [0,2,8])it(`supports ${offset} mm artwork offset with internal threads and matched rear screws`,async()=>{
  const s=state('bosses');s.content[0].height=10;s.contentHeight=10;s.mounting!.artworkOffset=offset;
  const r=buildDisplayFrame(s,'offset',runtime),art=solid(r.mountedContent[0]),board=solid(r.backing),boardTop=r.kit.dimensions.mapElevation+s.boardThickness;
  try{
   expect(art.boundingBox().min[1]).toBeCloseTo(boardTop,4);expect(art.boundingBox().max[1]).toBeCloseTo(boardTop+offset+10,4);
   expect(r.mountHoles).toHaveLength(4);expect(r.screws).toHaveLength(4);
   for(const screw of r.screws){const male=solid(screw);try{for(const host of [art,board]){const overlap=host.intersect(male);try{expect(overlap.volume()).toBeLessThan(.001);}finally{overlap.delete();}}}finally{male.delete();}}
   const parts=art.decompose();try{expect(parts).toHaveLength(1);}finally{parts.forEach(p=>p.delete());}
   const print=r.printParts.find(p=>p.id.includes('-mounted-art-'))!,m=solid(print);try{expect(m.boundingBox().min[1]).toBeCloseTo(0,4);}finally{m.delete();}
  }finally{art.delete();board.delete();}
  if(offset===0){const files=unzipSync(await displayFrameArchive(s,r));expect(strFromU8(files['mounting.txt'])).toContain('offset 0 mm');}
 });
 it('rejects direct mounts that would break through thin artwork',()=>{
  const s=state('bosses');s.mounting!.artworkOffset=0;expect(()=>buildDisplayFrame(s,'thin',runtime)).toThrow(/underside material and depth/);
 });
 it('leaves 0.4 mm bottom clearance and a closed roof in the boss',()=>{
  const s=state('bosses'),r=buildDisplayFrame(s,'depth-matched',runtime),screw=r.screws[0],m=frameMounting(s),floor=r.kit.dimensions.mapElevation+s.boardThickness+m.bossHeight-.8;
  expect(floor-(screw.elevation!+screw.height)).toBeCloseTo(.4);expect(screw.height-screw.threadHeadHeight!).toBeCloseTo(9.8);
 });
 it('exports all screws as STLs, a dedicated 3MF plate and exact thread dimensions',async()=>{
  const s=state('tabs'),r=buildDisplayFrame(s,'download',runtime),files=unzipSync(await displayFrameArchive(s,r));
  expect(Object.keys(files).filter(n=>n.endsWith('.stl')&&n.includes('Printed-screw'))).toHaveLength(4);expect(files['screws-plate-1.3mf']).toBeDefined();
  const data=JSON.parse(strFromU8(files['fasteners.json']));expect(data).toHaveLength(4);expect(data[0].pitch).toBe(1.5);expect(data[0].diameter).toBe(6);expect(strFromU8(files['mounting.txt'])).toContain('custom printed threads');
 });
 it('keeps existing purchased-screw projects compatible and rejects insufficient engagement',()=>{
  const old=state('bosses');const {fastener,...mounting}=old.mounting!;void fastener;old.mounting=mounting as typeof old.mounting;expect(frameMounting(old).fastener).toBe('purchased');
  const s=state('bosses');s.mounting!.bossHeight=3;expect(()=>buildDisplayFrame(s,'shallow',runtime)).toThrow(/depth/);
 });
});
