import { validateFrameAssembly, type CornerAssembly, type CornerBlockSettings } from './frameAssembly';
import { boundedCache, gridKey } from './cache';
/** Source coordinates are WGS84; local plane is spherical azimuthal equidistant, east/north. */
export type Point = [number, number];
export type Category = 'buildings' | 'roads' | 'water' | 'trails' | 'railroads' | 'parks' | 'labels';
export type GeoArea = { latitude: number; longitude: number; width: number; depth: number };
export type Heightfield = { columns: number; rows: number; elevations: number[]; area: GeoArea; attribution: string; acquired: string };
export type GeoFeature = { id: string; category: Category; geometry: Point[][]; polygon: boolean; tags: Record<string,string> };
export type TerrainSource = { dem: Heightfield; features?: GeoFeature[]; featureAttribution?: string; featureArea?: GeoArea; featureSource?:string; featureAcquired?:string };
export type FeatureSettings = { enabled: boolean; visible: boolean; width: number; height: number; print: 'raised' | 'recessed' | 'separate' | 'outline'; laser: 'engrave' | 'cut' | 'overlay' | 'insert' };
export type TerrainFrameSettings = {
  miterRelief?:{enabled:boolean;depth:number;contactBand:number}; cornerAssembly?:CornerAssembly; cornerBlock?:CornerBlockSettings;
  enabled:boolean; rimWidth:number; rimThickness:number; profileWidth:number;
  acrylicThickness:number; coverGap:number; clearance:number; clipClearance:number; clipShoulderPull?:number;
  maxRailLength:number; showAcrylic:boolean; wallHanger:boolean; hangerEdges:('north'|'east'|'south'|'west')[];
};
export const DEFAULT_TERRAIN_FRAME:TerrainFrameSettings={enabled:false,rimWidth:4,rimThickness:3,profileWidth:26,acrylicThickness:3,coverGap:3,clearance:.2,clipClearance:.15,maxRailLength:220,showAcrylic:true,wallHanger:false,hangerEdges:['north']};
export type TerrainSettings = {
  area: GeoArea; placeName?:string; mode: 'print' | 'laser' | 'both'; width: number; depth: number;
  cornerRadius: number; colorDepth: number; base: number; relief: number; exaggeration: number; resolution: number; smoothing: number; stepped: boolean;
  elevationMin:number|null; elevationMax:number|null; elevationInterval:number; layers: number; thickness: number; kerf: number; minimumFeature: number;
  holes: boolean; holeDiameter: number; holeInset: number; sheetWidth: number; sheetDepth: number; spacing: number;
  roadClasses:'all'|'major'|'residential'|'service'; featureTolerance:number; waterStyle:'terrain'|'flat'; insertClearance:number; hatchParks:boolean; hatchSpacing:number; exploded: boolean; layerNumbers: boolean; contourTolerance: number; labelSize: number; labelFont: string; labelFilter: string;
  buildingMode: 'mapped' | 'uniform' | 'footprint'; buildingDefault: number; floorHeight: number; buildingScale: number; buildingCap: number; mergeBuildings: boolean;
  frame:TerrainFrameSettings;
  features: Record<Category,FeatureSettings>;
};
/** mapData holds an independent import until elevation is loaded; existing source fields stay compatible. */
export type TerrainState = { version: 1; settings: TerrainSettings; source?: TerrainSource; mapData?: Omit<TerrainSource,'dem'>; generatedFor?: string };
export const categories: Category[] = ['buildings','roads','water','trails','railroads','parks','labels'];
export function defaultTerrain(): TerrainState {
  return { version: 1, settings: {
    area: { latitude:42.16066053693279, longitude:-71.78144584088392, width:2500, depth:3200 }, placeName:'Lake Singletary, Massachusetts', mode:'both', width:180, depth:230.4,
    cornerRadius:0, colorDepth:.8, base:3, relief:21, exaggeration:1, resolution:65, smoothing:1, stepped:false,
    elevationMin:null, elevationMax:null, elevationInterval:0, layers:8, thickness:3, kerf:0, minimumFeature:0.15, holes:false, holeDiameter:3, holeInset:6,
    sheetWidth:600, sheetDepth:400, spacing:5, roadClasses:'all', featureTolerance:0.05, waterStyle:'flat', insertClearance:0.15, hatchParks:false, hatchSpacing:1, exploded:false, layerNumbers:false, contourTolerance:0.05, labelSize:3, labelFont:"Sans", labelFilter:"",
    buildingMode:'mapped', buildingDefault:9, floorHeight:3, buildingScale:1, buildingCap:0, mergeBuildings:false,
    frame:{...DEFAULT_TERRAIN_FRAME},
    features:Object.fromEntries(categories.map(category=>[category,{ enabled:['buildings','roads','water'].includes(category), visible:true, width:category==='roads'?0.8:0.5, height:0.6, print:category==='water'?'recessed':'raised', laser:'engrave' }])) as Record<Category,FeatureSettings>,
  }};
}
const R=6371008.8, RAD=Math.PI/180;
export function validateArea(a: GeoArea) {
  if (![a.latitude,a.longitude,a.width,a.depth].every(Number.isFinite) || Math.abs(a.latitude)>80 || Math.abs(a.longitude)>180 || a.width<10 || a.depth<10 || a.width>50000 || a.depth>50000) throw new Error('Use coordinates within ±80° latitude and coverage between 10 m and 50 km.');
}
export function project(lon: number, lat: number, a: GeoArea): Point {
  const p=lat*RAD, p0=a.latitude*RAD, dl=((lon-a.longitude+540)%360-180)*RAD;
  const cos=Math.max(-1,Math.min(1,Math.sin(p0)*Math.sin(p)+Math.cos(p0)*Math.cos(p)*Math.cos(dl)));
  const c=Math.acos(cos), k=c<1e-10?1:c/Math.sin(c);
  return [R*k*Math.cos(p)*Math.sin(dl),R*k*(Math.cos(p0)*Math.sin(p)-Math.sin(p0)*Math.cos(p)*Math.cos(dl))];
}
export function unproject(x:number,y:number,a:GeoArea):Point {
  const rho=Math.hypot(x,y), c=rho/R, p0=a.latitude*RAD;
  if(rho<1e-9)return [a.longitude,a.latitude];
  return [((a.longitude+Math.atan2(x*Math.sin(c),rho*Math.cos(p0)*Math.cos(c)-y*Math.sin(p0)*Math.sin(c))/RAD+540)%360)-180,
    Math.asin(Math.cos(c)*Math.sin(p0)+y*Math.sin(c)*Math.cos(p0)/rho)/RAD];
}
export function modelPoint(lon:number,lat:number,s:TerrainSettings):Point {
  const [x,y]=project(lon,lat,s.area); return [x*s.width/s.area.width,y*s.depth/s.area.depth];
}
/** Physical frame settings shared by terrain and standalone displays. */
export function validateFrameSettings(f:TerrainFrameSettings){
  validateFrameAssembly(f);
  if(!Number.isFinite(f.clipShoulderPull??.2)||(f.clipShoulderPull??.2)<0||(f.clipShoulderPull??.2)>.4)throw Error('Retaining shoulder pull must be 0–0.4 mm per clip end.');
  if(![f.rimWidth,f.rimThickness,f.profileWidth,f.acrylicThickness,f.coverGap,f.clearance,f.clipClearance,f.maxRailLength].every(Number.isFinite)||f.rimWidth<2||f.rimWidth>10||f.rimThickness<1||f.rimThickness>10||f.profileWidth<14||f.profileWidth>50||f.profileWidth<f.rimWidth+7||f.acrylicThickness<1||f.acrylicThickness>10||f.coverGap<1||f.coverGap>100||f.clearance<.1||f.clearance>.4||f.clipClearance<.05||f.clipClearance>.3||f.maxRailLength<60||f.maxRailLength>1000)throw new Error('Invalid frame dimensions or connector clearances.');
  if(!Array.isArray(f.hangerEdges)||f.hangerEdges.some(edge=>!['north','east','south','west'].includes(edge)))throw new Error('Invalid frame hanger edges.');
  if(f.enabled&&f.profileWidth<Math.max(26,f.rimWidth+f.clearance+21))throw new Error('Widen the frame face for the hidden fork tunnels and alignment keys.');
  if(f.enabled&&f.wallHanger&&f.profileWidth<Math.max(20,f.rimWidth+f.clearance+15))throw new Error('Widen the frame face to fit the keyhole hanger clear of the panel grooves.');
}
export function validateSettings(s:TerrainSettings) {
  validateArea(s.area);
  const f={...DEFAULT_TERRAIN_FRAME,...s.frame};
  validateFrameSettings(f);
  if(f.enabled&&s.mode!=='laser'&&s.base<f.rimThickness)throw new Error('The terrain base must be at least as thick as the mounting rim.');
  if(f.enabled&&s.mode!=='print'&&s.exploded)throw new Error('Use an assembled laser stack when the display frame is enabled.');

  if(!['print','laser','both'].includes(s.mode)||!['all','major','residential','service'].includes(s.roadClasses)||!['terrain','flat'].includes(s.waterStyle))throw new Error('Unknown terrain output setting.');
  if (![s.colorDepth,s.width,s.depth,s.base,s.relief,s.exaggeration,s.resolution,s.layers,s.thickness,s.kerf,s.minimumFeature,s.sheetWidth,s.sheetDepth,s.spacing,s.holeDiameter,s.holeInset,s.buildingDefault,s.floorHeight,s.buildingScale,s.buildingCap].every(Number.isFinite)) throw new Error('Terrain settings must be finite numbers.');
  if(!Number.isFinite(s.cornerRadius)||s.cornerRadius<0||s.cornerRadius>=Math.min(s.width,s.depth)/2)throw new Error('Corner radius must be nonnegative and smaller than half the shorter map side.');
  if(s.colorDepth<=0||s.colorDepth>10||s.width<=0||s.depth<=0||s.base<=0||s.relief<0||s.exaggeration<=0||s.layers<1||s.layers>64||!Number.isInteger(s.layers)||s.thickness<=0||s.resolution<3||s.resolution>257||!Number.isInteger(s.resolution)||s.minimumFeature<0||s.spacing<0)throw new Error('Invalid terrain dimensions, resolution or layer settings.');
  for(const cfg of Object.values(s.features))if(!['raised','recessed','separate','outline'].includes(cfg.print)||!['engrave','cut','overlay','insert'].includes(cfg.laser)||!Number.isFinite(cfg.width)||cfg.width<=0||!Number.isFinite(cfg.height)||cfg.height<=0)throw new Error('Feature widths and heights must be positive.');
  if(!Number.isInteger(s.smoothing)||s.smoothing<0||s.smoothing>10||!Number.isFinite(s.contourTolerance)||s.contourTolerance<0||s.contourTolerance>2||!Number.isFinite(s.labelSize)||s.labelSize<.5||s.labelSize>30||s.sheetWidth<=0||s.sheetDepth<=0)throw new Error('Invalid smoothing, contour, label or cut-sheet setting.');
  if(!Number.isFinite(s.featureTolerance)||s.featureTolerance<0||s.featureTolerance>2)throw new Error('Invalid map feature simplification tolerance.');
  if(!Number.isFinite(s.insertClearance)||s.insertClearance<0||s.insertClearance>2||!Number.isFinite(s.hatchSpacing)||s.hatchSpacing<.2||s.hatchSpacing>20)throw new Error('Invalid insert clearance or hatch spacing.');
  if(!Number.isFinite(s.elevationInterval)||s.elevationInterval<0||(s.elevationMin!==null&&!Number.isFinite(s.elevationMin))||(s.elevationMax!==null&&!Number.isFinite(s.elevationMax))||(s.elevationMin!==null&&s.elevationMax!==null&&s.elevationMin>=s.elevationMax))throw new Error('Invalid elevation limits or interval.');
  if(!['mapped','uniform','footprint'].includes(s.buildingMode)||s.buildingDefault<=0||s.floorHeight<=0||s.buildingScale<=0||s.buildingCap<0)throw new Error('Invalid building height settings.');
  if(s.kerf<0||s.kerf>2)throw new Error('Kerf must be between 0 and 2 mm.');
  if(Math.abs(s.width/s.depth-s.area.width/s.area.depth)>0.001)throw new Error('Physical and geographic aspect ratios must match to preserve geographic proportions.');
}
export function validateHeightfield(d:Heightfield) {
  validateArea(d.area);
  if(!Array.isArray(d.elevations)||typeof d.attribution!=='string'||typeof d.acquired!=='string')throw new Error('DEM requires elevations, attribution and acquired metadata.');
  if(!Number.isInteger(d.columns)||!Number.isInteger(d.rows)||d.columns<2||d.rows<2||d.columns>1025||d.rows>1025||d.elevations.length!==d.columns*d.rows||!d.elevations.every(v=>Number.isFinite(v)&&v>=-12000&&v<=10000))throw new Error('DEM must contain a complete finite grid (2–1025 rows/columns), in meters, ordered south to north.');
}
export function sample(d:Heightfield,u:number,v:number) {
  const x=Math.max(0,Math.min(1,u))*(d.columns-1), y=Math.max(0,Math.min(1,v))*(d.rows-1);
  const i=Math.min(d.columns-2,Math.floor(x)), j=Math.min(d.rows-2,Math.floor(y)), a=x-i,b=y-j;
  const z=(dx:number,dy:number)=>d.elevations[(j+dy)*d.columns+i+dx];
  return (z(0,0)*(1-a)+z(1,0)*a)*(1-b)+(z(0,1)*(1-a)+z(1,1)*a)*b;
}
const grids=boundedCache<Heightfield>();
export function areaContains(outer:GeoArea,inner:GeoArea):boolean {
  return [-1,1].every(x=>[-1,1].every(y=>{const [lon,lat]=unproject(x*inner.width/2,y*inner.depth/2,inner),[east,north]=project(lon,lat,outer);return Math.abs(east)<=outer.width/2+.001&&Math.abs(north)<=outer.depth/2+.001;}));
}
export function preparedGrid(d:Heightfield,s:TerrainSettings):Heightfield {
  validateHeightfield(d); validateSettings(s);
  if(!areaContains(d.area,s.area))throw new Error('Geographic crop changed. Fetch or import elevation for the new crop.');
  return grids(JSON.stringify([gridKey(d),d.area,s.area,s.resolution,s.width/s.depth,s.smoothing,s.elevationMin,s.elevationMax]),()=>{
  const columns=s.width>=s.depth?s.resolution:Math.max(3,Math.round((s.resolution-1)*s.width/s.depth)+1), rows=s.depth>=s.width?s.resolution:Math.max(3,Math.round((s.resolution-1)*s.depth/s.width)+1);
  let elevations=Array.from({length:columns*rows},(_,i)=>{
    const x=((i%columns)/(columns-1)-.5)*s.area.width,y=(Math.floor(i/columns)/(rows-1)-.5)*s.area.depth;
    const [lon,lat]=unproject(x,y,s.area),[east,north]=project(lon,lat,d.area);
    return Math.max(s.elevationMin??-Infinity,Math.min(s.elevationMax??Infinity,sample(d,east/d.area.width+.5,north/d.area.depth+.5)));
  });
  for(let pass=0;pass<s.smoothing;pass++) {
    const previous=elevations; elevations=previous.map((v,i)=>{ const x=i%columns,y=Math.floor(i/columns); if(x===0||y===0||x===columns-1||y===rows-1)return v; return (v*4+previous[i-1]+previous[i+1]+previous[i-columns]+previous[i+columns])/8; });
  }
  return {...d,area:s.area,columns,rows,elevations};
  },grid=>grid.elevations.length*8);
}
const ranges=new WeakMap<Heightfield,{samples:number[];range:Point}>();
export function elevationRange(d:Heightfield):Point {const cached=ranges.get(d);if(cached?.samples===d.elevations)return cached.range;let low=Infinity,high=-Infinity;for(const z of d.elevations){low=Math.min(low,z);high=Math.max(high,z);}const range:Point=[low,high];ranges.set(d,{samples:d.elevations,range});return range;}
/** Piecewise planar sampling matches the two triangles used in each terrain mesh cell. */
export function sampleTriangulated(d:Heightfield,u:number,v:number):number {
  const x=Math.max(0,Math.min(1,u))*(d.columns-1),y=Math.max(0,Math.min(1,v))*(d.rows-1);
  const i=Math.min(d.columns-2,Math.floor(x)),j=Math.min(d.rows-2,Math.floor(y)),a=x-i,b=y-j;
  const z00=d.elevations[j*d.columns+i],z10=d.elevations[j*d.columns+i+1],z01=d.elevations[(j+1)*d.columns+i],z11=d.elevations[(j+1)*d.columns+i+1];
  return b<=a?z00*(1-a)+z10*(a-b)+z11*b:z00*(1-b)+z11*a+z01*(b-a);
}
export function reliefAt(d:Heightfield,s:TerrainSettings,x:number,y:number) {
  const [lo,hi]=elevationRange(d), e=sampleTriangulated(d,x/s.width+0.5,y/s.depth+0.5);
  let t=hi===lo?0:(e-lo)/(hi-lo);if(s.stepped){const band=hi===lo?s.layers-1:Math.min(s.layers-1,Math.floor((e-lo)/(s.elevationInterval>0?s.elevationInterval:(hi-lo)/s.layers)));t=band/Math.max(1,s.layers-1);}
  return s.base+t*s.relief*s.exaggeration;
}
export function buildingHeight(f:GeoFeature,s:TerrainSettings):{meters:number;estimated:boolean} {
  const parse=(v?:string)=>v&&/^\s*\d+(\.\d+)?\s*(m|meters|metres)?\s*$/.test(v)?parseFloat(v):undefined;
  const actual=parse(f.tags.height), levels=parse(f.tags['building:levels']);
  let meters=s.buildingMode==='uniform'?s.buildingDefault:actual??(levels?levels*s.floorHeight:s.buildingDefault);
  meters*=s.buildingScale; if(s.buildingCap>0)meters=Math.min(meters,s.buildingCap);
  return {meters,estimated:s.buildingMode==='uniform'||actual===undefined};
}

