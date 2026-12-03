// @vitest-environment jsdom
import {beforeAll,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {buildShadowbox} from '@/lib/shadowbox/geometry';
import {defaultShadowbox,validateShadowbox} from '@/lib/shadowbox/model';
import {defaultShadowboxTexture,SHADOWBOX_TEXTURE_PATTERNS} from '@/lib/shadowbox/textureSettings';
import {meshForShape} from '@/lib/editorMeshCore';
import type {WorkplaneShape} from '@/types/layerling';
let runtime:ManifoldToplevel;let plainVolumes:number[];
beforeAll(async()=>{runtime=await manifoldModule();runtime.setup();plainVolumes=buildShadowbox(base(),'baseline',runtime).parts.map(p=>{const s=solid(p);try{return s.volume();}finally{s.delete();}});});
function solid(p:WorkplaneShape){const mesh=meshForShape(p),data=new runtime.Mesh({numProp:3,vertProperties:new Float32Array(mesh.vertices.flat()),triVerts:new Uint32Array(mesh.faces.flat())});data.merge();return new runtime.Manifold(data);}
function outsideVolume(solid:ReturnType<typeof runtime.Manifold.cube>,from:number,to:number){const box=runtime.Manifold.cube([200,to-from,200]),region=box.translate([-100,from,-100]),cut=solid.intersect(region);try{return cut.volume();}finally{cut.delete();region.delete();box.delete();}}
function sameGeometry(a:WorkplaneShape,b:WorkplaneShape){const x=solid(a),y=solid(b),d=x.subtract(y),e=y.subtract(x);try{expect(d.volume()).toBeLessThan(.05);expect(e.volume()).toBeLessThan(.05);}finally{[x,y,d,e].forEach(p=>p.delete());}}
const base=()=>({...defaultShadowbox(),preset:'rounded-rectangle' as const,width:60,height:50,depth:25});
it('textures only the outside while leaving complete native lid zones and interior unchanged',()=>{
 const s=base(),plain=buildShadowbox(s,'plain',runtime),textured=buildShadowbox({...s,wallTexture:{...defaultShadowboxTexture(),enabled:true,pattern:'grooves',spacing:6}},'textured',runtime);
 const a=solid(plain.parts[0]),b=solid(textured.parts[0]),delta=a.subtract(b),added=b.subtract(a);
 try{
  expect(b.status()).toBe('NoError');expect(delta.volume()).toBeGreaterThan(1);expect(added.volume()).toBeLessThan(.05);
  expect(outsideVolume(delta,-1,s.rear.depth+1.9)).toBeLessThan(.05);expect(outsideVolume(delta,s.depth-s.front.depth-1.9,s.depth+1)).toBeLessThan(.05);
  // Both receiving fits and the separately printed clips/bezels stay identical.
  sameGeometry(textured.parts[1],plain.parts[1]);sameGeometry(textured.parts[2],plain.parts[2]);
  expect(textured.cutProfiles).toEqual(plain.cutProfiles);
  for(const p of textured.parts.slice(1).concat(textured.acrylic)){const other=solid(p),overlap=b.intersect(other);try{expect(overlap.volume()).toBeLessThan(.05);}finally{other.delete();overlap.delete();}}
 }finally{a.delete();b.delete();delta.delete();added.delete();}
},60_000);
it('textures only the rear face and preserves the insertion lip and body',()=>{
 const s=base(),plain=buildShadowbox(s,'plain',runtime),textured=buildShadowbox({...s,rearTexture:{...defaultShadowboxTexture(),enabled:true,pattern:'grooves',spacing:6}},'textured',runtime);
 const a=solid(plain.parts[2]),b=solid(textured.parts[2]),delta=a.subtract(b);
 try{expect(b.status()).toBe('NoError');expect(delta.volume()).toBeGreaterThan(1);expect(outsideVolume(delta,-20,-.4)).toBeLessThan(.05);expect(textured.parts[0].importedMesh).toEqual(plain.parts[0].importedMesh);}
 finally{a.delete();b.delete();delta.delete();}
},60_000);
it('rejects engraving that compromises material and supports absent texture settings in saved boxes',()=>{
 expect(()=>validateShadowbox(base())).not.toThrow();expect(()=>validateShadowbox({...base(),wall:1.6,wallTexture:{...defaultShadowboxTexture(),enabled:true,depth:.8}})).toThrow(/75%/);
});

for(const pattern of SHADOWBOX_TEXTURE_PATTERNS)it(`uses native ${pattern} on both exterior scopes`,()=>{
 const texture={...defaultShadowboxTexture(),enabled:true,pattern,depth:.2,spacing:8};
 const result=buildShadowbox({...base(),wallTexture:texture,rearTexture:texture},'pattern-'+pattern,runtime);
 expect(result.parts).toHaveLength(3);for(const [i,part] of result.parts.entries()){const body=solid(part);try{expect(body.status()).toBe('NoError');expect(body.volume()).toBeGreaterThan(0);if(i!==1)expect(plainVolumes[i]-body.volume(),`${pattern} part ${i} must have visible relief`).toBeGreaterThan(.1);}finally{body.delete();}}
},60_000);
it('supports raised relief on the wall and rear without losing their native interfaces',()=>{
 const state=base(),plain=buildShadowbox(state,'plain-raised',runtime),texture={...defaultShadowboxTexture(),enabled:true,pattern:'grooves' as const,direction:'outward' as const};
 const result=buildShadowbox({...state,wallTexture:texture,rearTexture:texture},'raised',runtime);
 for(const i of [0,2]){const a=solid(plain.parts[i]),b=solid(result.parts[i]),extra=b.subtract(a);try{expect(extra.volume()).toBeGreaterThan(1);expect(b.status()).toBe('NoError');}finally{a.delete();b.delete();extra.delete();}}
 sameGeometry(plain.parts[1],result.parts[1]);expect(result.cutProfiles).toEqual(plain.cutProfiles);
},60_000);
it('handles concave silhouettes and lighting cutouts with exterior relief',()=>{
 const result=buildShadowbox({...defaultShadowbox(),wallTexture:{...defaultShadowboxTexture(),enabled:true,pattern:'grooves',spacing:8,direction:'outward'},ledChannel:true,cableDiameter:4},'concave',runtime);
 expect(result.parts).toHaveLength(3);expect(result.counts.front).toBeGreaterThan(0);
},60_000);

for(const preset of ['rounded-rectangle','heart','star'] as const)for(const pattern of ['knurl','grooves','honeycomb'] as const)it(`rear ${pattern} with ${preset} keyhole`,()=>{
 const state={...defaultShadowbox(),preset,hanger:true,backThickness:4.3},plain=buildShadowbox(state,'plain-key',runtime),textured=buildShadowbox({...state,rearTexture:{...defaultShadowboxTexture(),enabled:true,pattern}},'textured-key',runtime);
 const a=solid(plain.parts[2]),b=solid(textured.parts[2]),difference=a.subtract(b);
 try{expect(b.status()).toBe('NoError');expect(difference.volume()).toBeGreaterThan(1);expect(outsideVolume(difference,-20,-.4)).toBeLessThan(.05);}
 finally{a.delete();b.delete();difference.delete();}
},60_000);

it('places a textured rear keyhole on a complex silhouette whose safe mounting region splits',()=>{
 const xy=[[0,0],[20,0],[20,9],[30,9],[30,0],[50,0],[50,20],[30,20],[30,11],[20,11],[20,20],[0,20]];
 const state={...defaultShadowbox(),width:120,height:80,outlineMargin:6.9,profile:{name:'Narrow silhouette',points:xy.map(([x,z])=>({x:(x-25)/50,z:(z-10)/20}))},hanger:true,backThickness:3,rearTexture:{...defaultShadowboxTexture(),enabled:true}};
 const result=buildShadowbox(state,'split-keyhole',runtime),without=buildShadowbox({...result.shape.shadowbox!,hanger:false},'split-no-keyhole',runtime);
 expect(result.parts).toHaveLength(3);
 const keyed=solid(result.parts[2]),plain=solid(without.parts[2]);
 try{expect(keyed.status()).toBe('NoError');expect(plain.volume()-keyed.volume()).toBeGreaterThan(10);}finally{keyed.delete();plain.delete();}
},60_000);

it('keeps a continuous display skin above the blind keyhole even with deep engraving',()=>{
 const texture={...defaultShadowboxTexture(),enabled:true,pattern:'knurl' as const,spacing:4,depth:.8};
 const keyed=buildShadowbox({...base(),backThickness:3,hanger:true,rearTexture:texture},'blind-keyed',runtime);
 const actual=keyed.shape.shadowbox!;expect(actual.backThickness).toBe(4.8);
 const blank=buildShadowbox({...actual,hanger:false},'blind-reference',runtime);
 const a=solid(blank.parts[2]),b=solid(keyed.parts[2]),hole=a.subtract(b);
 try{expect(hole.volume()).toBeGreaterThan(10);expect(outsideVolume(hole,-1.99,10)).toBeLessThan(.05);expect(b.status()).toBe('NoError');}
 finally{a.delete();b.delete();hole.delete();}
},60_000);
