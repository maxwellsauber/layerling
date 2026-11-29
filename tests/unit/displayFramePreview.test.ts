import {beforeAll,describe,it,expect} from 'vitest';
import module,{type ManifoldToplevel} from 'manifold-3d';
import {defaultDisplayFrame,displayFrameForSelection,displayFrameKey} from '@/lib/displayFrame/model';
import {buildDisplayFrame} from '@/lib/displayFrame/geometry';
import {displayFramePreview,displayFrameAssemblyPose} from '@/lib/displayFrame/preview';
import {displayFrameArchive} from '@/lib/displayFrame/exports';
import {setManifoldAssetBase} from '@/lib/editorMeshCore';
import type {WorkplaneShape} from '@/types/layerling';
import {unzipSync} from 'fflate';
let runtime:ManifoldToplevel;
beforeAll(async()=>{runtime=await module();runtime.setup();setManifoldAssetBase(new URL('../../node_modules/manifold-3d/',import.meta.url).href);});
function state(){const s=displayFrameForSelection([{id:'art',name:'Artwork',kind:'box',color:'#f00',x:0,z:0,elevation:0,width:80,depth:100,height:2,size:100,rotation:0}],{min:{x:-40,y:0,z:-50},max:{x:40,y:2,z:50}});s.mounting!.mode='bosses';s.showLooseScrews=false;s.stand=true;return s;}
function setView(p:WorkplaneShape,exploded:boolean,showLooseScrews=false){return displayFramePreview({...p,displayFrame:{...p.displayFrame!,exploded,showLooseScrews}});}
describe('Display Frame inspection views',()=>{
 it('explodes rails, artwork, acrylic, clips and easel without changing mesh data',()=>{
  const base=buildDisplayFrame(state(),'preview',runtime).shape,view=setView(base,true);
  expect(view.width).toBeGreaterThan(base.width);expect(view.height).toBeGreaterThan(base.height);
  for(let i=0;i<base.groupedShapes!.length;i++)expect(view.groupedShapes![i].importedMesh).toBe(base.groupedShapes![i].importedMesh);
  expect(view.groupedShapes!.find(p=>p.name.startsWith('Acrylic'))!.elevation).toBeGreaterThan(base.groupedShapes!.find(p=>p.name.startsWith('Acrylic'))!.elevation!);
  expect(displayFrameKey(view.displayFrame!)).toBe(displayFrameKey(base.displayFrame!));
 });
 it('lays the actual screws head-down beside the frame and restores their installed orientations',()=>{
  const base=buildDisplayFrame(state(),'screw-view',runtime).shape,view=setView(base,false,true),screws=view.groupedShapes!.filter(p=>p.kind==='thread');
  expect(screws).toHaveLength(4);for(const p of screws){expect(p.elevation).toBe(0);expect(p.rotationX).toBe(0);expect(Math.abs(p.x)).toBeGreaterThan(base.width/2);}
  expect(view.groupedShapes!.length).toBe(base.groupedShapes!.length);
  const restored=setView(view,false,false);for(let i=0;i<base.groupedShapes!.length;i++){expect(restored.groupedShapes![i].x).toBeCloseTo(base.groupedShapes![i].x,8);expect(restored.groupedShapes![i].z).toBeCloseTo(base.groupedShapes![i].z,8);expect(restored.groupedShapes![i].rotationX).toBe(base.groupedShapes![i].rotationX);}
 });
 it('toggles repeatedly without drift and preserves a rotated frame anchor',()=>{
  const original={...buildDisplayFrame(state(),'rotated',runtime).shape,x:31,z:-22,elevation:17,rotation:33,rotationX:24,rotationZ:-15};let p:WorkplaneShape=original;
  for(let i=0;i<8;i++){p=setView(p,true,true);const anchor=displayFrameAssemblyPose(p);expect(anchor.x).toBeCloseTo(original.x,7);expect(anchor.z).toBeCloseTo(original.z,7);expect(anchor.elevation).toBeCloseTo(original.elevation!,7);p=setView(p,false,false);}
  expect(p.x).toBeCloseTo(original.x,7);expect(p.z).toBeCloseTo(original.z,7);expect(p.elevation).toBeCloseTo(original.elevation!,7);expect(p.height).toBeCloseTo(original.height,7);
 });
 it('keeps manufacturing parts and export files independent of inspection layout',async()=>{
  const s=state(),a=buildDisplayFrame(s,'same-frame',runtime);s.exploded=true;s.showLooseScrews=true;const b=buildDisplayFrame(s,'same-frame',runtime);
  expect(b.printParts).toEqual(a.printParts);const filesA=unzipSync(await displayFrameArchive(s,a)),filesB=unzipSync(await displayFrameArchive(s,b));
  for(const name of Object.keys(filesA).filter(n=>n.endsWith('.stl')||n.endsWith('.svg')||n.endsWith('.dxf')))expect(filesB[name]).toEqual(filesA[name]);
 });
 it('defaults to visible workplane screws for new frames',()=>{expect(defaultDisplayFrame().showLooseScrews).toBe(true);});
});
