// @vitest-environment jsdom
import {beforeAll,describe,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {defaultShadowbox,validateShadowbox,SHADOWBOX_PRESETS} from '@/lib/shadowbox/model';
import {buildShadowbox} from '@/lib/shadowbox/geometry';
import {meshForShape} from '@/lib/editorMeshCore';
import type {WorkplaneShape} from '@/types/layerling';
let runtime:ManifoldToplevel;
beforeAll(async()=>{runtime=await manifoldModule();runtime.setup();});
function solid(p:WorkplaneShape){const m=meshForShape(p),mesh=new runtime.Mesh({numProp:3,vertProperties:new Float32Array(m.vertices.flat()),triVerts:new Uint32Array(m.faces.flat())});mesh.merge();return new runtime.Manifold(mesh);}
describe('native SVG Shadowbox production assembly',()=>{
 for(const preset of SHADOWBOX_PRESETS)it(`builds ${preset} with native front and rear catches`,()=>{
  const s={...defaultShadowbox(),preset},r=buildShadowbox(s,'shadow',runtime);
  expect(r.parts).toHaveLength(3);expect(r.acrylic).toHaveLength(1);expect(r.counts.front).toBeGreaterThan(0);expect(r.counts.rear).toBeGreaterThan(0);
  const parts=[...r.parts,...r.acrylic].map(solid);
  try{for(const p of parts){expect(p.status()).toBe('NoError');const pieces=p.decompose();expect(pieces).toHaveLength(1);pieces.forEach(p=>p.delete());}
   for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++){const overlap=parts[i].intersect(parts[j]);try{expect(overlap.volume(),`${preset} parts ${i}/${j}`).toBeLessThan(.02);}finally{overlap.delete();}}
   expect(r.printParts.every(p=>p.elevation===0)).toBe(true);
  }finally{parts.forEach(p=>p.delete());}
 },30_000);
 it('rejects shallow boxes and unsupported face-up bezels without changing their fit',()=>{
  const s=defaultShadowbox();expect(()=>validateShadowbox({...s,depth:12})).toThrow();expect(()=>validateShadowbox({...s,bezelThickness:1})).toThrow(/Face-up/);
 });
});

describe('shadowbox variants and fit',()=>{
 const configurations=[
  ...['flat','chamfered','rounded','stepped','raised-rim','recessed-window'].map(style=>({style})),
  {doubleSided:true},{backType:'cap'},{layers:[10,16]},{ledChannel:true,cableDiameter:4},
  {hanger:true,backThickness:3},{front:{depth:5,wall:1.8,gap:.3,bumps:true,bumpHeight:.5,maxBumps:3}},
 ] as Partial<ReturnType<typeof defaultShadowbox>>[];
 for(const [index,patch]of configurations.entries())it(`valid, collision-free production variant ${index}`,()=>{
  const result=buildShadowbox({...defaultShadowbox(),...patch},'variant',runtime),parts=[...result.parts,...result.acrylic].map(solid);
  try{for(const p of parts){expect(p.status()).toBe('NoError');expect(p.volume()).toBeGreaterThan(0);}
   for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++){const overlap=parts[i].intersect(parts[j]);try{expect(overlap.volume(),`variant ${index} parts ${i}/${j}`).toBeLessThan(.02);}finally{overlap.delete();}}
  }finally{parts.forEach(p=>p.delete());}
 },30_000);
 it('rejects a self-intersecting imported outline',()=>{expect(()=>validateShadowbox({...defaultShadowbox(),profile:{name:'bad',points:[{x:0,z:0},{x:1,z:1},{x:0,z:1},{x:1,z:0}]}})).toThrow(/outline/);});
});

it('exports millimeter acrylic cuts separately from H2D printed parts',async()=>{
 const {shadowboxArchive}=await import('@/lib/shadowbox/exports');
 const {unzipSync,strFromU8}=await import('fflate');
 const state={...defaultShadowbox(),preset:'rounded-rectangle' as const},result=buildShadowbox(state,'export',runtime);
 const files=unzipSync(await shadowboxArchive(state,result));
 expect(strFromU8(files['acrylic-1.svg'])).toMatch(/width="113.6mm" height="103.6mm"/);
 expect(strFromU8(files['acrylic-1.dxf'])).toContain('$INSUNITS\n70\n4');
 const manifest=JSON.parse(strFromU8(files['manifest.json']));expect(manifest.printed).toHaveLength(3);expect(manifest.acrylic.quantity).toBe(1);
 const project=unzipSync(files['Shadowbox-H2D.3mf']);
 expect(strFromU8(project['Metadata/model_settings.config'])).toContain('Front bezel');
 expect(strFromU8(project['Metadata/model_settings.config'])).not.toContain('Acrylic panel');
 expect(Object.keys(files).filter(n=>n.endsWith('.stl'))).toHaveLength(3);
},30_000);

it('builds the ghost preset in a DOM-free geometry worker',()=>{
 const parser=globalThis.DOMParser;
 try{Object.defineProperty(globalThis,'DOMParser',{value:undefined,configurable:true,writable:true});expect(buildShadowbox({...defaultShadowbox(),preset:'ghost'},'worker-ghost',runtime).parts).toHaveLength(3);}
 finally{Object.defineProperty(globalThis,'DOMParser',{value:parser,configurable:true,writable:true});}
},30_000);

it('honors component visibility in the print preview without removing production parts',async()=>{
 const {shadowboxPreview}=await import('@/lib/shadowbox/geometry');
 const s={...defaultShadowbox(),preset:'rounded-rectangle' as const,view:'print' as const,showBody:false,showAcrylic:false};
 const result=buildShadowbox(s,'visibility',runtime),preview=shadowboxPreview(result,s,'visibility');
 expect(preview.groupedShapes?.filter(p=>p.hidden)).toHaveLength(2);expect(result.printParts).toHaveLength(3);
});

it('does not retain a full-width foil of the original lid plate under the bezel',()=>{
 const state={...defaultShadowbox(),preset:'rounded-rectangle' as const};
 const result=buildShadowbox(state,'foil',runtime),front=solid(result.parts[1]),up=front.rotate([90,0,0]);
 const section=up.slice(state.depth-(state.frontSeating==='flush'?state.bezelThickness:0)+.0005);
 try{const b=section.bounds();expect(b.max[0]-b.min[0]).toBeLessThan(state.width-2*state.wall);expect(section.area()).toBeGreaterThan(0);}
 finally{section.delete();up.delete();front.delete();}
});
