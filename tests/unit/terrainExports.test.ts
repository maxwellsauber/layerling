import { beforeAll, describe, expect, it } from 'vitest';
import manifoldModule, { type ManifoldToplevel } from 'manifold-3d';
import { JSDOM } from 'jsdom';
import { strFromU8, unzipSync } from 'fflate';
import dem from '../fixtures/terrain/lake-singletary-dem.json';
import { defaultTerrain, unproject, preparedGrid, reliefAt } from '@/lib/terrain/model';
import { manufacture, type TerrainResult } from '@/lib/terrain/manufacturing';
import { manufacturingArchive, dxf, svg } from '@/lib/terrain/exports';
import { meshForShape, setManifoldAssetBase } from '@/lib/editorMeshCore';
import { exportMeshesToStl } from '@/lib/stlExport';
import { exportMeshesTo3mf } from '@/lib/threemfExport';
import { validateClosedSolidTriangleSoup } from '@/lib/svgImport';
import { sketchProfileFromDxf } from '@/lib/dxfImport';
let runtime:ManifoldToplevel,result:TerrainResult;
beforeAll(async()=>{setManifoldAssetBase(new URL('../../node_modules/manifold-3d/',import.meta.url).href);runtime=await manifoldModule();runtime.setup();const t=defaultTerrain();t.settings.area={...dem.area};t.settings.depth=t.settings.width*dem.area.depth/dem.area.width;t.source={dem};result=manufacture(t,'real-export-test',runtime);});
describe('real DEM manufacturing exports',()=>{
  it('writes a watertight nondegenerate STL in Z-up millimeters',()=>{
    const analysis=validateClosedSolidTriangleSoup(result.printable!.importedMesh!.positions,'Terrain');expect(analysis.boundaryEdges).toBe(0);expect(analysis.nonManifoldEdges).toBe(0);
    const file=exportMeshesToStl([meshForShape(result.printable!)]),view=new DataView(file),count=view.getUint32(80,true),vertices:number[][]=[];
    expect(file.byteLength).toBe(84+count*50);
    for(let i=0;i<count;i++)for(let j=0;j<3;j++){const offset=84+i*50+12+j*12;vertices.push([view.getFloat32(offset,true),view.getFloat32(offset+4,true),view.getFloat32(offset+8,true)]);}
    for(const [axis,size]of [[0,180],[1,120],[2,24]])expect(Math.max(...vertices.map(v=>v[axis]))-Math.min(...vertices.map(v=>v[axis]))).toBeCloseTo(size,4);
    expect(Math.min(...vertices.map(v=>v[2]))).toBe(0);
  });
  it('uses Layerling’s existing 3MF exporter with a valid millimeter model',()=>{
    const model=meshForShape(result.printable!),files=unzipSync(exportMeshesTo3mf([{...model,name:'Lake Singletary terrain',color:'#b39a78'}]));const xml=strFromU8(files['3D/3dmodel.model']),document=new JSDOM(xml,{contentType:'text/xml'}).window.document;
    expect(document.documentElement.getAttribute('unit')).toBe('millimeter');expect(document.querySelectorAll('triangle').length).toBeGreaterThan(100);expect(document.querySelectorAll('build item')).toHaveLength(1);
  });
  it('round trips all eight cut layers through the existing DXF importer',()=>{
    for(const part of result.parts){const text=dxf(part.paths),parsed=sketchProfileFromDxf(text);expect(parsed.outlines).toBeGreaterThan(0);expect(parsed.openLeftOut).toBe(0);expect(parsed.unitless).toBe(false);expect(parsed.scale).toBe(1);expect(text).toContain('CUT');}
  });
  it('packages both manufacturing representations together using the native exporters',async()=>{
    const t=defaultTerrain();t.settings.area={...dem.area};t.settings.depth=t.settings.width*dem.area.depth/dem.area.width;t.source={dem};const files=unzipSync(await manufacturingArchive(t,result));
    expect(files['terrain-only.stl']).toBeDefined();expect(files['terrain-with-features.stl']).toBeDefined();expect(files['terrain-with-features.3mf']).toBeDefined();expect(files['manifest.json']).toBeDefined();
    expect(Object.keys(files).filter(name=>name.endsWith('.svg')&&!name.startsWith('cut-sheet'))).toHaveLength(8);
  });
  it('exports shallow, supported, disjoint color parts as a registered assembly',async()=>{
    const t=defaultTerrain();t.settings.mode='print';t.settings.area={...dem.area};t.settings.depth=120;t.settings.resolution=17;t.source={dem,features:[]};
    const geographic=(points:[number,number][])=>points.map(([x,y])=>unproject(x,y,t.settings.area));
    t.source.features=[
      {id:'building',category:'buildings',polygon:true,tags:{height:'12'},geometry:[geographic([[-80,-80],[80,-80],[80,80],[-80,80]])]},
      {id:'road',category:'roads',polygon:false,tags:{highway:'residential'},geometry:[geographic([[-300,0],[300,0]])]},
      {id:'water',category:'water',polygon:true,tags:{natural:'water'},geometry:[geographic([[100,-100],[250,-100],[250,100],[100,100]])]},
    ];
    const generated=manufacture(t,'color-support-test',runtime),group=generated.patch.groupedShapes![0],children=group.groupedShapes!;
    expect(children.map(c=>c.name)).toEqual(['Continuous terrain','Buildings','Water','Roads']);
    const grid=preparedGrid(dem,t.settings);
    const solids=children.map((child,index)=>{
      if(index===0)expect(child.elevation).toBeCloseTo(0,5);
      else {
        expect(child.elevation).toBeGreaterThan(0);
        const recess=child.name==='Water'?t.settings.features.water.height:0;
        for(const [x,y,z] of child.name==='Water'?[]:meshForShape(child).vertices){
          expect(y).toBeGreaterThanOrEqual(reliefAt(grid,t.settings,x,-z)-recess-t.settings.colorDepth-.001);
        }
      }
      const mesh=meshForShape(child),input=new runtime.Mesh({numProp:3,vertProperties:new Float32Array(mesh.vertices.flat()),triVerts:new Uint32Array(mesh.faces.flat())});input.merge();const solid=new runtime.Manifold(input);
      expect(solid.status()).toBe('NoError');return solid;
    });
    try {
      const terrainMesh=meshForShape(children[0]);let underside=0;
      for(const face of terrainMesh.faces){const [a,b,c]=face.map(i=>terrainMesh.vertices[i]);if([a,b,c].every(p=>Math.abs(p[1])<1e-5))underside+=Math.abs((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]))/2;}
      expect(underside).toBeCloseTo(t.settings.width*t.settings.depth,2);
      const verticalHits=(child:typeof children[number],x:number,z:number)=>{
        const mesh=meshForShape(child),hits:number[]=[];
        for(const face of mesh.faces){const [a,b,c]=face.map(i=>mesh.vertices[i]),dx=b[0]-a[0],dz=b[2]-a[2],ex=c[0]-a[0],ez=c[2]-a[2],det=dx*ez-dz*ex;if(Math.abs(det)<1e-10)continue;
          const u=((x-a[0])*ez-(z-a[2])*ex)/det,v=(dx*(z-a[2])-dz*(x-a[0]))/det;
          if(u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7)hits.push(a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]));}
        return hits.sort((a,b)=>a-b).filter((h,i,all)=>i===0||h-all[i-1]>1e-5);
      };
      for(const [name,x]of [['Buildings',0],['Water',21],['Roads',-25]] as const){
        const hits=verticalHits(children.find(c=>c.name===name)!,x,0),support=verticalHits(children[0],x,0);
        expect(hits).toHaveLength(2);expect(support).toHaveLength(2);
        expect(support[0]).toBeCloseTo(0,5);expect(support[1]).toBeCloseTo(hits[0],4);
        if(name!=='Buildings')expect(hits[1]-hits[0]).toBeCloseTo(t.settings.colorDepth+(name==='Roads'?t.settings.features.roads.height:0),4);
      }
      for(let i=0;i<solids.length;i++)for(let j=i+1;j<solids.length;j++){const overlap=solids[i].intersect(solids[j]);expect(overlap.volume()).toBeCloseTo(0,4);overlap.delete();}}
    finally {solids.forEach(s=>s.delete());}
    const archive=unzipSync(await manufacturingArchive(t,generated)),files=unzipSync(archive['terrain-with-features.3mf']);
    const document=new JSDOM(strFromU8(files['3D/3dmodel.model']),{contentType:'text/xml'}).window.document;
    expect(document.querySelectorAll('build item')).toHaveLength(1);
    expect(document.querySelectorAll('components component')).toHaveLength(4);
    expect([...document.querySelectorAll('object mesh')]).toHaveLength(4);
  });
  it('keeps flat-water inserts shallow and preserves a thin terrain base',()=>{
    const t=defaultTerrain();t.settings.mode='print';t.settings.area={...dem.area};t.settings.depth=120;t.settings.resolution=17;t.settings.base=.6;t.settings.colorDepth=2;t.settings.waterStyle='flat';
    t.settings.features.water.height=3;
    const geometry=[[[-300,-200],[300,-200],[300,200],[-300,200]].map(([x,y])=>unproject(x,y,t.settings.area))];
    t.source={dem,features:[{id:'flat-lake',category:'water',polygon:true,tags:{natural:'water'},geometry}]};
    const generated=manufacture(t,'thin-flat-inlay',runtime),children=generated.patch.groupedShapes![0].groupedShapes!,water=children.find(c=>c.name==='Water')!;
    expect(water).toBeDefined();expect(water.elevation).toBeGreaterThanOrEqual(t.settings.base*.2-1e-5);
    expect(water.height).toBeCloseTo(t.settings.base*.4,4);
    expect(children[0].elevation).toBeCloseTo(0,5);
    for(const child of children){const analysis=validateClosedSolidTriangleSoup(child.importedMesh!.positions,child.name);expect(analysis.boundaryEdges).toBe(0);expect(analysis.nonManifoldEdges).toBe(0);}
  });
  it('covers DEM spikes and submerged land features without draining lakes or removing mapped islands',()=>{
    const t=defaultTerrain();t.settings.mode='print';t.settings.area={...dem.area};t.settings.depth=120;t.settings.resolution=9;t.settings.smoothing=0;
    // Analytical DEM perturbation is test-only: a false underwater peak must not
    // become an island. The map, not the DEM, identifies the true island.
    const elevations=Array(54).fill(100);elevations[0]=0;elevations[2*9+5]=300;
    t.settings.waterStyle='terrain'; // Legacy projects also get a physical lake surface.
    const geographic=(points:[number,number][])=>points.map(([x,y])=>unproject(x,y,t.settings.area));
    t.source={dem:{...dem,columns:9,rows:6,elevations},features:[
      {id:'lake',category:'water',polygon:true,tags:{natural:'water',ele:'100'},geometry:[geographic([[-500,-300],[500,-300],[500,300],[-500,300]]),geographic([[-70,-70],[70,-70],[70,70],[-70,70]])]},
      {id:'submerged-building',category:'buildings',polygon:true,tags:{name:'Submerged',height:'12'},geometry:[geographic([[-280,-30],[-220,-30],[-220,30],[-280,30]])]},
      {id:'island-building',category:'buildings',polygon:true,tags:{name:'Island',height:'12'},geometry:[geographic([[-30,-30],[30,-30],[30,30],[-30,30]])]},
    ]};
    const generated=manufacture(t,'lake-surface-regression',runtime),children=generated.patch.groupedShapes![0].groupedShapes!,lake=children.find(c=>c.name==='Water')!,building=children.find(c=>c.name==='Buildings')!;
    expect(building.width).toBeLessThan(8);expect(building.x).toBeCloseTo(0,4);
    const level=t.settings.base+t.settings.relief/3;
    const water=meshForShape(lake);expect(Math.max(...water.vertices.map(p=>p[1]))).toBeCloseTo(level,4);expect(lake.height).toBeCloseTo(t.settings.colorDepth,4);
    // No terrain top inside the lake footprint, except the explicit island hole.
    for(const [x,y,z]of meshForShape(children[0]).vertices){if(Math.abs(x)<59.9&&Math.abs(z)<35.9&&(Math.abs(x)>8.5||Math.abs(z)>8.5))expect(y).toBeLessThanOrEqual(level-t.settings.colorDepth+.001);}
    expect(meshForShape(children[0]).vertices.some(([x,y,z])=>Math.abs(x)<8.4&&Math.abs(z)<8.4&&y>level-.01)).toBe(true);
    t.settings.features.water.height=2;
    const edited=manufacture(t,'lake-surface-regression',runtime).patch.groupedShapes![0].groupedShapes!.find(c=>c.name==='Water')!;
    expect(edited.elevation).toBeCloseTo(lake.elevation,4);expect(edited.height).toBeCloseTo(lake.height,4);
  });
  it('writes valid SVG XML with closed cut paths in each layer',()=>{
    for(const part of result.parts){const document=new JSDOM(svg(part.paths,180,120),{contentType:'image/svg+xml'}).window.document;expect(document.documentElement.getAttribute('width')).toBe('180mm');const cut=[...document.querySelectorAll('g#cut path')];expect(cut.length).toBeGreaterThan(0);expect(cut.every(p=>p.getAttribute('d')?.endsWith('Z'))).toBe(true);}
  });
});
