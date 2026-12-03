import type {ManifoldToplevel} from 'manifold-3d';
import type {WorkplaneShape} from '@/types/layerling';
import {meshForShape} from '@/lib/editorMeshCore';
import {positionsShape} from '@/lib/terrain/manufacturing';
/** Copy oriented production geometry, centering it on its own bottom plane. */
export function copyMountObject(source:WorkplaneShape):WorkplaneShape{
 const mesh=meshForShape(source),positions=mesh.faces.flatMap(face=>face.flatMap(i=>mesh.vertices[i]));
 if(!positions.length||positions.length>1_800_000)throw Error('Choose a closed object with fewer than 200,000 triangles.');
 const made=positionsShape(positions,`mount-source-${source.id}`,source.name,source.color);
 return {...made,x:0,z:0,elevation:0};
}
export function mountObjectSolid(source:WorkplaneShape,r:ManifoldToplevel){
 const mesh=meshForShape(source),input=new r.Mesh({numProp:3,vertProperties:new Float32Array(mesh.vertices.flat()),triVerts:new Uint32Array(mesh.faces.flat())});input.merge();
 const solid=new r.Manifold(input);if(solid.status()!=='NoError'||solid.isEmpty()){solid.delete();throw Error('The mounting object must be a closed printable solid.');}return solid;
}
