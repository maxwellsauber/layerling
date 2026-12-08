import {beforeAll,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {defaultPlanetary,type PlanetaryState} from '@/lib/planetary/model';
import {buildPlanetary} from '@/lib/planetary/geometry';
import {planetaryGripInset} from '@/lib/planetary/grip';
import {meshForShape} from '@/lib/editorMeshCore';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
import {restoreGroupedChildren} from '@/lib/editorBooleans';
let r:ManifoldToplevel;beforeAll(async()=>{r=await manifoldModule();r.setup();});
it.each(['scalloped','spiral','faceted'] as const)('builds a manifold %s grip without changing mating teeth or other gears',grip=>{
 const base=defaultPlanetary(),plain=buildPlanetary(base,'grip'),shape=buildPlanetary({...base,grip,gripDepth:.8,gripCount:24},'grip');
 expect(shape.groupedShapes![0].importedMesh).toBe(plain.groupedShapes![0].importedMesh);expect(shape.groupedShapes![2].importedMesh).toBe(plain.groupedShapes![2].importedMesh);
 const a=meshForShape(restoreGroupedChildren(plain)[1]).vertices,b=meshForShape(restoreGroupedChildren(shape)[1]).vertices,R=a.reduce((radius,v)=>Math.max(radius,Math.hypot(v[0],v[2])),0);
 expect(a.length).toBe(b.length);let changed=0,innerError=0,innerCount=0;
 for(let i=0;i<a.length;i++)if(Math.hypot(a[i][0],a[i][2])<R-Math.max(base.firstLayerRelief,base.edgeRelief)-.05){innerCount++;for(let k=0;k<3;k++)innerError=Math.max(innerError,Math.abs(a[i][k]-b[i][k]));}else if(Math.hypot(b[i][0]-a[i][0],b[i][2]-a[i][2])>.001)changed++;
 expect(innerCount).toBeGreaterThan(1000);expect(innerError).toBeLessThan(1e-8);expect(changed).toBeGreaterThan(0);
 const body=mountObjectSolid(shape.groupedShapes![1],r),pieces=body.decompose();try{expect(body.status()).toBe('NoError');expect(pieces).toHaveLength(1);}finally{pieces.forEach(p=>p.delete());body.delete();}
});
it('bounds material removal and rejects facets that consume the rim wall',()=>{
 const s:PlanetaryState={...defaultPlanetary(),grip:'spiral',gripDepth:1.5};for(let y=0;y<=s.height;y+=.5)for(let a=0;a<Math.PI*2;a+=.1)expect(planetaryGripInset(s,35,a,y)).toBeLessThanOrEqual(s.rim-1.6-2*Math.max(s.firstLayerRelief,s.edgeRelief)+1e-9);
 expect(()=>buildPlanetary({...s,grip:'faceted',gripCount:8},'bad')).toThrow('more facets');
});
