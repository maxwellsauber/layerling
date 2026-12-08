// @vitest-environment jsdom
import {beforeAll,describe,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {exportMeshesTo3mfAsync} from '@/lib/threemfExport';
import {meshForShape} from '@/lib/editorMeshCore';
import {strFromU8,unzipSync} from 'fflate';
import {buildCrankKit,defaultCrankKit} from '@/lib/planetary/crankKit';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
import {restoreGroupedChildren} from '@/lib/editorBooleans';
import {boundsForShapes} from '@/lib/editorMeshCore';
import {planetaryExampleProject} from '@/lib/planetary/examples';
import {importLylProject} from '@/lib/lylProject';
import {preparePlanetaryExample} from '@/lib/planetary/insertExample';
import {validatePlanetary,solvePlanetary,planetaryMotion} from '@/lib/planetary/model';
let r:ManifoldToplevel;beforeAll(async()=>{r=await manifoldModule();r.setup();});
describe('complete printable crank kit',()=>{
 it('builds connected native parts, grounded and separated for printing',()=>{
  const kit=buildCrankKit(defaultCrankKit(),r);
  expect(kit).toHaveLength(8);expect(kit[0].groupedShapes).toHaveLength(8);
  for(const p of kit){expect(boundsForShapes([p]).minY).toBeCloseTo(0);if(p.groupedShapes)continue;const b=mountObjectSolid(p,r),pieces=b.decompose();try{expect(b.status()).toBe('NoError');expect(pieces).toHaveLength(1);}finally{pieces.forEach(p=>p.delete());b.delete();}}
  for(let i=0;i<kit.length;i++)for(let j=i+1;j<kit.length;j++){const a=boundsForShapes([kit[i]]),b=boundsForShapes([kit[j]]);expect(a.maxX<=b.minX||b.maxX<=a.minX||a.maxZ<=b.minZ||b.maxZ<=a.minZ).toBe(true);}
 },30_000);
 it('has real assembled running gaps and nonintersecting screw engagement',()=>{
  const kit=buildCrankKit(defaultCrankKit(),r,'assembled'),parts=[...restoreGroupedChildren(kit[0]),...kit.slice(1)],solids=parts.map(p=>mountObjectSolid(p,r));
  try{for(let i=0;i<solids.length;i++)for(let j=i+1;j<solids.length;j++){
   const hit=solids[i].intersect(solids[j]);try{expect(hit.volume(),`${parts[i].name} / ${parts[j].name}`).toBeLessThan(.005);}finally{hit.delete();}
  }}finally{solids.forEach(p=>p.delete());}
 },30_000);
 it('clears the stationary base and cap over a sampled full crank revolution',()=>{
  const state=defaultCrankKit(),q=solvePlanetary(state),kit=buildCrankKit(state,r,'assembled');
  const parts=[...restoreGroupedChildren(kit[0]),...kit.slice(1)],solids=parts.map(p=>mountObjectSolid(p,r));
  try{for(let sample=0;sample<8;sample++){
   const a=sample*Math.PI/4,m=planetaryMotion(q,a),posed=solids.map((body,i)=>{
    if([0,8,11].includes(i))return body.translate([0,0,0]);
    if(i===1||i>=9){return body.rotate([0,-a*180/Math.PI,0]);}
    const phase=(i-2)*2*Math.PI/state.planets,x=q.orbit*Math.cos(phase),z=q.orbit*Math.sin(phase),centered=body.translate([-x,0,-z]),turned=centered.rotate([0,-m.planet*180/Math.PI,0]);
    try{return turned.translate([q.orbit*Math.cos(phase+m.carrier),0,q.orbit*Math.sin(phase+m.carrier)]);}finally{centered.delete();turned.delete();}
   });
   try{for(let i=0;i<posed.length;i++)for(let j=i+1;j<posed.length;j++){
    const a=posed[i].boundingBox(),b=posed[j].boundingBox();if(a.max.some((v,k)=>v<=b.min[k])||b.max.some((v,k)=>v<=a.min[k]))continue;
    const hit=posed[i].intersect(posed[j]);try{expect(hit.volume(),`sample ${sample}: ${parts[i].name} / ${parts[j].name}`).toBeLessThan(.005);}finally{hit.delete();}
   }}finally{posed.forEach(p=>p.delete());}
  }}finally{solids.forEach(p=>p.delete());}
 },30_000);
 it('lets the sleeve rotate while retaining it axially and positively keys the sun',()=>{
  const kit=buildCrankKit(defaultCrankKit(),r,'assembled'),grip=mountObjectSolid(kit[3],r),arm=mountObjectSolid(kit[2],r),cap=mountObjectSolid(kit[5],r),post=mountObjectSolid(kit[1],r),sun=mountObjectSolid(restoreGroupedChildren(kit[0])[0],r),x=65;
  try{
   for(const degrees of [0,17,45,90,180,270]){
    const centered=grip.translate([-x,0,0]),rotated=centered.rotate([0,degrees,0]),moved=rotated.translate([x,0,0]);
    try{for(const neighbor of [arm,cap]){const hit=moved.intersect(neighbor);try{expect(hit.volume()).toBeLessThan(.005);}finally{hit.delete();}}}finally{centered.delete();rotated.delete();moved.delete();}
   }
   for(const [distance,neighbor]of [[-.5,arm],[.5,cap]] as const){const moved=grip.translate([0,distance,0]),hit=moved.intersect(neighbor);try{expect(hit.volume()).toBeGreaterThan(.005);}finally{moved.delete();hit.delete();}}
   const turned=sun.rotate([0,15,0]),hit=turned.intersect(post);try{expect(hit.volume()).toBeGreaterThan(.005);}finally{turned.delete();hit.delete();}
  }finally{grip.delete();arm.delete();cap.delete();post.delete();sun.delete();}
 },30_000);
 it('retains the native threaded fasteners against a straight pull without unscrewing',()=>{
  const kit=buildCrankKit(defaultCrankKit(),r,'assembled');
  for(const [screwIndex,bodyIndex,pull]of [[4,1,1],[5,2,.6],[6,0,1]] as const){
   const screw=mountObjectSolid(kit[screwIndex],r),body=mountObjectSolid(kit[bodyIndex],r),moved=screw.translate([0,pull,0]),hit=moved.intersect(body);
   try{expect(hit.volume()).toBeGreaterThan(.005);}finally{screw.delete();body.delete();moved.delete();hit.delete();}
  }
 },30_000);
 it('round trips and inserts both print and assembly projects',async()=>{
  for(const example of ['full-crank-kit','crank-kit-assembly'] as const){
   const saved=await importLylProject(await planetaryExampleProject(example,r));expect(saved.shapes).toHaveLength(8);
   const placed=preparePlanetaryExample(saved.shapes,[],[],[]);expect(placed.shapes[0].planetary!.crank!.kit!.radialClearance).toBe(.25);
   expect(placed.shapes.filter(s=>s.kind==='thread')).toHaveLength(4);
  }
 },30_000);
 it('exports the complete print kit as fifteen distinct physical meshes',async()=>{
  const kit=buildCrankKit(defaultCrankKit(),r),parts=[...restoreGroupedChildren(kit[0]),...kit.slice(1)];
  const bytes=await exportMeshesTo3mfAsync(parts.map(p=>({...meshForShape(p),name:p.name,color:p.color})),{assembly:true});
  const model=strFromU8(unzipSync(bytes)['3D/3dmodel.model']);expect((model.match(/<mesh>/g)??[])).toHaveLength(15);
 },30_000);
 it.each([{height:6,reach:20,gripDiameter:14,gripHeight:8,radialClearance:.15,axialClearance:.2},{height:20,reach:60,gripDiameter:16,gripHeight:30,radialClearance:.4,axialClearance:.8}])('builds the bounded kit dimensions and clearances: %j',v=>{
  const s=defaultCrankKit();s.height=v.height;s.crank={reach:v.reach,gripDiameter:v.gripDiameter,gripHeight:v.gripHeight,kit:{radialClearance:v.radialClearance,axialClearance:v.axialClearance}};
  expect(buildCrankKit(s,r,'assembled')).toHaveLength(8);
 },30_000);
 it('rejects incompatible centers, stages and unsafe clearances',()=>{
  const state=defaultCrankKit();
  expect(()=>validatePlanetary({...state,center:'finger'})).toThrow(/kit/);
  expect(()=>validatePlanetary({...state,outerStage:{diameter:120,planets:6,rim:3}})).toThrow(/kit/);
  expect(()=>validatePlanetary({...state,crank:{...state.crank!,kit:{radialClearance:0,axialClearance:.4}}})).toThrow(/clearance/);
 });
});
