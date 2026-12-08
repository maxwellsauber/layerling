import type {ManifoldToplevel} from 'manifold-3d';
import type {WorkplaneShape} from '@/types/layerling';
import {importedMeshWorldPositions,meshForShape} from '@/lib/editorMeshCore';
import {mirroredAxisCount} from '@/lib/workplaneShapes';
import {positionsShape} from '@/lib/terrain/manufacturing';
/** Copy oriented production geometry, centering it on its own bottom plane. */
export function copyMountObject(source:WorkplaneShape):WorkplaneShape{
 const mesh=meshForShape(source),positions=mesh.faces.flatMap(face=>face.flatMap(i=>mesh.vertices[i]));
 if(!positions.length||positions.length>1_800_000)throw Error('Choose a closed object with fewer than 200,000 triangles.');
 const made=positionsShape(positions,`mount-source-${source.id}`,source.name,source.color);
 return {...made,x:0,z:0,elevation:0};
}
export function mountObjectSolid(source:WorkplaneShape,r:ManifoldToplevel){
 // Generated mechanical parts are triangle soups. Reuse the native world-space
 // reader instead of making nested vertex/face arrays and flattening them again.
 // Deformed bodies retain meshForShape's full path; both paths feed the same
 // Float32 coordinates and winding to the kernel, including mirrored parts.
 const world=(source.importedMesh?.positions.length??0)%9===0?importedMeshWorldPositions(source):null;
 let vertProperties:Float32Array,triVerts:Uint32Array;
 if(world){
  vertProperties=new Float32Array(world);triVerts=new Uint32Array(world.length/3);
  const reversed=mirroredAxisCount(source)%2===1;
  for(let i=0;i<triVerts.length;i+=3){triVerts[i]=i;triVerts[i+1]=i+(reversed?2:1);triVerts[i+2]=i+(reversed?1:2);}
 }else{
  const mesh=meshForShape(source);vertProperties=new Float32Array(mesh.vertices.length*3);triVerts=new Uint32Array(mesh.faces.length*3);
  for(let i=0;i<mesh.vertices.length;i++)vertProperties.set(mesh.vertices[i],i*3);
  for(let i=0;i<mesh.faces.length;i++)triVerts.set(mesh.faces[i],i*3);
 }
 const input=new r.Mesh({numProp:3,vertProperties,triVerts});input.merge();
 const solid=new r.Manifold(input);if(solid.status()!=='NoError'||solid.isEmpty()){solid.delete();throw Error('The mounting object must be a closed printable solid.');}return solid;
}
