"use client";
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { Check, X, Search, MapPin } from 'lucide-react';
import { GuideHelpLink } from '@/components/GuideHelpLink';
import { MovableToolPanel } from './MovableToolPanel';
import { TerrainCropSelector } from './TerrainCropSelector';
import { TerrainNumber, TerrainSection } from './TerrainFields';
import { areaContains, categories, validateArea, type Category, type GeoArea, type TerrainSource } from '@/lib/terrain/model';
import { searchPlaces } from '@/lib/terrain/acquisition';

export function TerrainAreaDialog({area,placeName,source,endpoint,onApply,onCancel}:{area:GeoArea;placeName:string;source?:TerrainSource;endpoint:string;onApply:(area:GeoArea,name:string)=>void;onCancel:()=>void}) {
  const [draft,setDraft]=useState({...area}),[name,setName]=useState(placeName),[query,setQuery]=useState(placeName);
  const [results,setResults]=useState<Awaited<ReturnType<typeof searchPlaces>>>([]),[searchDone,setSearchDone]=useState(false),[searching,setSearching]=useState(false),[error,setError]=useState('');
  const [locked,setLocked]=useState(false),[shading,setShading]=useState(true),[boundary,setBoundary]=useState(true),[visible,setVisible]=useState<Category[]>([...categories]);
  const controller=useRef<AbortController|null>(null),alive=useRef(true),dialogRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{dialogRef.current?.querySelector<HTMLInputElement>('input')?.focus();},[]);
  useEffect(()=>{alive.current=true;return()=>{alive.current=false;controller.current?.abort();};},[]);
  const find=async()=>{
    controller.current?.abort();const c=new AbortController();controller.current=c;setSearching(true);setError('');setSearchDone(false);
    try{const found=await searchPlaces(query,c.signal,endpoint);c.signal.throwIfAborted();if(alive.current){setResults(found);setSearchDone(true);}}
    catch(e){if(alive.current&&!c.signal.aborted)setError(e instanceof Error?e.message:String(e));}
    finally{if(alive.current&&controller.current===c)setSearching(false);}
  };
  const change=(next:GeoArea)=>{setDraft(next);setError('');};
  const dimension=(key:'width'|'depth',value:number)=>change({...draft,[key]:value,...(locked?(key==='width'?{depth:value*draft.depth/draft.width}:{width:value*draft.width/draft.depth}):{})});
  const apply=()=>{try{validateArea(draft);onApply(draft,name);}catch(e){setError(e instanceof Error?e.message:String(e));}};
  const keyboard=(e:KeyboardEvent<HTMLDivElement>)=>{
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();onCancel();}
    if(e.key==='Tab'){
      const controls=[...e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),a[href]')].filter(el=>el.getClientRects().length>0);
      const first=controls[0],last=controls[controls.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
    }
  };
  return createPortal(<MovableToolPanel className="outliner-panel terrain-area-dialog" ariaLabel="Geographic Area" focusOnOpen>{handle=><div ref={dialogRef} role="dialog" aria-modal="false" aria-label="Geographic Area" onKeyDown={keyboard}>
    <header className="outliner-header" {...handle}>
      <div className="outliner-title-wrap"><MapPin size={16} className="outliner-header-icon" aria-hidden="true"/><strong>Geographic Area</strong></div>
      <div className="outliner-header-actions"><GuideHelpLink chapter="shapes" className="outliner-help-link"/><button type="button" className="outliner-close-button" aria-label="Close Geographic Area" onClick={onCancel}><X size={18}/></button></div>
    </header>
    <div className="terrain-area-content">
      <p className="terrain-area-description">Select the geographic area to generate as terrain.</p>
      <form className="terrain-search edge-modifier-quick-actions" onSubmit={e=>{e.preventDefault();void find();}}>
        <label className="terrain-field edge-modifier-field"><span>Place</span><input aria-label="Terrain place search" value={query} onChange={e=>setQuery(e.target.value)}/></label>
        <button type="submit" disabled={searching}><Search size={15}/>{searching?'Searching…':'Search places'}</button>
      </form>
      {searchDone?<p role="status">{results.length?`${results.length} matching places. Select a result.`:'No matching places. Try a nearby town or enter coordinates.'}</p>:null}
      <div className="terrain-search-results edge-modifier-quick-actions">{results.map((p,i)=><button type="button" key={`${p.latitude}/${p.longitude}/${i}`} onClick={()=>{change({...draft,latitude:p.latitude,longitude:p.longitude});setName(p.name);setResults([]);setSearchDone(false);}}>{p.name}</button>)}</div>
      {source?<TerrainCropSelector dem={source.dem} features={source.features?.filter(f=>visible.includes(f.category))} area={draft} disabled={false} onChange={change} interactive shading={shading} showBoundary={boundary}/>:<div className="terrain-map-empty">Enter a place or coordinates, apply the selection, then fetch elevation to enable the map workspace.</div>}
      {source?<details className="terrain-section"><summary>Preview layers</summary><div className="terrain-preview-toggles"><label><input type="checkbox" checked={shading} onChange={e=>setShading(e.target.checked)}/>Elevation</label>{(['roads','water','buildings','trails','labels'] as Category[]).map(c=><label key={c}><input type="checkbox" checked={visible.includes(c)} onChange={e=>setVisible(old=>e.target.checked?[...old,c]:old.filter(v=>v!==c))}/>{c}</label>)}<label><input type="checkbox" checked={boundary} onChange={e=>setBoundary(e.target.checked)}/>Downloaded boundary</label></div></details>:null}
      <div className="terrain-two-columns">
        <TerrainNumber label="Coverage width (m)" value={draft.width} min={10} max={50000} step={100} onChange={v=>dimension('width',v)}/>
        <TerrainNumber label="Coverage depth (m)" value={draft.depth} min={10} max={50000} step={100} onChange={v=>dimension('depth',v)}/>
      </div>
      <label className="terrain-check"><input type="checkbox" checked={locked} onChange={e=>setLocked(e.target.checked)}/>Lock geographic aspect ratio</label>
      <TerrainSection title="Coordinates"><TerrainNumber label="Geographic latitude" value={draft.latitude} min={-84} max={84} step={.0001} onChange={latitude=>change({...draft,latitude})}/><TerrainNumber label="Geographic longitude" value={draft.longitude} min={-180} max={180} step={.0001} onChange={longitude=>change({...draft,longitude})}/></TerrainSection>
      {source&&!areaContains(source.dem.area,draft)?<p role="status">Selection extends beyond downloaded elevation. Apply, then fetch elevation for this crop.</p>:null}
      {source?.featureArea&&!areaContains(source.featureArea,draft)?<p role="status">Map features may need a new import for this crop.</p>:null}
      {error?<p role="alert">{error}</p>:null}
      <small>© OpenStreetMap contributors · Elevation: Mapzen / AWS Terrain Tiles. North up; orange is the selected crop.</small>
    </div>
    <div className="edge-modifier-footer"><button type="button" className="secondary" onClick={onCancel}>Cancel</button><button type="button" className="primary" onClick={apply}><Check size={17}/>Apply Selection</button></div>
  </div>}</MovableToolPanel>,document.body);
}
