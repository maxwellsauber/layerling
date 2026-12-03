// @vitest-environment jsdom
import {beforeAll,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {buildShadowbox} from '@/lib/shadowbox/geometry';
import {defaultShadowbox,validateShadowbox} from '@/lib/shadowbox/model';
import {DEFAULT_PATTIES,PATTIES_PATTERNS,PATTIES_PRESETS} from '@/lib/pattiesPattern';
import {meshForShape} from '@/lib/editorMeshCore';
import type {WorkplaneShape} from '@/types/layerling';
let r:ManifoldToplevel;beforeAll(async()=>{r=await manifoldModule();r.setup();});
function solid(p:WorkplaneShape){const mesh=meshForShape(p),input=new r.Mesh({numProp:3,vertProperties:new Float32Array(mesh.vertices.flat()),triVerts:new Uint32Array(mesh.faces.flat())});input.merge();return new r.Manifold(input);}
const base=()=>({...defaultShadowbox(),depth:45,layers:[10]});
for(const pattern of PATTIES_PATTERNS)it(`uses native Patties ${pattern} in a retained heart insert`,()=>{
 const settings={...DEFAULT_PATTIES,...PATTIES_PRESETS[pattern],pattern,count:5,rows:4},result=buildShadowbox({...base(),layerOptions:[{mode:'patties',thickness:2,patties:settings}]},'patties',r),insert=result.parts.find(p=>p.name==='Patties insert 1')!;
 expect(insert).toBeDefined();expect(result.acrylic).toHaveLength(1);expect(result.cutProfiles).toHaveLength(1);expect(result.patternCuts).toHaveLength(1);const m=solid(insert),pieces=m.decompose();
 try{expect(m.status()).toBe('NoError');expect(pieces).toHaveLength(1);expect(m.volume()).toBeGreaterThan(10);for(const part of [...result.parts.filter(p=>p!==insert),...result.acrylic]){const other=solid(part),overlap=m.intersect(other);try{expect(overlap.volume(),part.name).toBeLessThan(.03);}finally{other.delete();overlap.delete();}}}finally{pieces.forEach(p=>p.delete());m.delete();}
},30_000);
it('mixes plain acrylic with different-thickness printed layers and matching spacers',()=>{
 const result=buildShadowbox({...base(),layers:[10,16],layerOptions:[null,{mode:'patties',thickness:3,patties:{pattern:'motif',motif:'heart',gap:1.2,count:6}}]},'mixed',r),pattern=solid(result.parts.find(p=>p.name==='Patties insert 2')!);
 try{expect(result.acrylic).toHaveLength(2);expect(result.printParts.some(p=>p.name==='Patties insert 2')).toBe(true);expect(pattern.boundingBox().min[1]).toBeCloseTo(16,3);expect(pattern.boundingBox().max[1]).toBeCloseTo(19,3);}finally{pattern.delete();}
 expect(()=>validateShadowbox({...base(),layers:[10,13],layerOptions:[{mode:'patties',thickness:4},null]})).toThrow(/separated/);
});
it('uses custom Patties motifs and sloping holes without offering an inaccurate laser outline',()=>{
 const result=buildShadowbox({...base(),layerOptions:[{mode:'patties',thickness:2,patties:{pattern:'motif',motif:'custom',motifLoops:[[-.6,-.5,.6,-.5,0,.6]],count:5,gap:1.2,tilt:15}}]},'tilted',r);expect(result.patternCuts).toHaveLength(0);expect(result.parts.some(p=>p.name==='Patties insert 1')).toBe(true);
});
it('exports pattern hole contours separately from acrylic and includes the printed insert',async()=>{
 const {shadowboxArchive}=await import('@/lib/shadowbox/exports'),{unzipSync,strFromU8}=await import('fflate'),state={...base(),layerOptions:[{mode:'patties' as const,thickness:2,patties:{pattern:'motif' as const,motif:'heart' as const}}]},made=buildShadowbox(state,'kit',r),files=unzipSync(await shadowboxArchive(state,made));
 expect(files['pattern-insert-1.svg']).toBeDefined();expect(files['pattern-insert-1.dxf']).toBeDefined();expect(files['acrylic-2.svg']).toBeUndefined();expect((strFromU8(files['pattern-insert-1.svg']).match(/<path/g)??[]).length).toBeGreaterThan(1);
 const manifest=JSON.parse(strFromU8(files['manifest.json']));expect(manifest.acrylic.quantity).toBe(1);expect(manifest.printed.map((p:{name:string})=>p.name)).toContain('Patties insert 1');
});