/** The existing project-variable resolver uses these fields through the inspector adapter. */
export const TERRAIN_PARAMETERS = {terrainWidth:'width',terrainRelief:'relief',terrainThickness:'thickness',terrainLayers:'layers'} as const;
export function terrainParameterPatch(shape:import('@/types/layerling').WorkplaneShape,field:string,value:number):Partial<import('@/types/layerling').WorkplaneShape> {
  const key=TERRAIN_PARAMETERS[field as keyof typeof TERRAIN_PARAMETERS];
  if(!shape.terrain||!key||!Number.isFinite(value))throw new Error('Unsupported terrain parameter.');
  const settings={...normalizeTerrain(shape.terrain).settings,[key]:value,...(key==='width'?{depth:value*shape.terrain.settings.area.depth/shape.terrain.settings.area.width}:{})};
  validateSettings(settings);return {terrain:{...shape.terrain,settings}};
}
export const TERRAIN_GEOMETRY_REVISION='flat-building-footings-4';
export function generationKey(state:TerrainState) {return JSON.stringify([TERRAIN_GEOMETRY_REVISION,...(state.settings.frame?.enabled?['internal-frame-forks-v4']:[]),state.settings,state.source?.dem.acquired,state.source?.features?.length]);}

/** Do not silently export geometry generated by an older terrain algorithm. */
export function hasOutdatedTerrain(shapes:readonly import('@/types/layerling').WorkplaneShape[]):boolean {
  return shapes.some(shape=>!shape.hidden&&(!!shape.terrain&&shape.terrain.generatedFor!==generationKey(normalizeTerrain(shape.terrain))||hasOutdatedTerrain(shape.groupedShapes??[])));
}
export const TERRAIN_REGENERATE_NOTICE='Topographic Terrain geometry is out of date. Regenerate terrain and features before exporting.';

