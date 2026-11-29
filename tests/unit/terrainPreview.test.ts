import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import manifoldModule, { type ManifoldToplevel } from 'manifold-3d';
import { defaultTerrain, sampleTriangulated, unproject } from '@/lib/terrain/model';
import { manufacture } from '@/lib/terrain/manufacturing';
import { meshForShape } from '@/lib/editorMeshCore';
import { createShapeObject } from '@/components/workplane/viewportShapeObjects';
import type { WorkplaneShape } from '@/types/layerling';
let runtime:ManifoldToplevel;
beforeAll(async()=>{runtime=await manifoldModule();runtime.setup();});
function scene(){
  const state=defaultTerrain();state.settings.resolution=9;state.settings.smoothing=0;state.settings.features.water.print='outline';
  state.source={dem:{columns:3,rows:3,elevations:[100,110,120,130,180,140,110,120,130],area:{...state.settings.area},attribution:'Synthetic geometry test only',acquired:'2026-11-24'},features:[{id:'water-fixture',category:'water',polygon:true,tags:{natural:'water',name:'Test water'},geometry:[[[-200,-200],[200,-200],[200,200],[-200,200],[-200,-200]].map(([x,y])=>unproject(x,y,state.settings.area))]}]};
  return manufacture(state,'preview',runtime);
}
describe('geographic vectors in the native viewport',()=>{
  it('samples the same triangular surface used by printable terrain',()=>{const state=defaultTerrain(),d={columns:2,rows:2,elevations:[0,0,0,100],area:state.settings.area,attribution:'test',acquired:'test'};expect(sampleTriangulated(d,.5,.5)).toBe(50);});
  it('previews laser engraving and visual-only print features without changing manufacturing geometry',()=>{
    const result=scene(),print=result.patch.groupedShapes![0],laser=result.patch.groupedShapes![1],terrain=print.groupedShapes![0];
    expect(terrain.terrainVectors!.length).toBeGreaterThan(0);expect(laser.groupedShapes!.some(s=>s.terrainVectors?.length)).toBe(true);
    expect(meshForShape(terrain)).toEqual(meshForShape({...terrain,terrainVectors:undefined}));expect(result.warnings.some(w=>w.includes('preview-only'))).toBe(true);
  });
  it('reuses native line rendering while retaining exact bundle dimensions and selection behavior',()=>{
    const result=scene(),shape=result.patch as WorkplaneShape,object=createShapeObject(shape,false,undefined,false);object.updateMatrixWorld(true);
    const size=new THREE.Box3().setFromObject(object,true).getSize(new THREE.Vector3()),vectors:THREE.LineSegments[]=[];
    object.traverse(o=>{if(o.userData.terrainVector)vectors.push(o as THREE.LineSegments);});
    expect(vectors.length).toBeGreaterThan(0);expect(size.x).toBeCloseTo(shape.width!,3);expect(size.y).toBeCloseTo(shape.height,3);expect(size.z).toBeCloseTo(shape.depth!,3);
    for(const line of vectors){const hits:THREE.Intersection[]=[];line.raycast(new THREE.Raycaster(),hits);expect(hits).toHaveLength(0);}
  });
});
