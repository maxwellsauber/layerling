// @vitest-environment jsdom
import {beforeAll,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {buildSideDrive} from '@/lib/planetary/sideDrive';
import {defaultSideDrive,sideDriveMeasures,validateSideDrive} from '@/lib/planetary/sideDriveModel';
import {restoreGroupedChildren} from '@/lib/editorBooleans';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
import {kitPrimitive} from '@/lib/planetary/crankMount';
import {boundsForShapes} from '@/lib/editorMeshCore';
let r:ManifoldToplevel;beforeAll(async()=>{r=await manifoldModule();r.setup();});
const state=()=>({...defaultSideDrive(),display:{width:80,height:60,thickness:4}});
it('builds one connected stationary backdrop with four real through holes',()=>{
 const s=state(),shape=buildSideDrive(s,r),base=restoreGroupedChildren(shape).find(p=>p.sideDriveRole==='base')!,body=mountObjectSolid(base,r),pieces=body.decompose(),d=sideDriveMeasures(s);
 try{expect(pieces).toHaveLength(1);expect(boundsForShapes([base]).maxY).toBeGreaterThan(65);
  for(const x of [-28,28])for(const y of [24,58]){
   const probe=mountObjectSolid({...kitPrimitive('cylinder',2,2,8,x,-(d.R+12),y-4),rotationX:90},r),hit=body.intersect(probe);try{expect(hit.volume()).toBeLessThan(.001);}finally{hit.delete();probe.delete();}
  }
 }finally{pieces.forEach(p=>p.delete());body.delete();}
},30_000);
it('keeps the backdrop fixed during crank playback and grounds the printed base',async()=>{
 const {createShapeObject}=await import('@/components/workplane/viewportShapeObjects'),{setMotionPreview,clearMotionPreview,stepPlanetaryPreviews}=await import('@/lib/planetary/motionPreview');
 const shape=buildSideDrive(state(),r,'display-preview'),before=JSON.stringify(shape),object=createShapeObject(shape,false,undefined,false),base=object.userData.sideDriveMotion.stationary.find((n:any)=>n.role==='base');
 const initial=base.object.matrix.clone();setMotionPreview(shape.id,{angle:1,playing:true});stepPlanetaryPreviews([{object}],.1);expect(base.object.matrix.equals(initial)).toBe(true);expect(JSON.stringify(shape)).toBe(before);clearMotionPreview(shape.id);
 const print=buildSideDrive({...state(),layout:'print'},r);for(const p of restoreGroupedChildren(print))expect(boundsForShapes([p]).minY).toBeCloseTo(0,4);
},30_000);
it('validates display dimensions without changing legacy recipes',()=>{
 expect(()=>validateSideDrive(defaultSideDrive())).not.toThrow();expect(()=>validateSideDrive({...state(),display:{width:10,height:60,thickness:4}})).toThrow('Backdrop');
});