/** New settings receive defaults when reopening projects created by earlier generator revisions. */
export function normalizeTerrain(state:TerrainState):TerrainState {
  const defaults=defaultTerrain(),frame={...defaults.settings.frame,...state.settings.frame};
  if(frame.enabled)frame.profileWidth=Math.max(frame.profileWidth,26,frame.rimWidth+frame.clearance+21);
  return {...state,settings:{...defaults.settings,...state.settings,frame,features:Object.fromEntries(categories.map(c=>[c,{...defaults.settings.features[c],...state.settings.features?.[c]}])) as TerrainSettings['features']}};
}

export function validateTerrain(raw:unknown):asserts raw is TerrainState {
  if(!raw||typeof raw!=='object'||(raw as TerrainState).version!==1||!(raw as TerrainState).settings||typeof (raw as TerrainState).settings!=='object')throw new Error('Invalid Topographic Terrain project data.');
  const state=normalizeTerrain(raw as TerrainState);validateSettings(state.settings);
  if(state.source)validateHeightfield(state.source.dem);
  for(const map of [state.source,state.mapData]){
    if(!map)continue;
    if(map.featureArea)validateArea(map.featureArea);
    if(map.features!==undefined){
      if(!Array.isArray(map.features)||map.features.length>100000)throw new Error('Invalid geographic features.');
      let count=0;
      for(const f of map.features){
        if(!f||!categories.includes(f.category)||typeof f.id!=='string'||!Array.isArray(f.geometry)||!f.tags||typeof f.tags!=='object'||Object.values(f.tags).some(v=>typeof v!=='string'||v.length>4096))throw new Error('Invalid geographic feature metadata.');
        for(const ring of f.geometry){if(!Array.isArray(ring))throw new Error('Invalid geographic feature coordinates.');count+=ring.length;for(const p of ring)if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)||Math.abs(p[0])>180||Math.abs(p[1])>90)throw new Error('Invalid geographic feature coordinates.');}
        if(count>2_000_000)throw new Error('Geographic source exceeds two million vertices. Use a smaller crop.');
      }
    }
  }
}
