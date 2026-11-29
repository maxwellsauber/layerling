"use client";
import {parseMeasurementInput} from "@/lib/measurementUnits";
import { FrameCornerControls } from './FrameCornerControls';
import { preserveCubeSize } from '@/lib/terrain/frameCube';
import { useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Download, ExternalLink, MapPin, RefreshCw } from 'lucide-react';
import type { WorkplaneShape } from '@/types/layerling';
import { downloadBackup } from '@/lib/backupDownload';
import { TerrainCropSelector } from './TerrainCropSelector';
import { TerrainAreaDialog } from './TerrainAreaDialog';
import { TerrainNumber, TerrainSection as Section, TerrainFileButton } from './TerrainFields';
import { ProjectVariablesContext } from './ProjectVariablesContext';
import { defaultTerrain, normalizeTerrain, generationKey, TERRAIN_PARAMETERS, categories, elevationRange, areaContains, type TerrainSettings, type TerrainState, type Category } from '@/lib/terrain/model';
import { terrainPreset, terrainPresetNames } from '@/lib/terrain/presets';
import { DEFAULT_GEOCODER_ENDPOINT, mapQueryUrl, importMapData, fetchElevation, importDem, OSM_ATTRIBUTION } from '@/lib/terrain/acquisition';
import { terrainOffThread } from '@/lib/geometryWorker';
import { manufacturingArchive } from '@/lib/terrain/exports';

