import {beforeAll,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {profileSlope} from '@/lib/profileSlope';
let r:ManifoldToplevel;beforeAll(async()=>{r=await manifoldModule();r.setup();});
it('makes a continuous concave slope without intermediate horizontal terraces',()=>{
 const outer=new r.CrossSection([[[0,0],[40,0],[40,12],[18,12],[18,35],[0,35]]],'EvenOdd'),inner=outer.offset(-2,'Round',2,48),slope=profileSlope(r,inner,0,outer,2.6,true),mesh=slope.getMesh();let terraces=0;
 try{expect(slope.status()).toBe('NoError');for(let i=0;i<mesh.triVerts.length;i+=3){const points=[0,1,2].map(j=>{const index=mesh.triVerts[i+j]*mesh.numProp;return [mesh.vertProperties[index],mesh.vertProperties[index+1],mesh.vertProperties[index+2]];});const [a,b,c]=points;if(a[2]>.05&&a[2]<2.55&&Math.abs(a[2]-b[2])<1e-6&&Math.abs(a[2]-c[2])<1e-6){const area=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/2;if(area>.001){terraces++;}};}expect(terraces).toBe(0);const parts=slope.decompose();expect(parts).toHaveLength(1);parts.forEach(p=>p.delete());}finally{slope.delete();inner.delete();outer.delete();}
},30_000);

it('keeps a dense concave SVG transition linear in outline size and preserves both profiles',()=>{
 const points:[number,number][]=Array.from({length:512},(_,i)=>{const a=i*2*Math.PI/512,radius=40+10*Math.cos(3*a);return [radius*Math.cos(a),radius*Math.sin(a)];});
 const outer=new r.CrossSection([points],'EvenOdd'),inner=outer.offset(-3.2,'Round',2,48),slope=profileSlope(r,inner,0,outer,3.6,true);
 const bottom=slope.slice(.00001),top=slope.slice(3.59999),missing=outer.subtract(top),extra=bottom.subtract(inner);
 try{
  expect(slope.status()).toBe('NoError');expect(slope.getMesh().triVerts.length/3).toBeLessThan(10000);
  expect(missing.area()).toBeLessThan(.02);expect(extra.area()).toBeLessThan(.02);
  const components=slope.decompose();expect(components).toHaveLength(1);components.forEach(p=>p.delete());
 }finally{extra.delete();missing.delete();bottom.delete();top.delete();slope.delete();inner.delete();outer.delete();}
},30_000);
