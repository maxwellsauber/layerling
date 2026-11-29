import recordedDem from '../fixtures/terrain/lake-singletary-dem.json';
import { groupMarksOf } from '@/lib/groupMarks';
import { loadTextFonts } from '@/lib/textFonts';
import { beforeAll, describe, expect, it } from 'vitest';
import manifoldModule, { type ManifoldToplevel } from 'manifold-3d';
import { unzipSync, strFromU8 } from 'fflate';
import { defaultTerrain, hasOutdatedTerrain, generationKey, project, unproject, modelPoint, sample, preparedGrid, buildingHeight, type TerrainState, type Heightfield, type GeoFeature } from '@/lib/terrain/model';
import { terrainMesh, contourRings, area, containsPoint, clipLineToRings, clipSegment, layerThresholds } from '@/lib/terrain/geometry';
import { decodeTerrarium, parseOverpass } from '@/lib/terrain/acquisition';
import { manufacture } from '@/lib/terrain/manufacturing';
import { arrangeParts, dxf, svg, terrainArchive } from '@/lib/terrain/exports';
import { makeShapeFromAsset, terrainAsset } from '@/lib/shapeCatalog';
import { exportLylProject, importLylProject } from '@/lib/lylProject';
import { editorHistoryEntry } from '@/lib/editorHistory';
import type { WorkplaneShape } from '@/types/layerling';
import { DEFAULT_WORKPLANE_WORKSPACE } from '@/lib/workplaneSettings';
let runtime:ManifoldToplevel;
beforeAll(async()=>{runtime=await manifoldModule();runtime.setup();await loadTextFonts();});
/** Deliberately synthetic analytical fixture, test-only. Production acquisition never calls this. */
function fixture(values?:number[]):TerrainState {
  const state=defaultTerrain();state.settings.area={latitude:44.2706,longitude:-71.3033,width:6000,depth:4000};state.settings.width=180;state.settings.depth=120;state.settings.resolution=9;state.settings.smoothing=0;
  const elevations=values??Array.from({length:81},(_,i)=>100+20*(4-Math.abs(i%9-4))+15*(4-Math.abs(Math.floor(i/9)-4)));
  state.source={dem:{columns:9,rows:9,elevations,area:{...state.settings.area},attribution:'Synthetic unit-test grid only',acquired:'2026-11-24'}};
  return state;
}
function feature(category:GeoFeature['category'],geometry:[number,number][][],polygon=false,tags:Record<string,string>={}):GeoFeature {
  const s=fixture().settings;return {id:`test/${category}`,category,polygon,tags,geometry:geometry.map(r=>r.map(([x,y])=>unproject(x,y,s.area)))};
}
function checkMesh(mesh:ReturnType<typeof terrainMesh>) {
  const edges=new Map<string,number>();let volume=0;
  for(const [a,b,c] of mesh.faces){const p=mesh.vertices[a],q=mesh.vertices[b],r=mesh.vertices[c];volume+=(p[0]*(q[1]*r[2]-q[2]*r[1])-p[1]*(q[0]*r[2]-q[2]*r[0])+p[2]*(q[0]*r[1]-q[1]*r[0]))/6;for(const [i,j]of [[a,b],[b,c],[c,a]])edges.set(`${i}/${j}`,(edges.get(`${i}/${j}`)??0)+1);}
  expect(volume).toBeGreaterThan(0);for(const [edge,count]of edges){const [a,b]=edge.split('/');expect(count).toBe(1);expect(edges.get(`${b}/${a}`)).toBe(1);}
}
describe('shared geographic model',()=>{
  it('requires regeneration before exporting saved geometry from older generator revisions',()=>{const t=fixture(),shape={...makeShapeFromAsset(terrainAsset),terrain:t};t.generatedFor=JSON.stringify([t.settings,t.source!.dem.acquired,0]);expect(hasOutdatedTerrain([shape])).toBe(true);t.generatedFor=generationKey(t);expect(hasOutdatedTerrain([shape])).toBe(false);t.settings.colorDepth=1;expect(hasOutdatedTerrain([shape])).toBe(true);});

  it('round trips projected crop corners and preserves east/north orientation',()=>{const a=defaultTerrain().settings.area;for(const p of [[0,0],[3000,2000],[-3000,-2000]] as [number,number][]){const [lon,lat]=unproject(...p,a),q=project(lon,lat,a);expect(q[0]).toBeCloseTo(p[0],5);expect(q[1]).toBeCloseTo(p[1],5);}const p=modelPoint(...unproject(1000,1000,a),defaultTerrain().settings);expect(p[0]).toBeCloseTo(72);expect(p[1]).toBeCloseTo(72);});
  it('handles longitudes near the dateline without Cartesian degree distortion',()=>{const a={latitude:60,longitude:179.999,width:6000,depth:4000};const p=unproject(2000,1000,a);expect(project(...p,a)[0]).toBeCloseTo(2000,5);});
  it('decodes Terrarium and interpolates DEM without changing source samples',()=>{expect(decodeTerrarium(128,1,128)).toBe(1.5);const d=fixture().source!.dem;expect(sample(d,.5,.5)).toBe(240);const before=[...d.elevations];preparedGrid(d,{...fixture().settings,resolution:33});expect(d.elevations).toEqual(before);});
  it('rejects incomplete DEM samples and changed crop',()=>{const t=fixture();t.source!.dem.elevations[0]=NaN;expect(()=>preparedGrid(t.source!.dem,t.settings)).toThrow();const t2=fixture();t2.settings.area={...t2.settings.area,latitude:45};expect(()=>preparedGrid(t2.source!.dem,t2.settings)).toThrow(/crop/);});
  it('uses mapped heights, levels and explicit estimates',()=>{const s=defaultTerrain().settings;expect(buildingHeight(feature('buildings',[],true,{height:'12 m'}),s)).toEqual({meters:12,estimated:false});expect(buildingHeight(feature('buildings',[],true,{'building:levels':'4'}),s)).toEqual({meters:12,estimated:true});expect(buildingHeight(feature('buildings',[]),s).meters).toBe(9);});
  it('classifies OSM data across all requested categories',()=>{const tags=[{building:'yes'},{highway:'residential'},{waterway:'stream'},{highway:'path'},{railway:'rail'},{landuse:'forest'},{place:'town',name:'Real mapped name'}];const features=parseOverpass({elements:tags.map((tags,id)=>({type:'node',id,lat:44.27,lon:-71.3,tags}))});expect(new Set(features.map(f=>f.category)).size).toBe(7);expect(()=>parseOverpass({elements:[],remark:'timeout'})).toThrow(/Incomplete/);});
});
describe('terrain and material geometry',()=>{
  it('makes a consistently oriented watertight 180 × 120 × 24 mm terrain',()=>{const t=fixture(),d=preparedGrid(t.source!.dem,t.settings),mesh=terrainMesh(d,t.settings);checkMesh(mesh);for(const [axis,extent]of [[0,180],[1,24],[2,120]])expect(Math.max(...mesh.vertices.map(v=>v[axis]))-Math.min(...mesh.vertices.map(v=>v[axis]))).toBeCloseTo(extent);});
  it('flat terrain remains a valid solid and yields complete layers',()=>{const t=fixture(Array(81).fill(123)),mesh=terrainMesh(t.source!.dem,t.settings);checkMesh(mesh);const r=manufacture(t,'flat',runtime);expect(r.parts).toHaveLength(8);for(const p of r.parts)expect(p.paths.every(p=>p.closed)).toBe(true);});
  it('traces holes, disconnected peaks and crop registration',()=>{const t=fixture(),d=t.source!.dem;d.elevations=Array.from({length:81},(_,i)=>{const x=i%9,y=Math.floor(i/9);return x===4&&y===4?0:100;});const rings=contourRings(d,t.settings,50);expect(rings).toHaveLength(2);expect(rings.map(area).some(a=>a<0)).toBe(true);expect(rings.map(area).some(a=>a>0)).toBe(true);
    d.elevations=Array.from({length:81},(_,i)=>(i===20||i===60)?100:0);expect(contourRings(d,t.settings,50)).toHaveLength(2);
  });
  it('generates eight 3 mm registered layers and keeps both source-independent representations',()=>{const t=fixture(),r=manufacture(t,'terrain',runtime);expect(r.parts).toHaveLength(8);expect(r.patch.groupedShapes?.map(s=>s.name)).toEqual(['3D Print','Laser Cut']);const laser=r.patch.groupedShapes![1];expect(laser.height).toBeCloseTo(24);expect(laser.groupedShapes).toHaveLength(8);for(const p of r.parts)expect(p.paths.filter(p=>p.operation==='cut').every(p=>p.closed&&p.points.length>=3)).toBe(true);expect(layerThresholds(t.source!.dem,8)).toHaveLength(8);});
  it('clips engravings at hole boundaries and ignores duplicate ring vertices',()=>{
    const rings:[number,number][][]=[[[-10,-10],[10,-10],[10,10],[-10,10],[-10,-10]],[[-2,-2],[-2,2],[2,2],[2,-2],[-2,-2]]];
    expect(containsPoint(rings,[20,0])).toBe(false);expect(containsPoint(rings,[0,0])).toBe(false);
    expect(clipLineToRings([-20,0],[20,0],rings)).toEqual([[[-10,0],[-2,0]],[[2,0],[10,0]]]);
  });
  it('clips lines crossing the crop even when both endpoints are outside',()=>{expect(clipSegment([-200,0],[200,0],180,120)![0][0]).toBeCloseTo(-90);expect(clipSegment([-200,80],[200,80],180,120)).toBeNull();});
  it('checks alignment holes on every layer',()=>{const t=fixture();t.settings.holes=true;expect(()=>manufacture(t,'holes',runtime)).toThrow(/Alignment holes do not fit/);});
  it('integrates real-coordinate buildings, roads, water, trails, rail and parks into both outputs',()=>{
    const t=fixture();for(const cfg of Object.values(t.settings.features)){cfg.enabled=true;cfg.print='separate';}
    t.source!.features=[feature('buildings',[[[-100,-100],[100,-100],[100,100],[-100,100],[-100,-100]]],true,{height:'20'}),...(['roads','water','trails','railroads'] as const).map((c,i)=>feature(c,[[[-4000,i*100],[4000,i*100]]])),feature('parks',[[[-500,-500],[500,-500],[500,500],[-500,500],[-500,-500]]],true)];
    const r=manufacture(t,'features',runtime),print=r.patch.groupedShapes![0];expect(print.groupedShapes!.length).toBe(7);expect(r.parts.some(p=>p.paths.some(p=>p.featureId==='test/roads'))).toBe(true);expect(r.parts.some(p=>p.paths.some(p=>p.featureId==='test/buildings'))).toBe(true);
  });
  it('uses the existing text outlines for geographic labels and exposed layer numbers',()=>{
    const t=fixture();t.settings.layerNumbers=true;t.settings.features.labels.enabled=true;t.source!.features=[feature('labels',[[[0,0]]],false,{name:'Mount Washington'})];
    const r=manufacture(t,'labels',runtime);expect(r.parts.some(p=>p.paths.some(p=>p.operation==='engrave'))).toBe(true);expect(r.parts.some(p=>p.paths.some(p=>p.featureId==='test/labels'))).toBe(true);expect(r.patch.groupedShapes![0].groupedShapes!.some(p=>p.name.startsWith('labels:'))).toBe(false); // raised labels are fused into the terrain
  });
  it('creates a stepped solid whose maximum height matches the configured relief',()=>{const t=fixture();t.settings.stepped=true;const r=manufacture(t,'stepped',runtime);expect(r.printable!.height).toBeCloseTo(24);});
  it('does not cut water openings by default and only applies kerf to exports',()=>{const t=fixture();const a=manufacture(t,'a',runtime);t.settings.kerf=.2;const b=manufacture(t,'a',runtime);expect(a.patch.groupedShapes![1].groupedShapes![0].importedMesh!.positions).toEqual(b.patch.groupedShapes![1].groupedShapes![0].importedMesh!.positions);expect(Math.abs(area(b.parts[0].paths[0].points))).toBeGreaterThan(Math.abs(area(a.parts[0].paths[0].points)));});
});
describe('integration and manufacturing exports',()=>{
  it('defaults new terrain objects to the selected portrait Lake Singletary crop',()=>{const t=defaultTerrain(),shape=makeShapeFromAsset(terrainAsset);expect(t.settings.area).toEqual({latitude:42.16066053693279,longitude:-71.78144584088392,width:2500,depth:3200});expect(shape.depth).toBeCloseTo(230.4);expect(t.settings.width/t.settings.depth).toBeCloseTo(2500/3200);});
  it('adds a native parametric source object',()=>{const s=makeShapeFromAsset(terrainAsset);expect(s.terrain?.settings.mode).toBe('both');expect(s.width).toBe(180);});
  it('exports millimeter SVG, DXF layers and nonoverlapping cut sheets',()=>{const t=fixture(),r=manufacture(t,'export',runtime),files=unzipSync(terrainArchive(t,r));expect(Object.keys(files).filter(f=>f.endsWith('.svg')&&!f.startsWith('cut-sheet'))).toHaveLength(8);const drawing=strFromU8(files[Object.keys(files).find(f=>f.endsWith('.svg'))!]);expect(drawing).toContain('width="180mm"');expect(drawing).toContain('id="cut"');expect(dxf(r.parts[0].paths)).toContain('$INSUNITS\n70\n4');expect(svg(r.parts[0].paths,180,120)).toContain(' Z');const sheets=arrangeParts(r.parts,600,400,5);expect(sheets.flat()).toHaveLength(8);for(const sheet of sheets){for(let i=0;i<sheet.length;i++)for(let j=i+1;j<sheet.length;j++){const a=sheet[i],b=sheet[j];const pts=(v:typeof a)=>v.part.paths.flatMap(p=>p.points.map(([x,y])=>[x+v.x,y+v.y]));const ap=pts(a),bp=pts(b);expect(Math.max(...ap.map(p=>p[0]))<=Math.min(...bp.map(p=>p[0]))||Math.max(...bp.map(p=>p[0]))<=Math.min(...ap.map(p=>p[0]))||Math.max(...ap.map(p=>p[1]))<=Math.min(...bp.map(p=>p[1]))||Math.max(...bp.map(p=>p[1]))<=Math.min(...ap.map(p=>p[1]))).toBe(true);}}});
  it('manufactures the recorded Lake Singletary DEM as a valid 24 mm solid and eight registered layers',()=>{
    const t=defaultTerrain();t.settings.area={...recordedDem.area};t.settings.depth=t.settings.width*recordedDem.area.depth/recordedDem.area.width;t.source={dem:recordedDem};
    const d=preparedGrid(t.source.dem,t.settings);checkMesh(terrainMesh(d,t.settings));const result=manufacture(t,'singletary-recorded',runtime);
    expect(result.printable!.height).toBeCloseTo(24);expect(result.parts).toHaveLength(8);expect(Math.min(...d.elevations)).toBeGreaterThan(150);expect(Math.max(...d.elevations)).toBeLessThan(220);
  });
  it('reuses a larger DEM when cropping and keeps print/laser parameter effects independent',()=>{
    const t=fixture();t.settings.area={...t.settings.area,width:3000,depth:2000};const a=manufacture(t,'crop',runtime);t.settings.relief=42;const b=manufacture(t,'crop',runtime);expect(b.parts).toBe(a.parts);expect(b.printable!.height).toBeCloseTo(45);t.settings.thickness=4;const c=manufacture(t,'crop',runtime);expect(c.printable).toBe(b.printable);expect(c.patch.groupedShapes![1].height).toBeCloseTo(32);
  });
  it('produces fitted water openings and separate inserts only when explicitly requested',()=>{
    const t=fixture(Array(81).fill(120));t.settings.features.water.laser='insert';t.settings.insertClearance=.2;
    t.source!.features=[feature('water',[[[-400,-400],[400,-400],[400,400],[-400,400],[-400,-400]]],true,{natural:'water'})];
    const r=manufacture(t,'insert',runtime),base=r.parts.find(p=>p.name.startsWith('Layer 08'))!,insert=r.parts.find(p=>p.name.startsWith('water '))!;
    expect(base.paths.filter(p=>p.operation==='cut')).toHaveLength(2);expect(insert.paths.every(p=>p.closed)).toBe(true);expect(Math.abs(area(insert.paths[0].points))).toBeLessThan(24*24);
    t.settings.features.water.laser='engrave';expect(manufacture(t,'engraved',runtime).parts).toHaveLength(8);
  });
  it('skips imported roads and streams entirely outside the crop without passing empty polygons to the kernel',()=>{
    const t=fixture();t.source!.features=[feature('roads',[[[10000,10000],[12000,12000]]]),feature('water',[[[-12000,10000],[-10000,12000]]])];
    const result=manufacture(t,'outside-crop',runtime);
    expect(result.parts).toHaveLength(8);expect(result.patch.groupedShapes).toHaveLength(2);
    expect(result.patch.groupedShapes![0].groupedShapes).toHaveLength(1);
  });
  it('keeps closed road loops as buffered centerlines rather than filled plazas',()=>{
    const features=parseOverpass({elements:[{type:'way',id:1,tags:{highway:'residential'},geometry:[{lon:-71.78,lat:42.17},{lon:-71.77,lat:42.17},{lon:-71.77,lat:42.16},{lon:-71.78,lat:42.17}]}]});expect(features[0].polygon).toBe(false);
  });
  it('uses manual elevation intervals only where enough real elevation range is available',()=>{const t=fixture();t.settings.elevationInterval=10;expect(manufacture(t,'manual-interval',runtime).parts).toHaveLength(8);t.settings.elevationInterval=100;expect(()=>manufacture(t,'manual-interval',runtime)).toThrow(/interval is too large/);});
  it('retains a closed base under water recesses even with a thin substrate',()=>{const t=fixture(Array(81).fill(120));t.settings.base=.2;t.source!.features=[feature('water',[[[-1000,-1000],[1000,-1000],[1000,1000],[-1000,1000],[-1000,-1000]]],true)];const r=manufacture(t,'thin-base',runtime);expect(r.printable!.height).toBeCloseTo(.2);expect(r.printable!.importedMesh!.positions.length).toBeGreaterThan(0);});
  it('preserves the geographic generator when closing an editable bundle',()=>{const t=fixture(),r=manufacture(t,'marks',runtime);expect(groupMarksOf(r.patch as WorkplaneShape).terrain?.source).toEqual(t.source);});
  it('round trips map data imported before elevation without requiring a DEM',async()=>{
    const t=defaultTerrain();t.mapData={features:[feature('buildings',[[[0,0],[100,0],[100,100],[0,0]]],true,{height:'9'})],featureSource:'Local map import: map.geojson',featureAcquired:'2026-11-24'};
    const shape={...makeShapeFromAsset(terrainAsset),terrain:t};
    const archive=await exportLylProject({projectId:'map-only-source',projectName:'Map import',createdAt:1700000000000,modifiedAt:1700000000001,shapes:[shape],history:[],historyIndex:0,assets:[],snapGrid:1,placementElevation:0,workspace:DEFAULT_WORKPLANE_WORKSPACE} as Parameters<typeof exportLylProject>[0]);
    const restored=await importLylProject(archive);expect(restored.shapes[0].terrain!.source).toBeUndefined();expect(restored.shapes[0].terrain!.mapData).toEqual(t.mapData);
  });
  it('round trips source grid, map identity, parameters and generated children through .lyl',async()=>{
    const t=fixture(),r=manufacture(t,'saved',runtime),shape={...makeShapeFromAsset(terrainAsset),...r.patch},history=[editorHistoryEntry([shape],[])];
    const archive=await exportLylProject({projectId:'terrain-test',projectName:'Terrain',createdAt:1700000000000,modifiedAt:1700000000001,shapes:[shape],history,historyIndex:0,assets:[],snapGrid:1,placementElevation:0,workspace:DEFAULT_WORKPLANE_WORKSPACE} as Parameters<typeof exportLylProject>[0]);
    const restored=await importLylProject(archive);expect(restored.shapes[0].terrain?.settings).toEqual(t.settings);expect(restored.shapes[0].terrain?.source).toEqual(t.source);expect(restored.shapes[0].groupedShapes).toHaveLength(2);
  });
});
