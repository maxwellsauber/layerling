'use client';
import {useState,useId} from 'react';
import type {WorkplaneShape} from '@/types/layerling';
import type {AxialCartridgeState} from '@/lib/planetary/axialCartridgeModel';
import type {CarrierArtwork} from '@/lib/planetary/carrierDisplayModel';
import {makePlanetaryAttachment,containsPlanetary} from '@/lib/planetary/attachments';
import {createLocalId} from '@/lib/localIds';
import {TerrainNumber,TerrainSection} from './TerrainFields';
export function CarrierArtworkControls({shape,state,sources,disabled,onChange,onSelectSource}:{shape:WorkplaneShape;state:AxialCartridgeState;sources:readonly WorkplaneShape[];disabled:boolean;onChange:(artwork:CarrierArtwork[])=>void;onSelectSource?:(id:string)=>void}){
 const [sourceId,setSourceId]=useState(''),[error,setError]=useState(''),name=useId(),choices=sources.filter(p=>p.id!==shape.id&&!p.hole&&!containsPlanetary(p));
 const update=(id:string,patch:Partial<CarrierArtwork>)=>onChange((state.artwork??[]).map(a=>a.id===id?{...a,...patch}:a));
 return <TerrainSection title="Carrier artwork" help="Uses a linked copy of your source on the raised output deck or stationary backdrop. Originals remain editable. Removable sockets use the same 8 mm keyed post and M4 cross screw as Cranky. Artwork must seat on its mount; overlap and full motion need checking.">
  <label className="terrain-field"><span>Artwork source</span><select aria-label="Carrier artwork source" value={sourceId} disabled={disabled} onChange={e=>setSourceId(e.target.value)}><option value="">Choose an object…</option>{choices.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
  <button type="button" disabled={disabled||!sourceId||(state.artwork?.length??0)>=12} onClick={()=>{try{const source=choices.find(p=>p.id===sourceId);if(!source)throw Error('Choose an available source.');onChange([...(state.artwork??[]),{...makePlanetaryAttachment(source,createLocalId('carrier-art')),target:'output',removable:true,x:state.outputMotion&&state.outputMotion!=='none'?-48:0}]);setError('');}catch(e){setError(String(e));}}}>Attach artwork to carrier</button>
  {!state.artwork?.length?<p className="terrain-note">Choose a sketch, SVG, text or solid object. The deck lifts output artwork clear of the hand crank.</p>:null}
  {state.artwork?.map((a,i)=><TerrainSection key={a.id} title={a.name} name={name} open={i===0}>
   {a.unresolved?<p role="alert">{a.unresolved}</p>:null}
   <label className="terrain-field"><span>Attachment target</span><select aria-label="Carrier artwork target" value={a.target} disabled={disabled} onChange={e=>update(a.id,e.target.value==='intermediate'?{target:'intermediate',x:state.diameter/2+19,z:0,scale:Math.max(.01,Math.min(a.scale,12/Math.hypot(a.source.width,a.source.depth??a.source.size)))}:{target:e.target.value as CarrierArtwork['target']})}><option value="output">Final carrier output</option>{state.stages===2?<option value="intermediate">Intermediate carrier · small faster badge</option>:null}<option value="housing">Fixed backdrop top</option>{state.outputMotion&&state.outputMotion!=='none'?<option value="slider">Guided follower artwork stand</option>:null}</select></label>
   <label className="terrain-check"><input type="checkbox" disabled={disabled} checked={a.removable} onChange={e=>update(a.id,{removable:e.target.checked})}/>Removable keyed socket</label>
   {(['x','z','rotation','scale'] as const).map(key=><TerrainNumber key={key} label={`Carrier artwork ${key==='z'?'Y':key} ${key==='scale'?'':key==='rotation'?'(°)':'(mm)'}`.trim()} value={a[key]} min={key==='scale'?.01:key==='rotation'?-360:-150} max={key==='scale'?10:key==='rotation'?360:150} step={key==='scale'?.01:1} disabled={disabled} onChange={v=>update(a.id,{[key]:v})}/>)}
   {a.sourceId&&onSelectSource?<button type="button" disabled={disabled} onClick={()=>onSelectSource(a.sourceId!)}>Edit source artwork</button>:null}
   {a.sourceId?<button type="button" disabled={disabled} onClick={()=>update(a.id,{sourceId:undefined,sourceKey:undefined,unresolved:undefined})}>Make independent</button>:null}
   <button type="button" disabled={disabled||!choices.some(p=>p.id===sourceId)} onClick={()=>{try{const source=choices.find(p=>p.id===sourceId)!,copy=makePlanetaryAttachment(source,a.id);update(a.id,{source:copy.source,sourceId:copy.sourceId,sourceKey:copy.sourceKey,name:copy.name,unresolved:undefined});}catch(e){setError(String(e));}}}>Replace with chosen source</button>
   <button type="button" disabled={disabled} onClick={()=>onChange(state.artwork!.filter(p=>p.id!==a.id))}>Remove artwork</button>
  </TerrainSection>)}
  {error?<p role="alert">{error}</p>:null}
 </TerrainSection>;
}
