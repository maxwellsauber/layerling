import {beforeAll,describe,it,expect} from 'vitest';
import module,{type ManifoldToplevel} from 'manifold-3d';
import {displayFrameForSelection,frameMounting,DEFAULT_FRAME_MOUNTING} from '@/lib/displayFrame/model';
import {buildDisplayFrame} from '@/lib/displayFrame/geometry';
import {displayFrameArchive} from '@/lib/displayFrame/exports';
import {meshForShape,setManifoldAssetBase} from '@/lib/editorMeshCore';
import {bundle} from '@/lib/terrain/manufacturing';
import type {WorkplaneShape} from '@/types/layerling';
import {unzipSync,strFromU8} from 'fflate';
let runtime:ManifoldToplevel;
beforeAll(async()=>{runtime=await module();runtime.setup();setManifoldAssetBase(new URL('../../node_modules/manifold-3d/',import.meta.url).href);});
function state(mode:'bosses'|'tabs'|'pocket'){
 const art:WorkplaneShape={id:'art',name:'Artwork',kind:'box',color:'#f00',x:0,z:0,elevation:0,width:80,depth:100,height:2,size:100,rotation:0};
 const s=displayFrameForSelection([art],{min:{x:-40,y:0,z:-50},max:{x:40,y:2,z:50}});s.mounting={...DEFAULT_FRAME_MOUNTING,mode,fastener:'purchased',bossDiameter:10,bossHeight:4,screwDiameter:3,tabWidth:8,threadPitch:1};s.margin=12;s.width=104;s.depth=124;return s;
}
function solid(p:WorkplaneShape){const mesh=meshForShape(p),m=new runtime.Mesh({numProp:3,vertProperties:new Float32Array(mesh.vertices.flat()),triVerts:new Uint32Array(mesh.faces.flat())});m.merge();return new runtime.Manifold(m);}
function cylinder(x:number,y:number,z:number,r:number,h:number){const a=runtime.Manifold.cylinder(h,r,r,32),b=a.rotate([-90,0,0]),c=b.translate([x,y,z]);a.delete();b.delete();return c;}
describe('Display Frame artwork attachment',()=>{
 it('cuts a clearanced circular glue pocket, seats the artwork and exports its blind recess',async()=>{
  const s=state('pocket');s.content[0]={...s.content[0],kind:'cylinder',width:60,depth:60};s.contentWidth=60;s.contentDepth=60;s.mounting!.pocketDepth=.6;s.mounting!.pocketClearance=.25;
  const r=buildDisplayFrame(s,'pocket',runtime),board=solid(r.backing),art=solid(r.mountedContent[0]),top=r.kit.dimensions.mapElevation+s.boardThickness;
  try{
   expect(art.boundingBox().min[1]).toBeCloseTo(top-.6,4);expect(r.screws).toHaveLength(0);expect(r.mountHoles).toHaveLength(0);
   const overlap=art.intersect(board);try{expect(overlap.volume()).toBeLessThan(.001);}finally{overlap.delete();}
   // Bottom is continuous, recess follows the circle, surrounding corners stay solid.
   for(const [x,z,y,filled]of [[0,0,top-.9,true],[0,0,top-.3,false],[30.1,0,top-.3,false],[31,0,top-.3,true],[27,27,top-.3,true]] as const){
    const probe=cylinder(x,y,z,.04,.1),intersection=board.intersect(probe);try{expect(intersection.volume()>.0001).toBe(filled);}finally{probe.delete();intersection.delete();}
   }
   const pieces=board.decompose();try{expect(pieces).toHaveLength(1);}finally{pieces.forEach(p=>p.delete());}
  }finally{board.delete();art.delete();}
  const files=unzipSync(await displayFrameArchive(s,r));expect(files['backing-board.svg']).toBeUndefined();expect(strFromU8(files['mounting.txt'])).toContain('clearance 0.25 mm per side');expect(JSON.parse(strFromU8(files['settings.json'])).mounting.pocketDepth).toBe(.6);
 });
 it('rejects through pockets and pockets without edge clearance',()=>{
  const s=state('pocket');s.mounting!.pocketDepth=2.5;expect(()=>buildDisplayFrame(s,'deep',runtime)).toThrow(/0.8 mm/);
  s.mounting!.pocketDepth=.6;s.width=80;s.depth=100;expect(()=>buildDisplayFrame(s,'edge',runtime)).toThrow(/margin/);
 });
 it('adds four integral bosses, registered backing holes and blind pilots',()=>{
  const s=state('bosses'),r=buildDisplayFrame(s,'boss-frame',runtime),art=solid(r.mountedContent[0]),board=solid(r.backing),top=r.kit.dimensions.mapElevation+s.boardThickness,m=frameMounting(s);
  expect(r.mountHoles).toHaveLength(4);expect(r.mountedContent[0].height).toBeCloseTo(6);expect(s.content[0].height).toBe(2);
  const pieces=art.decompose();try{expect(pieces).toHaveLength(1);for(const [x,z]of r.mountHoles){
   for(const [y,h,radius,host,expected]of [[r.backing.elevation!+.1,2.8,1.4,board,false],[top+.1,3,1.1,art,false],[top+3.3,.5,1,art,true]] as const){const probe=cylinder(x,y,z,radius,h),overlap=host.intersect(probe);try{expect(overlap.volume()>.01).toBe(expected);}finally{probe.delete();overlap.delete();}}
  }}finally{pieces.forEach(p=>p.delete());art.delete();board.delete();}
 });
 it('keeps rear screw heads clear of the easel hinge mounts',()=>{
  const s=state('bosses');s.stand=true;const r=buildDisplayFrame(s,'easel-bosses',runtime),board=solid(r.backing);
  try{for(const [x,z]of r.mountHoles){const head=cylinder(x,r.kit.dimensions.mapElevation-2.6,z,3,2.5),overlap=board.intersect(head);try{expect(overlap.volume()).toBeLessThan(.001);}finally{head.delete();overlap.delete();}}}finally{board.delete();}
 });
 it('preserves separate material parts when the artwork has a continuous base',async()=>{
  const s=state('bosses'),base=s.content[0],detail={...base,id:'detail',name:'Blue detail',width:10,depth:10,height:3,elevation:2,color:'#00f'};s.content=[bundle([base,detail],'art-group','Multicolor art')];s.contentHeight=5;
  const r=buildDisplayFrame(s,'color-bosses',runtime);expect(r.mountedContent[0].groupedShapes?.map(p=>p.color)).toEqual(['#f00','#00f']);
  const print=r.printParts.find(p=>p.id.includes('-mounted-art-'))!,printed=solid(print);try{expect(printed.boundingBox().min[1]).toBeCloseTo(0,4);}finally{printed.delete();}
  const kit=unzipSync(await displayFrameArchive(s,r)),file=unzipSync(kit['mounted-artwork-1.3mf']);expect(strFromU8(file['3D/3dmodel.model'])).toContain('Blue detail');
 });
 it('generates four screw-held tabs with real edge overlap and no artwork collision',()=>{
  const s=state('tabs'),r=buildDisplayFrame(s,'tabs',runtime),art=solid(r.mountedContent[0]),board=solid(r.backing);
  expect(r.mountParts).toHaveLength(4);expect(r.mountedContent[0].kind).toBe('box');
  for(const p of r.mountParts){const tab=solid(p),overlap=tab.intersect(art),postOverlap=tab.intersect(board),pieces=tab.decompose();try{expect(tab.status()).toBe('NoError');expect(pieces).toHaveLength(1);expect(overlap.volume()).toBeLessThan(.001);expect(postOverlap.volume()).toBeLessThan(.001);}finally{[tab,overlap,postOverlap,...pieces].forEach(m=>m.delete());}}
  art.delete();board.delete();
 });
 it('rejects insufficient margins and unsupported underside contact',()=>{const s=state('tabs');s.width=82;expect(()=>buildDisplayFrame(s,'bad-tabs',runtime)).toThrow(/margin/);const b=state('bosses');b.content[0].kind='sphere';expect(()=>buildDisplayFrame(b,'bad-bosses',runtime)).toThrow(/underside/);});
 it('exports modified artwork, registered screw holes and mounting instructions',async()=>{
  const s=state('bosses'),r=buildDisplayFrame(s,'export-mount',runtime),files=unzipSync(await displayFrameArchive(s,r));
  expect(Object.keys(files).some(n=>n.includes('mounting-bosses.stl'))).toBe(true);expect(strFromU8(files['backing-board.svg']).match(/<path /g)).toHaveLength(5);expect(strFromU8(files['mounting.txt'])).toContain('closed roof 0.8 mm');
  s.mounting!.mode='tabs';const tabs=unzipSync(await displayFrameArchive(s,buildDisplayFrame(s,'export-tabs',runtime)));expect(tabs['backing-board.svg']).toBeUndefined();expect(Object.keys(tabs).filter(n=>/Retaining-tab-\d.stl/.test(n))).toHaveLength(4);
 });
});
