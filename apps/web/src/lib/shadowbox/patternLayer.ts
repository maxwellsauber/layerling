import type {CrossSection,ManifoldToplevel} from 'manifold-3d';
import {createPattiesGeometry} from '@/lib/pattiesGeometry';
import {normalizePatties,type PattiesSettings} from '@/lib/pattiesPattern';
import {offsetOutline} from '@/lib/outlineOffset';
/** The real Patties stencil, cropped to a box panel with a protected support border. */
export function shadowboxPatternLayer(r:ManifoldToplevel,panel:CrossSection,thickness:number,input:Partial<PattiesSettings>|undefined,minBorder:number){
 const settings=normalizePatties({...input,mode:'stencil',outline:'rectangle'}),bounds=panel.bounds(),width=bounds.max[0]-bounds.min[0],depth=bounds.max[1]-bounds.min[1],x=(bounds.min[0]+bounds.max[0])/2,y=(bounds.min[1]+bounds.max[1])/2;
 const geometry=createPattiesGeometry(width,thickness,depth,{patties:{...settings,frame:0}}),raw=geometry.index?geometry.toNonIndexed():geometry.clone();
 const attribute=raw.getAttribute('position'),vertices=new Float32Array(attribute.array),indices=Uint32Array.from({length:attribute.count},(_,i)=>i),mesh=new r.Mesh({numProp:3,vertProperties:vertices,triVerts:indices});mesh.merge();
 const native=new r.Manifold(mesh);raw.dispose();geometry.dispose();
 const owned=new Set<{delete():void}>(),keep=<T extends {delete():void}>(p:T)=>{owned.add(p);return p;};keep(native);
 try{
  if(native.status()!=='NoError')throw Error('Patties could not form a closed insert. Reduce pattern density or adjust the motif.');
  const footprint=keep(panel.extrude(thickness)),upright=keep(footprint.rotate([-90,0,0])),placed=keep(native.translate([x,0,-y]));
  const inside=keep(offsetOutline(panel,-Math.max(settings.frame,minBorder))),border=keep(panel.subtract(inside)),borderSolid=keep(border.extrude(thickness)),support=keep(borderSolid.rotate([-90,0,0]));
  const clipped=keep(placed.intersect(upright));return clipped.add(support);
 }finally{for(const p of owned)p.delete();}
}
