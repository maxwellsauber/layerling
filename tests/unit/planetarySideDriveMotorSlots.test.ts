// @vitest-environment jsdom
import {beforeAll,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {buildSideDrive} from '@/lib/planetary/sideDrive';
import {defaultSideDrive,sideDriveMeasures,validateSideDrive} from '@/lib/planetary/sideDriveModel';
import {restoreGroupedChildren} from '@/lib/editorBooleans';
import {kitPrimitive} from '@/lib/planetary/crankMount';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
let r:ManifoldToplevel;beforeAll(async()=>{r=await manifoldModule();r.setup();});
it('cuts four real capsule slots covering the complete requested square-pattern range',()=>{
 const s={...defaultSideDrive(),motor:true,motorPatternAdjustment:6},shape=buildSideDrive(s,r),d=sideDriveMeasures(s),face=d.armBase+24+s.motorFaceGap,plate=restoreGroupedChildren(shape).find(p=>p.sideDriveRole==='motor-plate')!,body=mountObjectSolid(plate,r),pieces=body.decompose();
 try{expect(pieces).toHaveLength(1);for(const x of [-1,1])for(const z of [-1,1])for(const pattern of [25,31,37]){
  const probe=mountObjectSolid(kitPrimitive('cylinder',1,1,8,d.axis+x*pattern/2,z*pattern/2,face-6),r),hit=body.intersect(probe);try{expect(hit.volume()).toBeLessThan(.001);}finally{hit.delete();probe.delete();}
 }}finally{pieces.forEach(p=>p.delete());body.delete();}
},30_000);
it('rejects slots that consume pilot walls or approach support screw holes',()=>{
 expect(()=>validateSideDrive({...defaultSideDrive(),motor:true,motorPattern:24,motorPilot:22,motorPatternAdjustment:6})).toThrow('pilot');
 expect(()=>validateSideDrive({...defaultSideDrive(),motor:true,motorPattern:51,motorBody:25,motorPatternAdjustment:6})).toThrow('support screws');
 expect(()=>validateSideDrive({...defaultSideDrive(),motorPatternAdjustment:-1})).toThrow('adjustment');
});
