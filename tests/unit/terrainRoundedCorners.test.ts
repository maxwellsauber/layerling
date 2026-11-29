import {beforeAll,expect,it} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import dem from '../fixtures/terrain/lake-singletary-dem.json';
import {defaultTerrain,normalizeTerrain,unproject,validateSettings,type GeoFeature} from '@/lib/terrain/model';
import {manufacture} from '@/lib/terrain/manufacturing';
import {meshForShape} from '@/lib/editorMeshCore';
import type {WorkplaneShape} from '@/types/layerling';
let runtime:ManifoldToplevel;
beforeAll(async()=>{runtime=await manifoldModule();runtime.setup();});
function state(){const t=defaultTerrain();t.settings.area={...dem.area};t.settings.mode='both';t.settings.width=180;t.settings.depth=120;t.settings.relief=0;t.settings.resolution=9;for(const cfg of Object.values(t.settings.features))cfg.enabled=false;t.source={dem};return t;}
function solid(s:WorkplaneShape){const mesh=meshForShape(s),input=new runtime.Mesh({numProp:3,vertProperties:new Float32Array(mesh.vertices.flat()),triVerts:new Uint32Array(mesh.faces.flat())});input.merge();return new runtime.Manifold(input);}
it('rounds bed-contact corners into a closed solid without changing the physical bounding dimensions',()=>{
 const t=state();t.settings.cornerRadius=3;const r=manufacture(t,'round-plain',runtime),s=solid(r.printable!),zUp=s.rotate([90,0,0]),base=zUp.slice(.1);
 try{expect(s.status()).toBe('NoError');expect(r.printable!.width).toBeCloseTo(180);expect(r.printable!.depth).toBeCloseTo(120);expect(r.printable!.elevation).toBe(0);expect(base.area()).toBeCloseTo(180*120-(4-Math.PI)*9,0);expect(s.volume()).toBeCloseTo(base.area()*3,1);}finally{base.delete();zUp.delete();s.delete();}
 const only=solid(r.terrainOnly!);try{expect(only.volume()).toBeGreaterThan(0);expect(only.status()).toBe('NoError');}finally{only.delete();}
});
it.each([false,true])('keeps nonflat real DEM terrain watertight with stepped=%s',stepped=>{
 const t=state();t.settings.mode='print';t.settings.relief=21;t.settings.resolution=33;t.settings.cornerRadius=6;t.settings.stepped=stepped;
 const r=manufacture(t,'round-relief-'+stepped,runtime),m=solid(r.printable!);try{expect(m.status()).toBe('NoError');expect(m.volume()).toBeGreaterThan(0);expect(r.printable!.height).toBeCloseTo(24,2);}finally{m.delete();}
});
it('rounds the outer mounting rim and leaves cached laser layers and source data unchanged',()=>{
 const t=state();t.settings.frame.enabled=true;const source=t.source,first=manufacture(t,'round-rim',runtime);t.settings.cornerRadius=3;
 const rounded=manufacture(t,'round-rim',runtime),s=solid(rounded.printable!),zUp=s.rotate([90,0,0]),base=zUp.slice(.1);
 try{expect(rounded.printable!.width).toBeCloseTo(188);expect(rounded.printable!.depth).toBeCloseTo(128);expect(base.area()).toBeCloseTo(188*128-(4-Math.PI)*9,0);expect(s.status()).toBe('NoError');}finally{base.delete();zUp.delete();s.delete();}
 expect(rounded.parts).toBe(first.parts);expect(t.source).toBe(source);
});
it.each(['buildings','roads','water'] as const)('clips separate %s colour geometry to the same rounded boundary',category=>{
 const t=state();t.settings.mode='print';t.settings.cornerRadius=6;t.settings.features[category].enabled=true;
 const local: [number,number][] = category==='roads'?[[80,59],[92,59]]:[[84,54],[90,54],[90,60],[84,60],[84,54]];
 const geometry=local.map(([x,y])=>unproject(x*t.settings.area.width/t.settings.width,y*t.settings.area.depth/t.settings.depth,t.settings.area));
 const feature:GeoFeature={id:'edge/'+category,category,polygon:category!=='roads',geometry:[geometry],tags:category==='buildings'?{building:'yes',height:'8'}:category==='water'?{natural:'water',water:'pond'}:{highway:'residential'}};
 t.source!.features=[feature];const r=manufacture(t,'round-'+category,runtime),group=r.patch.groupedShapes!.find(s=>s.name==='3D Print')!,part=group.groupedShapes!.find(s=>s.name===category[0].toUpperCase()+category.slice(1));
 expect(part).toBeDefined();const mesh=meshForShape(part!);expect(mesh.vertices.length).toBeGreaterThan(0);
 for(const [x,,z]of mesh.vertices){const qx=Math.max(Math.abs(x)-84,0),qz=Math.max(Math.abs(z)-54,0);expect(Math.hypot(qx,qz)).toBeLessThanOrEqual(6.001);}
 const m=solid(part!);try{expect(m.status()).toBe('NoError');expect(m.volume()).toBeGreaterThan(0);}finally{m.delete();}
});
it('keeps legacy projects square and validates the radius',()=>{
 const t=state();delete (t.settings as Partial<typeof t.settings>).cornerRadius;expect(normalizeTerrain(t).settings.cornerRadius).toBe(0);
 t.settings.cornerRadius=-1;expect(()=>validateSettings(t.settings)).toThrow(/Corner radius/);t.settings.cornerRadius=60;expect(()=>validateSettings(t.settings)).toThrow(/Corner radius/);
 t.settings.cornerRadius=3;expect(normalizeTerrain(JSON.parse(JSON.stringify(t))).settings.cornerRadius).toBe(3);
});
