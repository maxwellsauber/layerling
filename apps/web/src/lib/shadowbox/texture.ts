import type {Manifold,ManifoldToplevel} from 'manifold-3d';
import {applySurfaceTexture,normalizeSurfaceTexture,type SurfaceTextureSettings} from '@/lib/surfaceTexture';
import type {ShadowboxTexture} from './textureSettings';
const reliefCache=new Map<string,ReturnType<typeof applySurfaceTexture>>();
/** Native surface relief on a solid with a caller-controlled mechanical boundary.
 * Walls are textured on a filled outer prism before any internal interfaces are cut.
 * The rear uses only its acrylic-facing plane, with a smooth perimeter for the lid edge. */
export function shadowboxTextureSolid(runtime:ManifoldToplevel,solid:Manifold,texture:ShadowboxTexture,scope:'walls'|'rear',zoneFrom=0,zoneTo=100):Manifold{
 const mesh=solid.getMesh(),positions:number[]=[];
 for(const i of mesh.triVerts)positions.push(mesh.vertProperties[i*mesh.numProp],mesh.vertProperties[i*mesh.numProp+1],mesh.vertProperties[i*mesh.numProp+2]);
 const box=solid.boundingBox(),height=box.max[1]-box.min[1];
 const settings:SurfaceTextureSettings=normalizeSurfaceTexture({...texture,axis:'z',detail:'medium',projection:scope==='walls'?'auto':'flat',inside:true,outside:true,bottomFree:30,topFree:30,zoneFrom,zoneTo,keepEdges:true,edgeAngle:30,margin:scope==='rear'?1:0,fade:1,faces:scope==='rear'?[{at:[.5,(0-box.min[1])/height,.5],normal:[0,1,0]}]:[],patternPart:false,crackGold:false,crackSeed:texture.seed,crackStart:"anywhere",crackCount:scope==='rear'?12:6});
 const key=JSON.stringify([positions,settings]);
 let result=reliefCache.get(key);
 if(!result){result=applySurfaceTexture(positions,settings,{maxTriangles:240000});reliefCache.set(key,result);while(reliefCache.size>2)reliefCache.delete(reliefCache.keys().next().value!);}
 const data=new runtime.Mesh({numProp:3,vertProperties:new Float32Array(result.vertices),triVerts:result.indices});data.merge();
 const made=new runtime.Manifold(data);
 if(made.status()!=='NoError'||made.isEmpty()){made.delete();throw Error('This surface texture could not form a valid printable solid. Increase spacing or reduce relief depth.');}
 // Refinement/welding may also retessellate untouched faces. Retain the original
 // solid outside this physical skin band so mechanical interfaces remain exact.
 const from=scope==='walls'?box.min[1]+height*zoneFrom/100:-texture.depth-.05;
 const to=scope==='walls'?box.min[1]+height*zoneTo/100:texture.depth+1;
 const margin=texture.depth+2;
 const cube=runtime.Manifold.cube([box.max[0]-box.min[0]+2*margin,to-from,box.max[2]-box.min[2]+2*margin]);
 const band=cube.translate([box.min[0]-margin,from,box.min[2]-margin]);
 let original:Manifold|undefined,skin:Manifold|undefined;
 try{original=solid.subtract(band);skin=made.intersect(band);return original.add(skin);}
 finally{original?.delete();skin?.delete();band.delete();cube.delete();made.delete();}
}
