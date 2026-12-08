// @vitest-environment jsdom
import {beforeAll,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {buildAxialCartridgeShape} from '@/lib/planetary/axialCartridge';
import {defaultCarrierGearbox,axialCartridgeIsComplete} from '@/lib/planetary/axialCartridgeModel';
import {carrierHandDriveMeasures} from '@/lib/planetary/carrierHandDriveModel';
import {restoreGroupedChildren} from '@/lib/editorBooleans';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
let r:ManifoldToplevel;beforeAll(async()=>{r=await manifoldModule();r.setup();});
it('builds an outside input with real meshing transfer gears, retained shafts and a larger grip',()=>{
 const s={...defaultCarrierGearbox(),inputDrive:'crank' as const,displayDeck:true},root=buildAxialCartridgeShape(s,r,'outside');expect(axialCartridgeIsComplete(root)).toBe(true);expect(root.groupedShapes).toHaveLength(37);
 const parts=restoreGroupedChildren(root);expect(parts.filter(p=>p.axialCartridgeRole==='drive-idler')).toHaveLength(3);expect(parts.find(p=>p.axialCartridgeRole==='grip-cap')?.threadDiameter).toBe(6);
 for(const part of parts){const body=mountObjectSolid(part,r);try{expect(body.status(),part.name).toBe('NoError');expect(body.volume(),part.name).toBeGreaterThan(0);}finally{body.delete();}}
 const d=carrierHandDriveMeasures(s);expect(d.axis-(s.crankRadius??30)-d.handRadius-d.keepout).toBeGreaterThanOrEqual(10);
},30_000);
it('keeps the input transmission and its supports separate in sampled full-turn poses',()=>{
 const s={...defaultCarrierGearbox(),inputDrive:'crank' as const,displayDeck:true},root=buildAxialCartridgeShape(s,r,'sweep'),parts=restoreGroupedChildren(root),d=carrierHandDriveMeasures(s),fixed=parts.filter(p=>['housing','drive-support','idler-cap','drive-bolt'].includes(p.axialCartridgeRole!)).map(p=>mountObjectSolid(p,r));
 const moving=parts.filter(p=>['sun','drive-wheel','wheel-bolt','drive-pinion','drive-idler','input-knob','crank-grip','grip-cap','drive-cap'].includes(p.axialCartridgeRole!)),bodies=moving.map(p=>mountObjectSolid(p,r));
 try{for(let n=0;n<12;n++){
  const posed=bodies.map((b,i)=>{const p=moving[i],role=p.axialCartridgeRole!,idler=role==='drive-idler',index=idler?moving.filter(p=>p.axialCartridgeRole==='drive-idler').indexOf(p)+1:['sun','drive-wheel','wheel-bolt'].includes(role)?0:4,x=index*d.step,angle=n*30*(idler&&index%2?-1:1),local=b.translate([-x,0,0]),rotated=local.rotate([0,-angle,0]),result=rotated.translate([x,0,0]);local.delete();rotated.delete();return result;});
  try{for(let i=0;i<posed.length;i++){for(const b of fixed){const hit=posed[i].intersect(b);try{expect(hit.volume(),`${moving[i].name} / fixed at ${n}`).toBeLessThan(.03);}finally{hit.delete();}}
   for(let j=i+1;j<posed.length;j++){const a=posed[i].boundingBox(),b=posed[j].boundingBox();if(a.max.some((v,k)=>v<=b.min[k])||b.max.some((v,k)=>v<=a.min[k]))continue;const hit=posed[i].intersect(posed[j]);try{expect(hit.volume(),`${moving[i].name}/${moving[j].name} at ${n}`).toBeLessThan(.03);}finally{hit.delete();}}
  }}finally{posed.forEach(p=>p.delete());}
 }}finally{fixed.forEach(p=>p.delete());bodies.forEach(p=>p.delete());}
},30_000);
it('binds the outside crank at its own axis and preserves the hand-input ratio and native recipe',async()=>{
 const {createShapeObject}=await import('@/components/workplane/viewportShapeObjects'),{setMotionPreview,stepPlanetaryPreviews,clearMotionPreview}=await import('@/lib/planetary/motionPreview');const s={...defaultCarrierGearbox(),inputDrive:'crank' as const,displayDeck:true},root=buildAxialCartridgeShape(s,r,'motion'),before=JSON.stringify(root),object=createShapeObject(root,false,undefined,false),d=carrierHandDriveMeasures(s);
 setMotionPreview(root.id,{angle:.7});stepPlanetaryPreviews([{object}],0,0);const b=object.userData.planetaryMotion;expect(b.handInputs).toHaveLength(5);expect(b.handIdlers).toHaveLength(3);expect(b.sun.rotation.y).toBeCloseTo(-.7);expect(b.handInputs[0].position.x-root.planetaryAxis![0]).toBeCloseTo(d.axis);for(const g of b.handInputs)expect(g.rotation.y).toBeCloseTo(-.7);for(const g of b.handIdlers)expect(g.object.rotation.y).toBeCloseTo(-.7*g.direction);expect(JSON.stringify(root)).toBe(before);clearMotionPreview(root.id);
},30_000);
it('saves the outside drive recipe and exports every grounded physical part independently',async()=>{
 const {exportLylProject,importLylProject}=await import('@/lib/lylProject'),{DEFAULT_WORKPLANE_WORKSPACE}=await import('@/lib/workplaneSettings'),{carrierPrintBodies}=await import('@/lib/planetary/carrierDisplayModel'),{axialCartridgePrintProject}=await import('@/lib/planetary/exports'),{unzipSync,strFromU8}=await import('fflate'),{boundsForShapesOfVertices}=await import('@/lib/editorMeshCore');
 const root=buildAxialCartridgeShape({...defaultCarrierGearbox(),inputDrive:'crank',displayDeck:true,layout:'print'},r,'saved-outside');const saved=await exportLylProject({projectId:'outside',projectName:'Outside hand drive',createdAt:1,modifiedAt:2,shapes:[root],history:[],historyIndex:0,assets:[],snapGrid:1,placementElevation:0,workspace:DEFAULT_WORKPLANE_WORKSPACE}),restored=(await importLylProject(saved)).shapes[0];expect(axialCartridgeIsComplete(restored)).toBe(true);const parts=carrierPrintBodies(restored);expect(parts).toHaveLength(37);for(const p of parts)expect(boundsForShapesOfVertices([p]).minY,p.name).toBeCloseTo(0,4);
 expect((strFromU8(unzipSync(await axialCartridgePrintProject(restored))['3D/3dmodel.model']).match(/<item /g)??[])).toHaveLength(37);
},30_000);