function save(bytes:Uint8Array,name:string,type:string){downloadBackup(new Blob([new Uint8Array(bytes)],{type}),name);}
type Props={shape:WorkplaneShape;onUpdate:(patch:Partial<WorkplaneShape>)=>void;disabled:boolean;children?:ReactNode};
/** Ordinary inspector cards remain intact and are available under terrain's Advanced tab. */
export function TerrainInspectorBody(props:Props){return props.shape.terrain?<TerrainControls {...props}/>:<>{props.children}</>;}
const tabs=['Map','Terrain','Features','Frame','Output','Advanced'] as const;
export function TerrainControls({shape,onUpdate,disabled,children}:Props){
  const [state,setState]=useState<TerrainState>(()=>normalizeTerrain(shape.terrain??defaultTerrain()));
  const [tab,setTab]=useState<typeof tabs[number]>('Map'),[areaOpen,setAreaOpen]=useState(false),[preset,setPreset]=useState('Custom');
  const [busy,setBusy]=useState(''),[error,setError]=useState(''),[warnings,setWarnings]=useState<string[]>([]);
  const [searchEndpoint,setSearchEndpoint]=useState(()=>typeof window==='undefined'?DEFAULT_GEOCODER_ENDPOINT:localStorage.getItem('layerling-geocoder-endpoint')||DEFAULT_GEOCODER_ENDPOINT);
  const [bindingField,setBindingField]=useState('terrainWidth'),[expression,setExpression]=useState('');
  const controller=useRef<AbortController|null>(null),alive=useRef(true),tabId=useId();
  useEffect(()=>setState(normalizeTerrain(shape.terrain??defaultTerrain())),[shape.terrain]);
  useEffect(()=>{alive.current=true;return()=>{alive.current=false;controller.current?.abort();};},[]);
  const s=state.settings,source=state.source,mapData=source?.features!==undefined?source:state.mapData,variables=useContext(ProjectVariablesContext),locked=disabled||!!busy;
  const elevationCovered=!!source&&areaContains(source.dem.area,s.area),mapCovered=!mapData?.featureArea||areaContains(mapData.featureArea,s.area);
  const dirty=!!source&&state.generatedFor!==generationKey(state);
  const commit=(next:TerrainState)=>{setState(next);onUpdate({terrain:next});};
  const settings=(patch:Partial<TerrainSettings>)=>{setPreset('Custom');commit({...state,settings:{...s,...patch}});};
  const feature=(c:Category,patch:Partial<TerrainSettings['features'][Category]>)=>settings({features:{...s.features,[c]:{...s.features[c],...patch}}});
  const run=async(label:string,task:(signal:AbortSignal)=>Promise<void>)=>{
    if(busy)return;const c=new AbortController();controller.current=c;setBusy(label);setError('');
    let abort:()=>void=()=>{};
    const cancelled=new Promise<never>((_,reject)=>{abort=()=>reject(c.signal.reason??new DOMException('Cancelled','AbortError'));c.signal.addEventListener('abort',abort,{once:true});});
    try{await Promise.race([task(c.signal),cancelled]);}
    catch(e){if(alive.current&&!c.signal.aborted)setError(e instanceof Error?e.message:String(e));}
    finally{c.signal.removeEventListener('abort',abort);if(alive.current&&controller.current===c)setBusy('');}
  };
  const updateSource=(next:TerrainState)=>{if(alive.current)commit({...next,generatedFor:undefined});};
  const generate=async(signal:AbortSignal)=>{
    const result=await terrainOffThread(state,shape.id,signal);signal.throwIfAborted();
    if(alive.current){setWarnings(result.warnings);onUpdate({...result.patch,id:shape.id,name:shape.name,x:shape.x,z:shape.z,elevation:shape.elevation,rotation:shape.rotation,rotationX:shape.rotationX,rotationZ:shape.rotationZ});}
    return result;
  };
  const num=(label:string,key:keyof TerrainSettings,min:number,max:number,step=1)=>{
    const binding=Object.entries(TERRAIN_PARAMETERS).find(([,k])=>k===key)?.[0];
    return <TerrainNumber label={label} value={s[key] as number} min={min} max={max} step={step} disabled={locked||!!(binding&&shape.parameterBindings?.[binding])} onChange={value=>settings({[key]:value,...(key==='width'?{depth:value*s.area.depth/s.area.width}:key==='depth'?{width:value*s.area.width/s.area.depth}:{})})}/>;
  };
  const frame=(patch:Partial<TerrainSettings['frame']>)=>{
    const next={...(patch.profileWidth!==undefined?preserveCubeSize(s.frame,shape):s.frame),...patch};next.profileWidth=Math.max(26,next.profileWidth,next.rimWidth+next.clearance+21,...(next.wallHanger?[20,next.rimWidth+next.clearance+15]:[]));settings({frame:next,...(next.enabled?{exploded:false,...(s.mode!=='laser'?{base:Math.max(s.base,next.rimThickness)}:{})}:{})});
  };
  const frameNum=(label:string,key:keyof TerrainSettings['frame'],min:number,max:number,step=.1)=><TerrainNumber label={label} value={s.frame[key] as number} min={min} max={max} step={step} disabled={locked} onChange={value=>frame({[key]:value})}/>;
  const select=(label:string,value:string,options:[string,string][],change:(value:string)=>void)=><label className="terrain-field edge-modifier-field"><span>{label}</span><select aria-label={label} value={value} disabled={locked} onChange={e=>change(e.target.value)}>{options.map(([v,l])=><option value={v} key={v}>{l}</option>)}</select></label>;
  const check=(label:string,value:boolean,change:(value:boolean)=>void)=><label className="terrain-check"><input type="checkbox" aria-label={label} checked={value} disabled={locked} onChange={e=>change(e.target.checked)}/>{label}</label>;
  const importDemFile=(file:File)=>void run('Importing elevation',async signal=>{
    if(file.size>30000000)throw new Error('DEM file exceeds 30 MB.');const dem=importDem(await file.text());signal.throwIfAborted();
    updateSource({...state,settings:{...s,placeName:'',area:dem.area,depth:s.width*dem.area.depth/dem.area.width},mapData:undefined,source:{...state.mapData,...source,dem}});
  });
  const importMapFile=(file:File)=>void run('Importing map features',async signal=>{
    if(file.size>20000000)throw new Error('Map file exceeds 20 MB.');const features=importMapData(await file.text());signal.throwIfAborted();
    const imported={features,featureArea:{...s.area},featureAttribution:OSM_ATTRIBUTION,featureSource:`Local map import: ${file.name}`,featureAcquired:new Date().toISOString()};
    updateSource(source?{...state,mapData:undefined,source:{...source,...imported}}:{...state,mapData:imported});
  });
  const bulk=(action:'available'|'off'|'defaults')=>{
    const defaults=defaultTerrain().settings.features;
    settings({features:Object.fromEntries(categories.map(c=>[c,action==='defaults'?{...defaults[c]}:{...s.features[c],enabled:action==='available'?!!mapData?.features?.some(f=>f.category===c):false}])) as TerrainSettings['features']});
  };
  const status=busy?`${busy}…`:error?'Generation or data operation failed':!source?'Elevation data required':!elevationCovered?'Crop needs new elevation':dirty?(shape.groupedShapes?.length?'Changes pending · showing previous geometry':'Ready to generate'):'Up to date';
  const [minimum,maximum]=source?elevationRange(source.dem):[0,0];
  return <section aria-label="Topographic Terrain" className="terrain-controls">
    <div className="terrain-tabs shell-opening-options" role="tablist" aria-label="Terrain settings tabs" onKeyDown={e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const index=tabs.indexOf(tab),next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(index+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;setTab(tabs[next]);e.currentTarget.querySelectorAll<HTMLButtonElement>('[role=tab]')[next]?.focus();}}>
      {tabs.map(name=><button type="button" role="tab" id={`${tabId}-${name}`} aria-controls={`${tabId}-content`} aria-selected={tab===name} tabIndex={tab===name?0:-1} className={tab===name?'active':''} key={name} onClick={()=>setTab(name)}>{name}</button>)}
    </div>
    <div className="terrain-tab-content" role="tabpanel" aria-labelledby={`${tabId}-${tab}`} id={`${tabId}-content`} key={tab}>
      {tab==='Map'?<>
        {select('Generation preset',preset,[['Custom','Custom'],...terrainPresetNames.map(n=>[n,n] as [string,string])],name=>{if(name==='Custom'){setPreset(name);return;}commit({...state,settings:{...s,...terrainPreset(s,name)}});setPreset(name);})}
        <div className="terrain-summary"><strong>{s.placeName||'Selected geographic area'}</strong><span>Coverage: {(s.area.width/1000).toFixed(2)} × {(s.area.depth/1000).toFixed(2)} km</span></div>
        {source?<button type="button" className="terrain-map-button" aria-label="Edit area from map thumbnail" disabled={locked} onClick={()=>setAreaOpen(true)}><TerrainCropSelector dem={source.dem} features={mapData?.features} area={s.area} disabled={false} onChange={()=>{}}/></button>:null}
        <div className="terrain-actions edge-modifier-quick-actions"><button type="button" disabled={locked} onClick={()=>setAreaOpen(true)}><MapPin size={15}/>Edit Geographic Area</button></div>
        <div className="terrain-data-card edge-modifier-quick-actions"><strong>Elevation</strong><span>{source?`${elevationCovered?'Ready':'Coverage changed'} · ${source.dem.columns} × ${source.dem.rows} samples`:'Not loaded'}</span><button type="button" disabled={locked} onClick={()=>void run('Fetching elevation',async signal=>{const dem=await fetchElevation(s.area,signal);signal.throwIfAborted();updateSource({...state,mapData:undefined,source:{...state.mapData,...source,dem}});})}><RefreshCw size={14}/>Fetch/update elevation</button></div>
        <div className="terrain-data-card edge-modifier-quick-actions"><strong>Map features</strong><span>{mapData?.features?`${mapCovered?'Imported':'Coverage changed'} · ${mapData.features.length.toLocaleString()} features`:'Not loaded · optional'}</span>{mapData?.featureSource?<small title={mapData.featureSource}>{mapData.featureSource}</small>:null}
          <div className="terrain-actions edge-modifier-quick-actions">{(()=>{try{return <a className="terrain-action-link" href={mapQueryUrl(s.area)} target="_blank" rel="noopener noreferrer"><ExternalLink size={14}/>Open in Overpass Turbo</a>;}catch{return null;}})()}
          <TerrainFileButton label={mapData?.features?'Replace Map Data':'Import Map Data'} inputLabel="Import map features" accept=".json,.geojson,.osm,.xml,application/json,application/geo+json,application/xml,text/xml" disabled={locked} onFile={importMapFile}/>
          {mapData?.features?<button type="button" disabled={locked} onClick={()=>{const next={...state,mapData:undefined};if(source){const {features,featureArea,featureAttribution,featureSource,featureAcquired,...rest}=source;void features;void featureArea;void featureAttribution;void featureSource;void featureAcquired;next.source=rest;}updateSource(next);}}>Clear map data</button>:null}</div>
          {!source?<small>Elevation and map features can be imported independently. Elevation is required to generate terrain.</small>:null}
          <Section title="How to import map features"><ol><li>Open in Overpass Turbo.</li><li>Run the prepared query.</li><li>Export as GeoJSON.</li><li>Import the downloaded file here.</li></ol><small>GeoJSON and raw OSM retain geographic coordinates and building metadata. SVG is not a geographic source.</small></Section>
        </div>
      </>:null}
      {tab==='Terrain'?<>
        <Section title="Physical dimensions" open><div className="terrain-two-columns">{num('Width (mm)','width',1,2000,.1)}{num('Depth (mm)','depth',1,2000,.1)}</div><small>Geographic proportions are locked to the selected crop.</small></Section>
        <Section title="Terrain geometry" open>{select('Smoothing',String(s.smoothing),[['0','None'],['1','Standard'],['3','Strong']],v=>settings({smoothing:Number(v)}))}{select('Mesh resolution',String(s.resolution),[['33','Preview (33)'],['65','Standard (65)'],['129','Fine (129)'],['257','High (257)']],v=>settings({resolution:Number(v)}))}{num('Vertical exaggeration','exaggeration',.01,20,.1)}<small>Mesh resolution resamples the existing DEM; it does not acquire new elevation detail.</small></Section>
        <Section title="Advanced elevation">{(['elevationMin','elevationMax'] as const).map(key=><label className="terrain-field edge-modifier-field" key={key}><span>{key==='elevationMin'?'Minimum elevation (m)':'Maximum elevation (m)'}</span><input type="text" inputMode="decimal" placeholder="Automatic" aria-label={key==='elevationMin'?'Minimum source elevation':'Maximum source elevation'} disabled={locked} value={s[key]??''} onChange={e=>{const n=parseMeasurementInput(e.target.value);if(e.target.value===''||Number.isFinite(n))settings({[key]:e.target.value===''?null:n});}}/></label>)}</Section>
        {source?<div className="terrain-summary"><span>Source: {minimum.toFixed(1)}–{maximum.toFixed(1)} m · range {(maximum-minimum).toFixed(1)} m</span><span>Source grid: {source.dem.columns} × {source.dem.rows}</span><span>Model relief: {(s.relief*s.exaggeration).toFixed(1)} mm</span></div>:null}
      </>:null}
      {tab==='Features'?<>
        {!mapData?.features?<p>No map data imported. Use Map → Open in Overpass Turbo, then Import Map Data. Terrain-only generation remains available.</p>:null}
        <div className="terrain-actions edge-modifier-quick-actions"><button type="button" disabled={locked} onClick={()=>bulk('available')}>Enable available</button><button type="button" disabled={locked} onClick={()=>bulk('off')}>Disable all</button><button type="button" disabled={locked} onClick={()=>bulk('defaults')}>Restore defaults</button></div>
        {categories.map(c=>{const cfg=s.features[c];return <details className="terrain-feature" key={c}><summary><input type="checkbox" aria-label={`Generate ${c}`} disabled={locked} checked={cfg.enabled} onClick={e=>e.stopPropagation()} onChange={e=>feature(c,{enabled:e.target.checked})}/><span>{c[0].toUpperCase()+c.slice(1)}</span><small>({mapData?.features?.filter(f=>f.category===c).length??0})</small></summary>
          {cfg.enabled?<div className="terrain-fields">
            {check(`Show ${c}`,cfg.visible,visible=>feature(c,{visible}))}
            {s.mode!=='laser'&&c!=='buildings'?select(`${c} 3D treatment`,cfg.print,[['raised','Raised'],['recessed','Recessed'],['separate','Separate solid'],['outline','Visual outline']],v=>feature(c,{print:v as typeof cfg.print})):null}
            {s.mode!=='print'?select(`${c} laser treatment`,cfg.laser,[['engrave','Vector engraving'],['cut','Cut areas'],['overlay','Separate overlays'],['insert','Fitted inserts']],v=>feature(c,{laser:v as typeof cfg.laser})):null}
            {!['buildings','parks','labels'].includes(c)?<TerrainNumber label={`${c} width (mm)`} value={cfg.width} min={.05} max={50} step={.1} disabled={locked} onChange={width=>feature(c,{width})}/>:null}
            {s.mode!=='laser'?<TerrainNumber label={c==='buildings'?'Minimum building thickness (mm)':`${c} height/depth (mm)`} value={cfg.height} min={.05} max={50} step={.1} disabled={locked} onChange={height=>feature(c,{height})}/>:null}
            {c==='buildings'&&s.mode!=='laser'?<>{select('Building representation',s.buildingMode,[['mapped','Mapped / estimated height'],['uniform','Uniform height'],['footprint','Flat footprint']],v=>settings({buildingMode:v as TerrainSettings['buildingMode']}))}{num('Default building height (m)','buildingDefault',1,500,.5)}{num('Floor height estimate (m)','floorHeight',1,10,.1)}{num('Building height multiplier','buildingScale',.1,50,.1)}{num('Building height cap (m, 0 = none)','buildingCap',0,1000)}{check('Merge buildings into terrain',s.mergeBuildings,mergeBuildings=>settings({mergeBuildings}))}<small>Mapped heights are used where available; levels and defaults are estimates. Buildings use flat shallow footings with supporting terrain pads.</small></>:null}
            {c==='roads'?select('Road classes',s.roadClasses,[['all','All roads'],['major','Major roads'],['residential','Residential streets'],['service','Service roads']],v=>settings({roadClasses:v as TerrainSettings['roadClasses']})):null}
            {c==='water'&&s.mode!=='laser'?<small>Lakes and ponds use a level surface at mapped elevation or an estimated shoreline level. Recess depth applies to streams; lake color thickness uses Color embed depth. Mapped islands are preserved.</small>:null}
            {c==='parks'&&s.mode!=='print'?<>{check('Hatch parks and green space',s.hatchParks,hatchParks=>settings({hatchParks}))}{s.hatchParks?num('Hatch spacing (mm)','hatchSpacing',.2,20,.1):null}</>:null}
            {c==='labels'?<>{num('Label size (mm)','labelSize',1,20,.5)}{select('Label font',s.labelFont,[['Sans','Sans'],['Serif','Serif'],['Monospace','Monospace']],labelFont=>settings({labelFont}))}<label className="terrain-field edge-modifier-field"><span>Label name filter</span><input aria-label="Label name filter" disabled={locked} value={s.labelFilter} onChange={e=>settings({labelFilter:e.target.value})}/></label></>:null}
          </div>:null}
        </details>;})}
        <Section title="Shared feature settings">{num('Feature simplification (mm)','featureTolerance',0,2,.01)}{num('Minimum feature (mm)','minimumFeature',0,10,.05)}</Section>
      </>:null}
      {tab==='Frame'?<>
        <Section title="Display frame" open>
          {check('Enable display frame',s.frame.enabled,enabled=>frame({enabled}))}
          <small>A mounting rim holds the map in a lower groove. A second groove holds the acrylic cover above the tallest map feature.</small>
        </Section>
        {s.frame.enabled?<>
          <Section title="Map rim and frame" open>
            {frameNum('Rim projection (mm)','rimWidth',2,10)}
            {s.mode!=='laser'?frameNum('Rim thickness (mm)','rimThickness',1,10):<small>The laser stack uses its bottom material layer as the mounting rim.</small>}
            {frameNum('Frame face width (mm)','profileWidth',26,50)}
            {frameNum('Maximum frame rail length (mm)','maxRailLength',60,1000,1)}
            <small>Rails split only when needed to fit this limit, including alignment keys. For this map, use at least {Math.ceil(Math.max(s.width,s.depth)+2*s.frame.clearance+2*s.frame.profileWidth+3)} mm for four continuous sides with no mid-side seams. Set the limit within your printable bed length. Regenerate and export again after changing it.</small>
          </Section>
          <FrameCornerControls shape={shape} frame={s.frame} onChange={frame} disabled={locked}/>
          <Section title="Acrylic cover" open>
            {frameNum('Acrylic thickness (mm)','acrylicThickness',1,10)}
            {frameNum('Clearance above map (mm)','coverGap',1,100)}
            {check('Show acrylic on workplane',s.frame.showAcrylic,showAcrylic=>frame({showAcrylic}))}
            <small>Nominal cut blank: {(s.width+2*s.frame.rimWidth).toFixed(2)} × {(s.depth+2*s.frame.rimWidth).toFixed(2)} mm. The blue cover is a separate, initially locked object. The manufacturing ZIP includes its SVG and DXF; laser kerf affects the cut paths only.</small>
          </Section>
          <Section title="Wall mounting" open>
            {check('Keyhole wall hanger',s.frame.wallHanger,wallHanger=>frame({wallHanger,...(wallHanger?{profileWidth:Math.max(s.frame.profileWidth,20,s.frame.rimWidth+s.frame.clearance+15)}:{})}))}
            {s.frame.wallHanger?(['north','east','south','west'] as const).map((edge,i)=><div key={edge}>{check(`${['Top (north)','Right (east)','Bottom (south)','Left (west)'][i]} hanger`,s.frame.hangerEdges.includes(edge),enabled=>frame({hangerEdges:enabled?[...s.frame.hangerEdges,edge]:s.frame.hangerEdges.filter(value=>value!==edge)}))}</div>):null}
            <small>Select any or all back edges. Each keyhole points toward its selected outer edge, allowing the frame to hang in that orientation. Recessed pocket: 7 mm entry, 3.5 mm shaft slot, 4 mm slide. Split rails each receive a hanger away from their joints. Enabling widens the frame face as needed. Test your screw fit before mounting.</small>
          </Section>
          <Section title="Connector fit">
            {frameNum('Assembly clearance (mm)','clearance',.1,.4,.05)}
            {frameNum('Fork spring preload (mm)','clipClearance',.05,.3,.025)}<TerrainNumber label="Retaining shoulder pull (mm)" value={s.frame.clipShoulderPull??.2} min={0} max={.4} step={.05} disabled={locked} onChange={clipShoulderPull=>frame({clipShoulderPull})}/><small>Straight clips: 0.2 mm pull per end; zero removes axial pull. Adjusting pull alone requires new clips only. Rounded-nose travel stops require matching regenerated rails/blocks and straight clips.</small>
            <small>Print the included corner-fit coupon before the complete frame. Hidden split-fork clips use the tested V4 retaining cams. Mitered corners use L-shaped clips; dedicated blocks and rail splices share straight clips. PETG is recommended for clips. Regenerate the frame for matching end-loaded tunnels; old post-style rails are incompatible. Rails export on their long outside edge, panel grooves facing up; the enclosed tunnels and panel grooves require bridging.</small>
          </Section>
          <small>Regenerate to add the frame, clips and acrylic to Objects. Export manufacturing ZIP also updates these workplane objects and includes separate rail plates, clip plates and a corner-fit test. No new geographic downloads are needed.</small>
        </>:null}
      </>:null}
      {tab==='Output'?<>
        {select('Output mode',s.mode,[['print','3D Print'],['laser','Laser Cut'],['both','Both']],v=>settings({mode:v as TerrainSettings['mode']}))}
        {s.mode!=='laser'?<Section title="3D Printing" open>{num('Base thickness (mm)','base',.1,100,.1)}{num('Corner radius (mm)','cornerRadius',0,Math.max(0,Math.min(s.width,s.depth)/2-.1),.5)}<small>Rounds the vertical footprint corners, including the mounting rim, while keeping the underside flat. Try 3 mm to reduce sharp bed-contact corners. Zero keeps square corners.</small>{num('Relief height (mm)','relief',0,500,.1)}{num('Color embed depth (mm)','colorDepth',.1,10,.1)}<small>Color parts follow the surface and embed only this far into the terrain. Thin bases limit the depth to preserve the underside.</small>{select('Terrain style',s.stepped?'stepped':'smooth',[['smooth','Smooth terrain'],['stepped','Stepped terrain']],v=>settings({stepped:v==='stepped'}))}<small>Terrain height: {(s.base+s.relief*s.exaggeration).toFixed(2)} mm. Mesh detail is shared under Terrain.</small></Section>:null}
        {s.mode!=='print'?<Section title="Laser Cutting" open>{num('Layer count','layers',1,64)}{num('Material thickness (mm)','thickness',.1,30,.1)}{num('Elevation interval (m, 0 = automatic)','elevationInterval',0,10000,.5)}{num('Kerf (mm)','kerf',0,2,.01)}{num('Contour tolerance (mm)','contourTolerance',0,2,.01)}{check('Engraved layer numbers',s.layerNumbers,layerNumbers=>settings({layerNumbers}))}{check('Alignment holes',s.holes,holes=>settings({holes}))}{s.holes?<>{num('Hole diameter (mm)','holeDiameter',.1,20,.1)}{num('Hole inset (mm)','holeInset',1,100,.1)}</>:null}
          <Section title="Cut sheets and inserts">{num('Cut-sheet width (mm)','sheetWidth',10,3000)}{num('Cut-sheet depth (mm)','sheetDepth',10,3000)}{num('Part spacing (mm)','spacing',0,100,.1)}{num('Fitted insert clearance (mm)','insertClearance',0,2,.01)}</Section>
          <small>{s.layers} layers × {s.thickness} mm = {(s.layers*s.thickness).toFixed(2)} mm assembled · {s.width.toFixed(1)} × {s.depth.toFixed(1)} mm</small>
        </Section>:null}
        {s.mode==='print'&&s.stepped?<Section title="Step distribution">{num('Layer count','layers',1,64)}{num('Elevation interval (m, 0 = automatic)','elevationInterval',0,10000,.5)}</Section>:null}
        <Section title="Editable objects"><small>Conversion detaches the generator. Convert before manually editing individual generated solids.</small><button type="button" disabled={locked||!shape.groupedShapes?.length} onClick={()=>onUpdate({terrain:undefined})}>Convert to editable objects</button></Section>
      </>:null}
      {tab==='Advanced'?<>
        <Section title="Data sources"><label className="terrain-field edge-modifier-field"><span>Geocoder endpoint</span><input aria-label="Geocoder endpoint" disabled={locked} value={searchEndpoint} onChange={e=>{setSearchEndpoint(e.target.value);localStorage.setItem('layerling-geocoder-endpoint',e.target.value);}}/></label><small>Place search uses Photon / OpenStreetMap. Elevation uses Mapzen / AWS Terrain Tiles.</small></Section>
        <Section title="Elevation data management"><div className="terrain-actions edge-modifier-quick-actions"><TerrainFileButton label="Import DEM JSON" inputLabel="Import terrain DEM" accept=".json,application/json" disabled={locked} onFile={importDemFile}/><button type="button" disabled={locked||!source} onClick={()=>save(new TextEncoder().encode(JSON.stringify(source?.dem)),'terrain-dem.json','application/json')}><Download size={14}/>Export cached DEM</button></div><small>DEM JSON: columns, rows, elevations in meters south to north, area, attribution and acquired metadata.</small></Section>
        <Section title="Preview Options">{s.mode!=='print'?check('Exploded laser stack',s.exploded,exploded=>settings({exploded})):null}<small>Both mode displays print and laser geometry side by side. Objects lets you select or hide their individual children.</small></Section>
        {variables.bind&&variables.variables.length?<Section title="Global Variables">{select('Terrain parameter',bindingField,Object.keys(TERRAIN_PARAMETERS).map(k=>[k,k.replace('terrain','')]),setBindingField)}<label className="terrain-field edge-modifier-field"><span>Expression</span><input aria-label="Terrain variable expression" value={expression} onChange={e=>setExpression(e.target.value)}/></label><button type="button" disabled={locked} onClick={()=>{try{variables.bind!(shape.id,bindingField,expression);setError('');}catch(e){setError(e instanceof Error?e.message:String(e));}}}>Bind expression</button></Section>:null}
        {children?<Section title="Object properties">{children}</Section>:null}
        <Section title="Diagnostics"><span>{status}</span>{source?<span>DEM {source.dem.columns} × {source.dem.rows} · {(source.dem.area.width/1000).toFixed(2)} × {(source.dem.area.depth/1000).toFixed(2)} km downloaded</span>:null}<span>Crop: {(s.area.width/1000).toFixed(2)} × {(s.area.depth/1000).toFixed(2)} km</span>{shape.groupedShapes?.length?<span>{shape.width?.toFixed(1)} × {shape.depth?.toFixed(1)} × {shape.height.toFixed(1)} mm workspace bounds</span>:null}{warnings.map(w=><small key={w}>{w}</small>)}</Section>
        <Section title="Attribution"><small>{source?.dem.attribution}</small><small>{mapData?.featureAttribution||OSM_ATTRIBUTION}</small></Section>
      </>:null}
    </div>
    <footer className="terrain-generation-footer edge-modifier-footer" aria-label="Terrain generation actions">
      <span role="status">{status}</span>
      {error?<p role="alert">{error}</p>:null}
      <div className="terrain-actions edge-modifier-quick-actions"><button type="button" className="primary" disabled={locked||!source||!elevationCovered} onClick={()=>void run('Generating geometry',async signal=>{await generate(signal);})}><RefreshCw size={14}/>Regenerate terrain and features</button><button type="button" title="Rebuild and export current settings as STL, 3MF, SVG and DXF" disabled={locked||!source||!elevationCovered} onClick={()=>void run('Preparing manufacturing exports',async signal=>{const r=await terrainOffThread(state,shape.id,signal);signal.throwIfAborted();const bytes=await manufacturingArchive(state,r);signal.throwIfAborted();if(alive.current){setWarnings(r.warnings);onUpdate({...r.patch,id:shape.id,name:shape.name,x:shape.x,z:shape.z,elevation:shape.elevation,rotation:shape.rotation,rotationX:shape.rotationX,rotationZ:shape.rotationZ});save(bytes,'topographic-terrain.zip','application/zip');}})}><Download size={14}/>Export manufacturing ZIP</button>{busy?<button type="button" onClick={()=>controller.current?.abort()}>Cancel request</button>:null}</div>
      {dirty?<small>Export rebuilds the current settings. Existing geometry stays visible until regeneration succeeds.</small>:warnings.length?<small>{warnings.length} manufacturing notes in Advanced → Diagnostics.</small>:null}
    </footer>
    {areaOpen?<TerrainAreaDialog area={s.area} placeName={s.placeName||''} source={source?{...mapData,...source}:undefined} endpoint={searchEndpoint} onCancel={()=>setAreaOpen(false)} onApply={(area,placeName)=>{settings({area,placeName,depth:s.width*area.depth/area.width});setAreaOpen(false);}}/>:null}
  </section>;
}
