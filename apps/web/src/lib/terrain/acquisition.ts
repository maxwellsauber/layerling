import { unproject, validateArea, validateHeightfield, type GeoArea, type GeoFeature, type Heightfield, type Point, type Category } from './model';
export const DEM_ATTRIBUTION='Elevation: Mapzen / AWS Terrain Tiles. US 3DEP, GMTED2010 and SRTM courtesy of the U.S. Geological Survey; global ETOPO1: NOAA. ArcticDEM: DigitalGlobe imagery, NSF awards 1043681, 1559691, 1542736. Australia © Commonwealth of Australia (Geoscience Australia) 2017. Austria © offene Daten Österreichs. Canada: Open Government Licence – Canada. Europe: Copernicus / EU-DEM funded by the European Union. Mexico: INEGI Continental relief 2016. New Zealand © Crown copyright / LINZ and New Zealand Government. Norway © Kartverket. UK © Environment Agency copyright/database right 2015. Source licenses: https://github.com/tilezen/joerd/blob/master/docs/attribution.md';
export const OSM_ATTRIBUTION='© OpenStreetMap contributors, ODbL 1.0 https://www.openstreetmap.org/copyright';
const memory=new Map<string,{value:unknown;bytes:number}>();let memoryBytes=0;
function remember(key:string,value:unknown){const bytes=JSON.stringify(value).length*2;if(bytes>24_000_000)return;while(memoryBytes+bytes>24_000_000&&memory.size){const [id,old]=memory.entries().next().value!;memory.delete(id);memoryBytes-=old.bytes;}const old=memory.get(key);if(old)memoryBytes-=old.bytes;memory.set(key,{value,bytes});memoryBytes+=bytes;}
const CACHE='layerling-geographic-source-v1';
async function cached<T>(key:string,load:()=>Promise<T>):Promise<T> {
  const hit=memory.get(key);if(hit){memory.delete(key);memory.set(key,hit);return hit.value as T;}
  let cache:Cache|undefined;
  const url=`https://layerling.invalid/geographic/${encodeURIComponent(key)}`;
  try { if(typeof caches!=='undefined'){cache=await caches.open(CACHE);const hit=await cache.match(url);if(hit){const value=await hit.json() as T;remember(key,value);return value;}} }catch {/* Private browsing may disable persistent caches. */}
  const value=await load();remember(key,value);
  try {await cache?.put(url,new Response(JSON.stringify(value),{headers:{'Content-Type':'application/json'}}));}catch {/* Session cache still works when storage is full. */}
  return value;
}
const cooldowns=new Map<string,number>();
async function request(url:string,signal?:AbortSignal,init?:RequestInit) {
  const host=new URL(url).host,wait=cooldowns.get(host)??0;if(wait>Date.now())throw new Error(`Source rate limit: retry in ${Math.ceil((wait-Date.now())/1000)} seconds.`);
  let response:Response;
  try {response=await fetch(url,{...init,signal:signal?AbortSignal.any([signal,AbortSignal.timeout(45000)]):AbortSignal.timeout(45000)});}catch(error){if(signal?.aborted)throw error;throw new Error('Geographic source unavailable (offline, timeout, or CORS). Use cached data or import local data.');}
  if(response.status===429||response.status===406){const retry=response.headers.get('Retry-After'),seconds=retry&&/^\d+$/.test(retry)?Number(retry):retry?Math.max(1,(Date.parse(retry)-Date.now())/1000):60;cooldowns.set(host,Date.now()+(Number.isFinite(seconds)?seconds:60)*1000);throw new Error('Source rate limit reached. Wait before retrying; cached data remains available.');}
  if(response.status===503||response.status===504)throw new Error('Geographic service is busy or timed out. Try another provider or a local extract.');
  if(!response.ok)throw new Error(`Geographic source returned HTTP ${response.status}.`);
  return response;
}
export function tileCoordinate(lon:number,lat:number,zoom:number):Point {
  const n=2**zoom,p=lat*Math.PI/180;return [(lon+180)/360*n,(1-Math.asinh(Math.tan(p))/Math.PI)/2*n];
}
export function decodeTerrarium(r:number,g:number,b:number){return r*256+g+b/256-32768;}
async function tile(z:number,x:number,y:number,signal?:AbortSignal):Promise<number[]> {
  return cached(`terrarium/${z}/${x}/${y}`,async()=>{
    const response=await request(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`,signal);
    const bitmap=await createImageBitmap(await response.blob());
    try {
      const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw new Error('Cannot decode DEM tiles.');
      ctx.drawImage(bitmap,0,0);const rgba=ctx.getImageData(0,0,256,256).data;
      return Array.from({length:65536},(_,i)=>{if(rgba[i*4+3]!==255)throw new Error('DEM tile contains missing samples.');return decodeTerrarium(rgba[i*4],rgba[i*4+1],rgba[i*4+2]);});
    }finally{bitmap.close();}
  });
}
export async function fetchElevation(area:GeoArea,signal?:AbortSignal):Promise<Heightfield> {
  validateArea(area);
  return cached(`dem-v1/${JSON.stringify(area)}`,async()=>{
    const n=129,zoom=Math.max(7,Math.min(14,Math.floor(Math.log2(40075000*Math.cos(area.latitude*Math.PI/180)/(Math.max(area.width,area.depth)/n*256)))));
    const coords=Array.from({length:n*n},(_,i)=>{const [lon,lat]=unproject(((i%n)/(n-1)-.5)*area.width,(Math.floor(i/n)/(n-1)-.5)*area.depth,area);return tileCoordinate(lon,lat,zoom);});
    const keys=new Set(coords.map(([x,y])=>`${Math.floor(x)},${Math.floor(y)}`));
    if(keys.size>64)throw new Error('Crop requires too many DEM tiles. Reduce coverage.');
    const tiles=new Map<string,number[]>();
    // Sequential requests avoid bursts against the provider; cancellation also stops the remaining tiles.
    for(const key of keys){signal?.throwIfAborted();const [x,y]=key.split(',').map(Number);tiles.set(key,await tile(zoom,x,y,signal));}
    const elevations=coords.map(([x,y])=>{const ix=Math.floor(x),iy=Math.floor(y),data=tiles.get(`${ix},${iy}`)!;return data[Math.min(255,Math.floor((y-iy)*256))*256+Math.min(255,Math.floor((x-ix)*256))];});
    return {columns:n,rows:n,elevations,area,attribution:DEM_ATTRIBUTION,acquired:new Date().toISOString()};
  });
}
export function geographicBounds(area:GeoArea) {
  const points=[-1,0,1].flatMap(x=>[-1,0,1].map(y=>unproject(x*area.width/2,y*area.depth/2,area)));
  const west=Math.min(...points.map(p=>p[0])),east=Math.max(...points.map(p=>p[0]));
  if(east-west>180)throw new Error('Crops crossing the antimeridian require a local DEM/OSM import.');
  return {south:Math.min(...points.map(p=>p[1])),north:Math.max(...points.map(p=>p[1])),west,east};
}
type Element={type:string;id:number;lat?:number;lon?:number;nodes?:number[];tags?:Record<string,string>;geometry?:{lon:number;lat:number}[];members?:{role:string;type:string;ref?:number;geometry?:{lon:number;lat:number}[]}[]};
function classify(t:Record<string,string>):Category[] {
  const out:Category[]=[];
  if(t.building&&t.building!=='no')out.push('buildings');
  if(t.highway)out.push(['path','footway','steps','bridleway','cycleway'].includes(t.highway)?'trails':'roads');
  if(t.waterway||t.natural==='water'||t.water||t.natural==='coastline')out.push('water');
  if(t.railway)out.push('railroads');
  if(['park','garden','nature_reserve'].includes(t.leisure)||['forest','grass','meadow','recreation_ground'].includes(t.landuse)||['wood','scrub','grassland'].includes(t.natural))out.push('parks');
  if(t.name&&(t.place||t.natural==='peak'||out.length>0))out.push('labels');return out;
}
/** Stitch relation member ways by endpoints; reject incomplete rings instead of making false closing edges. */
function rings(parts:Point[][]):Point[][] {
  const pending=parts.filter(p=>p.length>1).map(p=>[...p]),out:Point[][]=[];const eq=(a:Point,b:Point)=>a[0]===b[0]&&a[1]===b[1];
  while(pending.length){const ring=pending.shift()!;let changed=true;while(!eq(ring[0],ring[ring.length-1])&&changed){changed=false;for(let i=0;i<pending.length;i++){let p=pending[i];if(eq(ring[ring.length-1],p[p.length-1]))p=[...p].reverse();if(eq(ring[ring.length-1],p[0])){ring.push(...p.slice(1));pending.splice(i,1);changed=true;break;}if(eq(ring[0],p[0]))p=[...p].reverse();if(eq(ring[0],p[p.length-1])){ring.unshift(...p.slice(0,-1));pending.splice(i,1);changed=true;break;}}}if(ring.length>=4&&eq(ring[0],ring[ring.length-1]))out.push(ring);}
  return out;
}
export function parseOverpass(data:unknown):GeoFeature[] {
  if(!data||typeof data!=='object'||!Array.isArray((data as {elements?:unknown}).elements))throw new Error('Invalid Overpass JSON.');
  if((data as {remark?:string}).remark)throw new Error(`Incomplete Overpass result: ${(data as {remark:string}).remark}`);
  const elements=(data as {elements:Element[]}).elements;if(elements.length>100000)throw new Error('Too many map features. Reduce coverage.');
  const nodes=new Map(elements.filter(e=>e.type==='node'&&Number.isFinite(e.lat)&&Number.isFinite(e.lon)).map(e=>[e.id,{lon:e.lon!,lat:e.lat!}]));
  const ways=new Map(elements.filter(e=>e.type==='way').map(e=>[e.id,e]));
  const wayGeometry=(way:Element)=>way.geometry??(way.nodes?.every(id=>nodes.has(id))?way.nodes.map(id=>nodes.get(id)!):undefined);
  const out:GeoFeature[]=[];
  for(const e of elements){const tags=e.tags??{},kinds=classify(tags);if(!kinds.length)continue;
    const convert=(g:{lon:number;lat:number}[])=>g.map(p=>[p.lon,p.lat] as Point);
    let geometry:Point[][]=[];
    if(e.type==='node'&&Number.isFinite(e.lon)&&Number.isFinite(e.lat))geometry=[[[e.lon!,e.lat!]]];
    else if(e.type==='way'){const coords=wayGeometry(e);if(coords)geometry=[convert(coords)];}
    else if(e.geometry)geometry=[convert(e.geometry)];
    else if(e.members){const members=e.members.map(m=>({...m,geometry:m.geometry??(m.type==='way'&&m.ref!==undefined&&ways.has(m.ref)?wayGeometry(ways.get(m.ref)!):undefined)}));const outer=rings(members.filter(m=>m.role!=='inner'&&m.geometry).map(m=>convert(m.geometry!))),inner=rings(members.filter(m=>m.role==='inner'&&m.geometry).map(m=>convert(m.geometry!)));geometry=[...outer,...inner];}
    if(!geometry.length||geometry.some(r=>!r.length||r.some(p=>!p.every(Number.isFinite)||Math.abs(p[0])>180||Math.abs(p[1])>90)))continue;
    const polygon=geometry.every(r=>r.length>=4&&r[0][0]===r[r.length-1][0]&&r[0][1]===r[r.length-1][1]);
    for(const category of kinds)out.push({id:`${e.type}/${e.id}/${category}`,category,geometry,polygon:polygon&&!['roads','trails','railroads'].includes(category),tags});
  }return out;
}
/** Identical bounded query for native fetching and an explicit Overpass Turbo fallback. */
export function buildMapQuery(area:GeoArea):string {
  validateArea(area);
  if(area.width*area.depth>100_000_000)throw new Error('Map feature queries are limited to 100 km². Import a local extract for larger areas.');
  const b=geographicBounds(area),box=`${b.south},${b.west},${b.north},${b.east}`;
  return `[out:json][timeout:25][maxsize:16777216];(nwr[building](${box});way[highway](${box});way[railway](${box});nwr[waterway](${box});nwr[natural~"^(water|wood|scrub|grassland|peak|coastline)$"](${box});nwr[landuse~"^(forest|grass|meadow|recreation_ground)$"](${box});nwr[leisure~"^(park|garden|nature_reserve)$"](${box});node[place][name](${box}););out geom;`;
}
export function mapQueryUrl(area:GeoArea):string {
  const url=new URL('https://overpass-turbo.eu/');url.searchParams.set('Q',buildMapQuery(area));url.searchParams.set('C',`${area.latitude};${area.longitude};14`);return url.href;
}
let lastSearch=0;
/** Accept ordinary GeoJSON from Overpass Turbo as well as native Overpass JSON/OSM extracts. */
export function importMapData(text:string):GeoFeature[] {
  if(text.length>20_000_000)throw new Error('Map file exceeds 20 MB.');
  if(text.trimStart().startsWith('<'))return parseOsmXml(text);
  let data:unknown;try{data=JSON.parse(text);}catch{throw new Error('Map file must be GeoJSON, Overpass JSON or OSM XML.');}
  if(data&&typeof data==='object'&&Array.isArray((data as {elements?:unknown}).elements))return parseOverpass(data);
  return parseGeoJson(data);
}
function parseGeoJson(data:unknown):GeoFeature[] {
  if(!data||typeof data!=='object')throw new Error('Invalid GeoJSON map extract.');
  const root=data as {type?:string;features?:unknown[]};
  const features=root.type==='FeatureCollection'?root.features:root.type==='Feature'?[root]:undefined;
  if(!Array.isArray(features)||features.length>100000)throw new Error('Expected a GeoJSON FeatureCollection or Feature.');
  const out:GeoFeature[]=[];let vertices=0;
  for(let index=0;index<features.length;index++){
    const raw=features[index];if(!raw||typeof raw!=='object')continue;
    const f=raw as {id?:string|number;properties?:Record<string,unknown>;geometry?:{type?:string;coordinates?:unknown;geometries?:unknown[]}};
    const props=f.properties??{},nested=props.tags&&typeof props.tags==='object'?props.tags as Record<string,unknown>:props;
    const tags=Object.fromEntries(Object.entries(nested).filter(([k,v])=>!k.startsWith('@')&&['string','number','boolean'].includes(typeof v)).map(([k,v])=>[k,String(v)]));
    const id=String(f.id??props['@id']??(props.type&&props.id?`${props.type}/${props.id}`:`geojson/${index}`));
    const add=(geometry:NonNullable<typeof f.geometry>,suffix='')=>{
      const point=(value:unknown):Point=>{if(!Array.isArray(value)||value.length<2||!Number.isFinite(value[0])||!Number.isFinite(value[1])||Math.abs(value[0])>180||Math.abs(value[1])>90)throw new Error('Invalid GeoJSON geographic coordinates.');if(++vertices>2_000_000)throw new Error('Map extract has too many vertices.');return [value[0],value[1]];};
      const line=(v:unknown):Point[]=>{if(!Array.isArray(v))throw new Error('Invalid GeoJSON coordinates.');return v.map(point);};
      let paths:Point[][]=[],polygon=false;const c=geometry.coordinates;
      switch(geometry.type){
        case 'Point':paths=[[point(c)]];break;
        case 'MultiPoint':paths=line(c).map(p=>[p]);break;
        case 'LineString':paths=[line(c)];break;
        case 'MultiLineString':case 'Polygon':if(!Array.isArray(c))throw new Error('Invalid GeoJSON coordinates.');paths=c.map(line);polygon=geometry.type==='Polygon';break;
        case 'MultiPolygon':if(!Array.isArray(c))throw new Error('Invalid GeoJSON coordinates.');paths=c.flatMap(v=>{if(!Array.isArray(v))throw new Error('Invalid GeoJSON polygon.');return v.map(line);});polygon=true;break;
        case 'GeometryCollection':geometry.geometries?.forEach((g,i)=>{if(g&&typeof g==='object')add(g as typeof geometry,`/${i}`);});return;
        default:return;
      }
      paths=paths.filter(p=>p.length>0);if(!paths.length)return;
      if(polygon&&paths.some(r=>r.length<4||r[0][0]!==r[r.length-1][0]||r[0][1]!==r[r.length-1][1]))throw new Error('GeoJSON polygon rings must be closed.');
      for(const category of classify(tags))out.push({id:`${id}${suffix}/${category}`,category,tags,geometry:paths,polygon:polygon&&!['roads','trails','railroads'].includes(category)});
    };
    if(f.geometry)add(f.geometry);
  }
  return out;
}
function parseOsmXml(text:string):GeoFeature[] {
  if(typeof DOMParser==='undefined')throw new Error('OSM XML import needs the browser XML parser.');
  const doc=new DOMParser().parseFromString(text,'application/xml');
  if(doc.querySelector('parsererror')||doc.documentElement.localName!=='osm')throw new Error('Expected a valid OSM XML export.');
  const remark=doc.querySelector('remark');if(remark)throw new Error(`Incomplete Overpass result: ${remark.textContent}`);
  const elements:Element[]=[];
  for(const node of doc.documentElement.children){
    if(!['node','way','relation'].includes(node.localName))continue;
    const id=Number(node.getAttribute('id'));if(!Number.isFinite(id))throw new Error('Invalid OSM element ID.');
    const tags:Record<string,string>={};for(const tag of node.querySelectorAll(':scope > tag'))tags[tag.getAttribute('k')??'']=tag.getAttribute('v')??'';
    const e:Element={type:node.localName,id,tags};
    if(e.type==='node'){e.lat=Number(node.getAttribute('lat'));e.lon=Number(node.getAttribute('lon'));}
    if(e.type==='way'){
      const refs=[...node.querySelectorAll(':scope > nd')];e.nodes=refs.map(n=>Number(n.getAttribute('ref')));
      if(refs.every(n=>n.hasAttribute('lat')&&n.hasAttribute('lon')))e.geometry=refs.map(n=>({lat:Number(n.getAttribute('lat')),lon:Number(n.getAttribute('lon'))}));
    }
    if(e.type==='relation')e.members=[...node.querySelectorAll(':scope > member')].map(m=>({type:m.getAttribute('type')??'',ref:Number(m.getAttribute('ref')),role:m.getAttribute('role')??'',geometry:m.children.length?[...m.querySelectorAll('nd')].map(n=>({lat:Number(n.getAttribute('lat')),lon:Number(n.getAttribute('lon'))})):undefined}));
    elements.push(e);if(elements.length>100000)throw new Error('Map extract has too many elements.');
  }
  return parseOverpass({elements});
}
export const DEFAULT_GEOCODER_ENDPOINT = 'https://photon.komoot.io/api/';
export type PlaceResult = { name:string; latitude:number; longitude:number };
/** Photon GeoJSON and Nominatim-compatible JSON share one normalized search-result model. */
export function parsePlaces(data:unknown):PlaceResult[] {
  if(Array.isArray(data))return data.flatMap(p=>{
    if(!p||typeof p!=='object')return [];
    const latitude=Number(p.lat),longitude=Number(p.lon);
    return typeof p.display_name==='string'&&Number.isFinite(latitude)&&Number.isFinite(longitude)?[{name:p.display_name,latitude,longitude}]:[];
  });
  if(!data||typeof data!=='object'||!Array.isArray((data as {features?:unknown}).features))throw new Error('The geocoder returned an unsupported response.');
  return (data as {features:unknown[]}).features.flatMap(raw=>{
    if(!raw||typeof raw!=='object')return [];
    const f=raw as {geometry?:{type?:string;coordinates?:number[]};properties?:Record<string,unknown>};
    if(f.geometry?.type!=='Point'||!Array.isArray(f.geometry.coordinates))return [];
    const [longitude,latitude]=f.geometry.coordinates,props=f.properties??{};
    if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.abs(latitude)>90||Math.abs(longitude)>180)return [];
    const names=[props.name,props.city,props.county,props.state,props.country].filter((v):v is string=>typeof v==='string'&&v.length>0);
    if(!names.length)return [];
    return [{name:[...new Set(names)].join(', '),latitude,longitude}];
  });
}
export async function searchPlaces(query:string,signal?:AbortSignal,endpoint=DEFAULT_GEOCODER_ENDPOINT):Promise<PlaceResult[]> {
  query=query.trim();
  if(query.length<3)throw new Error('Enter a place name of at least three characters.');
  endpoint=endpoint.trim()||DEFAULT_GEOCODER_ENDPOINT;
  if(new URL(endpoint).protocol!=='https:')throw new Error('Use an HTTPS geocoder endpoint.');
  return cached(`place-v2/${endpoint}/${query.toLowerCase()}`,async()=>{
    if(Date.now()-lastSearch<1500)throw new Error('Wait a moment before searching again.');lastSearch=Date.now();
    const url=new URL(endpoint);url.searchParams.set('q',query);url.searchParams.set('limit','5');
    // Custom Nominatim endpoints can be selected without changing the application.
    if(/\/search\/?$/.test(url.pathname))url.searchParams.set('format','jsonv2');
    const result=parsePlaces(await (await request(url.href,signal)).json());
    signal?.throwIfAborted();return result;
  });
}
export function importDem(text:string):Heightfield {const d=JSON.parse(text) as Heightfield;validateHeightfield(d);return d;}
