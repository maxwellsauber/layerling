import type {ManifoldToplevel} from 'manifold-3d';
import type {LoftSvgProfile,WorkplaneShape} from '@/types/layerling';
import {filledOutline as filledSketchOutline} from '@/lib/flushSketch';
import {orderedCadSketchPaths} from '@/lib/sketchCadProfile';
import {sampledPath} from '@/lib/sketchStroke';
import {normalizeLoftSvgProfile,MAX_LOFT_SVG_POINTS} from '@/lib/loftSvgGeometry';
/** Copy the finished planar silhouette, including native growth/stroke/keyring
 * geometry. This is a snapshot; the source and its constraints remain untouched.
 * Enclosures follow the exterior, so internal lettering/eye/keyring holes are filled. */
export function shadowboxProfileFromSketch(source:WorkplaneShape,runtime:ManifoldToplevel):LoftSvgProfile{
 if(!source.sketchProfile||source.sketchOperation==='revolve'||source.sketchOperation==='sweep')throw Error('Choose a flat sketch or silhouette layer for the shadowbox outline.');
 // Reuse the finished native layer outline, not a cached display mesh. A layer's
 // source sketch can still be ungrown even though its rendered silhouette is wider.
 const filled=filledSketchOutline(runtime,source.sketchProfile);
 if(!filled)throw Error('This layer has no filled silhouette to copy. Choose a closed sketch or a filled silhouette layer.');
 const loops=orderedCadSketchPaths(filled).filter(p=>p.closed).map(sampledPath).filter(p=>p.length>=3);
 if(!loops.length)throw Error('This sketch has no closed filled outline. Close its path or give it a stroke first.');
 const projected=new runtime.CrossSection(loops.map(loop=>loop.map(p=>[p.x,p.z] as [number,number])),'EvenOdd');
 try{
  const pieces=projected.decompose();
  try{if(pieces.length!==1)throw Error('This silhouette contains disconnected pieces. Choose one connected silhouette for the shadowbox.');}
  finally{pieces.forEach(p=>p.delete());}
    // Simplification is bounded to 0.05 mm in source units and only used when needed
    // to satisfy the existing persisted profile limit. Never pick a largest island.
    for(const tolerance of [0,.001,.002,.005,.01,.02,.05]){
     const section=tolerance?projected.simplify(tolerance):projected;
     try{
      const polygons=section.toPolygons();
      const area=(p:number[][])=>p.reduce((sum,v,i)=>{const next=p[(i+1)%p.length];return sum+v[0]*next[1]-next[0]*v[1];},0);
      const outer=polygons.filter(p=>area(p)>0);
      if(outer.length!==1)throw Error('This silhouette needs one connected exterior outline.');
      if(outer[0].length>MAX_LOFT_SVG_POINTS)continue;
      const result=normalizeLoftSvgProfile({name:source.name,points:outer[0].map(([x,z])=>({x,z}))});
      if(result)return result;
     }finally{if(section!==projected)section.delete();}
    }
    throw Error('This silhouette is too detailed to copy within 0.05 mm. Simplify its outline first.');
 }finally{projected.delete();}
}
