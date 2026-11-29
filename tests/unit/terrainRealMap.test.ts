import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import manifoldModule from 'manifold-3d';
import { meshForShape, setManifoldAssetBase } from '@/lib/editorMeshCore';
import { weldMeshVertices } from '@/lib/objExport';
import { importMapData } from '@/lib/terrain/acquisition';
import { defaultTerrain, preparedGrid, reliefAt } from '@/lib/terrain/model';
import { manufacture } from '@/lib/terrain/manufacturing';
import { visibleExportShapes, exportBodiesWithLooseHoles, colorSeparatedExportMeshes } from '@/lib/editorBooleans';
import dem from '../fixtures/terrain/lake-singletary-exported-surface.json';

// Real OSM extract paired with a grid reconstructed from the exported AWS terrain
// surface. Its vertical datum is arbitrary; the actual model relief is preserved.
it('generates and edits the full Lake Singletary map on a detailed terrain without corrupting the kernel',async()=>{
  const runtime=await manifoldModule();runtime.setup();const state=defaultTerrain();
  state.settings.resolution=65;state.settings.smoothing=0;
  const features=importMapData(readFileSync(new URL('../fixtures/terrain/lake-singletary-features.geojson',import.meta.url),'utf8'));
  state.source={dem,features};expect(features.length).toBeGreaterThan(1000);
  const first=manufacture(state,'real-map-regression',runtime);
  expect(first.patch.groupedShapes).toHaveLength(2);expect(first.parts).toHaveLength(8);
  expect(first.printable!.importedMesh!.positions.length).toBeGreaterThan(1000);
  const roads=first.patch.groupedShapes![0].groupedShapes!.find(c=>c.name==='Roads')!;
  const grid=preparedGrid(state.source.dem,state.settings);let violations=0,worst=0;
  const positions=roads.importedMesh!.positions;
  for(let i=0;i<positions.length;i+=3){const x=positions[i]+roads.x,y=positions[i+1]+(roads.elevation??0),north=-(positions[i+2]+roads.z);const delta=reliefAt(grid,state.settings,x,north)-state.settings.colorDepth-y;if(delta>.002){violations++;worst=Math.max(worst,delta);}}
  expect(worst).toBeLessThanOrEqual(.002);expect(violations).toBe(0);
  for(const part of first.patch.groupedShapes![0].groupedShapes!.filter(c=>c.name!=='Continuous terrain'))expect(part.elevation).toBeGreaterThan(0);
  const buildings=first.patch.groupedShapes![0].groupedShapes!.find(c=>c.name==='Buildings')!;
  for(let i=0;i<buildings.importedMesh!.positions.length;i+=3){const p=buildings.importedMesh!.positions,x=p[i]+buildings.x,y=p[i+1]+(buildings.elevation??0),north=-(p[i+2]+buildings.z);expect(y).toBeGreaterThanOrEqual(reliefAt(grid,state.settings,x,north)-state.settings.colorDepth-.002);}

  const buildingPoints=buildings.importedMesh!.positions;
  for(let i=0;i<buildingPoints.length;i+=9){const [ax,ay,az,bx,by,bz,cx,cy,cz]=buildingPoints.slice(i,i+9),normalY=(bz-az)*(cx-ax)-(bx-ax)*(cz-az),normalX=(by-ay)*(cz-az)-(bz-az)*(cy-ay),normalZ=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);if(normalY< -Math.hypot(normalX,normalY,normalZ)*.5){expect(by).toBeCloseTo(ay,4);expect(cy).toBeCloseTo(ay,4);}}
  const host=first.patch.groupedShapes![0].groupedShapes![0],hostMesh=meshForShape(host),input=new runtime.Mesh({numProp:3,vertProperties:new Float32Array(hostMesh.vertices.flat()),triVerts:new Uint32Array(hostMesh.faces.flat())});input.merge();
  const hostSolid=new runtime.Manifold(input),zUp=hostSolid.rotate([90,0,0]),lowestPart=Math.min(...first.patch.groupedShapes![0].groupedShapes!.slice(1).map(c=>c.elevation??0));
  try{for(const fraction of [.25,.5,.9]){const section=zUp.slice(lowestPart*fraction);try{expect(section.toPolygons()).toHaveLength(1);expect(section.area()).toBeCloseTo(state.settings.width*state.settings.depth,2);}finally{section.delete();}}}finally{zUp.delete();hostSolid.delete();}
  const visible=visibleExportShapes([{...first.patch.groupedShapes![0],x:0,z:0,elevation:0}]).visible;
  setManifoldAssetBase(new URL('../../node_modules/manifold-3d/',import.meta.url).href);
  const cut=await exportBodiesWithLooseHoles(visible);
  const exported=await colorSeparatedExportMeshes(cut.solids,cut.meshes,cut.cut);
  expect(exported.gescheitert).toBe(0);
  for(const mesh of exported.meshes){const welded=weldMeshVertices(mesh),edges=new Map<string,number>();for(const [a,b,c]of welded.faces)for(const [i,j]of [[a,b],[b,c],[c,a]]){const key=i<j?`${i}/${j}`:`${j}/${i}`;edges.set(key,(edges.get(key)??0)+1);}
    const bad=[...edges.values()].filter(n=>n!==2).length;expect(bad).toBe(0);}
  expect(exported.meshes.reduce((sum,mesh)=>sum+mesh.faces.length,0)).toBeLessThan(400000);
  for(const category of ['Roads','Buildings']){
    const index=exported.quellen.findIndex(source=>cut.solids[source].name===category);expect(index).toBeGreaterThanOrEqual(0);
    for(const [x,y,z]of exported.meshes[index].vertices)expect(y).toBeGreaterThanOrEqual(reliefAt(grid,state.settings,x,-z)-state.settings.colorDepth-.002);
  }

  state.settings.relief=18;
  const edited=manufacture(state,'real-map-regression',runtime);
  expect(edited.parts).toBe(first.parts);
  expect(edited.printable!.height).toBeGreaterThan(18);
  // A subsequent ordinary operation must still work on the same WASM instance.
  const box=runtime.Manifold.cube([1,1,1]);expect(box.volume()).toBeCloseTo(1);box.delete();
},90000);
