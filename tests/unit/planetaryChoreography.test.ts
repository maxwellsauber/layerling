// @vitest-environment jsdom
import {beforeAll,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {CAM_PROFILES,camDisplacement,camMaximumEccentricity,validateCam} from '@/lib/planetary/camCartridge';
import {buildCamLibrary} from '@/lib/planetary/camLibrary';
import {CHOREOGRAPHIES,withChoreography} from '@/lib/planetary/choreography';
import {defaultSideDrive} from '@/lib/planetary/sideDriveModel';
import {boundsForShapesOfVertices} from '@/lib/editorMeshCore';
import {kitPrimitive} from '@/lib/planetary/crankMount';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
let r:ManifoldToplevel;beforeAll(async()=>{r=await manifoldModule();r.setup();});
it.each(CAM_PROFILES)('$name is periodic, bounded and continuous at segment boundaries',p=>{
 const cam={profile:p.id,eccentric:4,phase:60};validateCam(cam);
 for(let i=0;i<1000;i++){const a=i*2*Math.PI/1000,v=camDisplacement(a,cam);expect(v).toBeGreaterThanOrEqual(-4.000001);expect(v).toBeLessThanOrEqual(4.000001);expect(camDisplacement(a+2*Math.PI,cam)).toBeCloseTo(v,8);expect(Math.abs(camDisplacement(a+1e-7,cam)-v)).toBeLessThan(.0001);}
 if(camMaximumEccentricity(p.id)===4)expect(()=>validateCam({...cam,eccentric:6})).toThrow();
});
it('changes real cam/timing settings while retaining fit, scenery, ring and phase',()=>{
 const s={...defaultSideDrive(),upperStory:{rise:80,motion:'cam' as const,ring:'outer' as const,cam:{eccentric:4,phase:120}}};const original=JSON.stringify(s);
 for(const preset of CHOREOGRAPHIES){const result=withChoreography(s,preset.id);expect(result.upperStory!.cam!.profile).toBe(preset.profile);expect(result.upperStory!.cam!.phase).toBe(120);expect(result.upperStory!.ring).toBe('outer');expect(result.normalGap).toBe(s.normalGap);expect(result.artwork).toBe(s.artwork);}
 expect(JSON.stringify(s)).toBe(original);
});
it('makes six connected grounded face cams and exports six independent objects',async()=>{
 const parts=buildCamLibrary(r);expect(parts).toHaveLength(6);
 for(const p of parts){expect(boundsForShapesOfVertices([p]).minY).toBeCloseTo(0,3);const b=mountObjectSolid(p,r),pieces=b.decompose();try{expect(b.status()).toBe('NoError');expect(pieces).toHaveLength(1);expect(b.volume()).toBeGreaterThan(1000);
  const profile=CAM_PROFILES.find(c=>p.name.startsWith(c.id))!.id;
  for(let i=0;i<19;i++){const a=i*2*Math.PI/19,R=28+camDisplacement(-a,{profile,eccentric:4,phase:0}),pin=mountObjectSolid(kitPrimitive('cylinder',6,6,2.5,p.x+R*Math.cos(a),p.z+R*Math.sin(a),5.5),r),hit=b.intersect(pin);try{expect(hit.volume(),`${profile} pin at ${i}`).toBeLessThan(.005);}finally{pin.delete();hit.delete();}}
}finally{pieces.forEach(p=>p.delete());b.delete();}}
 const {camLibraryProject}=await import('@/lib/planetary/exports'),{unzipSync,strFromU8}=await import('fflate');const xml=strFromU8(unzipSync(await camLibraryProject(parts))['3D/3dmodel.model']);expect(xml.match(/<item /g)).toHaveLength(6);
},60_000);
