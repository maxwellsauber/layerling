'use client';
import {carrierUsesOutsideCrank,carrierHandDriveMeasures} from '@/lib/planetary/carrierHandDriveModel';
import {CarrierArtworkControls} from './CarrierArtworkControls';
import {MechanismTabs,MechanismPage} from './MechanismInspector';
import {CARRIER_ASSEMBLY_STEPS,refreshCarrierArtwork,retainCarrierIds} from '@/lib/planetary/carrierDisplayModel';
import {MechanismUpdateFooter} from './MechanismInspector';
import {useEffect,useRef,useState,useSyncExternalStore} from 'react';
import type {WorkplaneShape} from '@/types/layerling';
import {TerrainNumber,TerrainSection} from './TerrainFields';
import {PlanetarySpinDial} from './PlanetarySpinDial';
import {axialCartridgeOffThread,axialCartridgePacketOffThread,planetaryExampleOffThread} from '@/lib/geometryWorker';
import {axialCartridgePrintProject,carrierBuildArchive} from '@/lib/planetary/exports';
import {axialCartridgeKey,cartridgeSolverState,validateAxialCartridge,axialCartridgeIsComplete,type AxialCartridgeState} from '@/lib/planetary/axialCartridgeModel';
import {planetaryHasNativeScale,planetaryNativeDimensions} from '@/lib/planetary/manufacturingScale';
import {placedPlanetary} from '@/lib/planetary/placement';
import {getMotionPreview,setMotionPreview,clearMotionPreview,subscribeMotionPreview} from '@/lib/planetary/motionPreview';
import {downloadBackup} from '@/lib/backupDownload';
import {solvePlanetary} from '@/lib/planetary/model';
type Props={shape:WorkplaneShape;disabled:boolean;sources?:readonly WorkplaneShape[];onSelectSource?:(id:string)=>void;onInsertExample?:(bytes:Uint8Array)=>Promise<void>;onUpdate:(patch:Partial<WorkplaneShape>)=>void};
export function AxialCartridgeControls({shape,disabled,onUpdate,sources=[],onSelectSource,onInsertExample}:Props){
 const [tab,setTab]=useState('Gears');
 const [draft,setDraft]=useState(shape.axialCartridge!),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const live=useRef(true),job=useRef(0),current=useRef(shape);current.current=shape;const currentSources=useRef(sources);currentSources.current=sources;
 useEffect(()=>{live.current=true;setBusy(false);return()=>{live.current=false;job.current++;clearMotionPreview(shape.id);};},[shape.id]);
 useEffect(()=>setDraft(old=>refreshCarrierArtwork(old,sources)),[sources]);
 useEffect(()=>setDraft(refreshCarrierArtwork(shape.axialCartridge!,sources)),[shape.id,shape.axialCartridge]);
 const motion=useSyncExternalStore(subscribeMotionPreview,()=>getMotionPreview(shape.id),()=>getMotionPreview(shape.id));
 const update=(patch:Partial<AxialCartridgeState>)=>{setDraft(old=>({...old,...patch}));setError('');};
 const apply=async()=>{
  const id=shape.id,original=shape.axialCartridge,children=shape.groupedShapes,token=++job.current;
  try{const recipe=refreshCarrierArtwork(draft,sources);validateAxialCartridge(recipe);setBusy(true);setError('');const next=await axialCartridgeOffThread(recipe,id);
   if(!live.current||job.current!==token||current.current.id!==id||current.current.axialCartridge!==original||current.current.groupedShapes!==children||refreshCarrierArtwork(recipe,currentSources.current)!==recipe)return;
   onUpdate({...placedPlanetary(current.current,retainCarrierIds(next,current.current)),id});clearMotionPreview(id);
  }catch(e){if(live.current&&job.current===token)setError(e instanceof Error?e.message:String(e));}finally{if(live.current&&job.current===token)setBusy(false);}
 };
 const complete=axialCartridgeIsComplete(shape),nativeScale=planetaryHasNativeScale(shape),ready=!busy&&complete&&nativeScale&&shape.axialCartridge?.generatedFor===axialCartridgeKey(draft);
 const num=(label:string,key:keyof AxialCartridgeState,min:number,max:number,step=1)=><TerrainNumber key={key} label={label} value={draft[key] as number} min={min} max={max} step={step} disabled={disabled||busy} onChange={value=>update({[key]:value})}/>;
 const exportFile=async(packet:boolean)=>{const token=++job.current;setBusy(true);setError('');try{const bytes=packet?await axialCartridgePacketOffThread(cartridgeSolverState(draft),draft.totalAxialGap):await axialCartridgePrintProject(shape);if(live.current&&job.current===token)downloadBackup(new Blob([new Uint8Array(bytes)],{type:packet?'application/zip':'model/3mf'}),packet?'Axial-stop-test.zip':draft.carrierOutput?'Planetary-carrier-gearbox.3mf':'Axial-stop-cartridge.3mf');}catch(e){if(live.current&&job.current===token)setError(String(e));}finally{if(live.current&&job.current===token)setBusy(false);}};
 const buildArchive=async()=>{const token=++job.current;setBusy(true);setError('');try{const bytes=await carrierBuildArchive(shape);if(live.current&&job.current===token)downloadBackup(new Blob([new Uint8Array(bytes)],{type:'application/zip'}),'Carrier-build-kit.zip');}catch(e){if(live.current&&job.current===token)setError(String(e));}finally{if(live.current&&job.current===token)setBusy(false);}};
 const insertScene=async(example:'carrier-sasquatch-display'|'sasquatch-forest-carousel'='carrier-sasquatch-display')=>{if(!onInsertExample)return;const token=++job.current;setBusy(true);setError('');try{const bytes=await planetaryExampleOffThread(example);if(live.current&&job.current===token)await onInsertExample(bytes);}catch(e){if(live.current&&job.current===token)setError(String(e));}finally{if(live.current&&job.current===token)setBusy(false);}};
 let summary='';try{const q=solvePlanetary(cartridgeSolverState(draft));summary=`${q.sun} sun / ${q.planet} planet / ${q.ring} ring teeth · ${q.module.toFixed(3)} mm module`;}catch(e){summary=e instanceof Error?e.message:String(e);}
 return <section className="terrain-controls axial-cartridge-controls" aria-label={draft.carrierOutput?"Planetary Carrier Gearbox":"Axial Gear Cartridge"}>
 {draft.carrierOutput?<MechanismTabs id={`gearbox-${shape.id}`} tabs={['Gears','Artwork','Motion','Build','Print']} value={tab} label="Carrier gearbox settings" onChange={setTab}/>:null}
 <div className="mechanism-scroll-body"><fieldset className="mechanism-fields edge-modifier-quick-actions" disabled={disabled||busy}>
 {shape.axialCartridge?.generatedFor==='part-edits-pending'?<p className="mechanism-notice" role="status">Part edits are preserved. Updating rebuilds generated parts from these settings and replaces manual part edits.</p>:null}
 {!complete?<p role="alert">Parts are missing or detached. Apply settings to rebuild the coordinated kit; manual part edits are replaced by regeneration.</p>:null}
 {!nativeScale?<><p role="status">Viewport scaling changes the axial window and tooth clearances.</p><button type="button" disabled={disabled||busy} onClick={()=>{const d=planetaryNativeDimensions(shape);if(d)onUpdate(d);}}>Restore generated size</button></>:null}
 <MechanismPage id={`gearbox-${shape.id}`} name="Gears" active={draft.carrierOutput?tab:'Gears'} linked={Boolean(draft.carrierOutput)}><TerrainSection title={draft.carrierOutput?"Carrier gearbox":"Retained spur cartridge"} open>
  <p>{draft.carrierOutput?"Hold the housing and turn the keyed input knob or crank. The planet journals drive a real carrier plate and hollow output hub at reduced speed.":"Fixed ring/housing, full-height spur gears and a screwed-on axial stop plate. Total axial design clearance is independent of tooth-flank fit. Assembly required."}</p>
  <label className="terrain-field"><span>Layout</span><select aria-label="Axial cartridge layout" disabled={disabled||busy} value={draft.layout} onChange={e=>update({layout:e.target.value as AxialCartridgeState['layout']})}><option value="assembled">Assembled with motion preview</option><option value="print">Separate print parts</option></select></label>
  {num('Gear ring outside diameter (mm)','diameter',40,300)}{num('Full gear face height (mm)','height',6,20)}{num('Planet count','planets',3,8)}{!draft.carrierOutput?num('Finger opening (mm)','opening',12,260):null}
  {num(draft.carrierOutput?'Planet axial design window (mm)':'Total axial design window (mm)','totalAxialGap',.2,1,.05)}
  {draft.carrierOutput?<><TerrainNumber label="Journal radial clearance (mm)" value={draft.journalClearance??.25} min={.15} max={.4} step={.05} disabled={disabled||busy} onChange={journalClearance=>update({journalClearance})}/><TerrainNumber label="Carrier running gap (mm)" value={draft.carrierGap??.3} min={.2} max={.6} step={.05} disabled={disabled||busy} onChange={carrierGap=>update({carrierGap})}/></>:null}
  {!draft.carrierOutput?<AxialWindowComparison applied={shape.axialCartridge!.totalAxialGap} proposed={draft.totalAxialGap}/>:null}
  {num('Pair normal flank gap (mm)','normalGap',.12,.35,.01)}
  <p className="terrain-note">{summary}. Housing floor/lid thickness: 4 / 3 mm. Actual printed play depends on the print and must be measured.</p>

 </TerrainSection>
 {draft.carrierOutput?<TerrainSection title="Input and mounting" open>
  <label className="terrain-field"><span>Sun input</span><select aria-label="Gearbox input" value={draft.inputDrive??'knob'} onChange={e=>update({inputDrive:e.target.value as 'knob'|'crank'})}><option value="knob">Finger knob</option><option value="crank">Hand crank with spinning grip</option></select></label>
  {draft.inputDrive==='crank'?<><label className="terrain-check"><input type="checkbox" checked={carrierUsesOutsideCrank(draft)} onChange={e=>update({outsideCrank:e.target.checked})}/>Outside crank with hand clearance</label><p className="terrain-note">The outside input uses four equal spur pairs below the base, preserving input speed and direction. It includes an 18 mm-radius hand allowance plus 10 mm margin beyond the cage, a removable shaft support and M6 grip cap. Larger footprint; reprint the complete revised kit.</p><TerrainNumber label="Crank radius (mm)" value={draft.crankRadius??30} min={20} max={60} step={1} onChange={crankRadius=>update({crankRadius})}/>{carrierUsesOutsideCrank(draft)?<p className="terrain-note">Input axis offset: {carrierHandDriveMeasures(draft).axis.toFixed(1)} mm. This is a modeled access allowance, not a hand-size certification.</p>:null}</>:null}
  <label className="terrain-check"><input type="checkbox" checked={draft.mountingEars??false} onChange={e=>update({mountingEars:e.target.checked})}/>Housing mounting ears</label>
  <p className="terrain-note">The crank replaces the knob on the same 8 mm keyed input. Two 4.5 mm housing holes accept mounting screws.</p>
 </TerrainSection>:null}
 {draft.carrierOutput?<TerrainSection title="Output and connected stages">
  <label className="terrain-field"><span>Coupled stages</span><select aria-label="Coupled gearbox stages" value={draft.stages??1} onChange={e=>update({stages:Number(e.target.value) as 1|2})}><option value={1}>One stage</option><option value={2}>Two physically coupled stages</option></select></label>
  <label className="terrain-check"><input type="checkbox" checked={draft.displayDeck??false} onChange={e=>update({displayDeck:e.target.checked})}/>Raised carrier display deck</label>
  <label className="terrain-field"><span>Final output motion</span><select aria-label="Carrier output motion" value={draft.outputMotion??'none'} onChange={e=>update({outputMotion:e.target.value as 'none'|'cam'|'slider-crank'})}><option value="none">Rotation only</option><option value="cam">Eccentric cam with captured follower</option><option value="slider-crank">Connecting rod and guided slider</option></select></label>
  <p className="terrain-note">Both stages have fixed housings. The lower carrier's raised key drives the upper sun through its underside socket. Intermediate and final carriers provide different output speeds. Motion modules have a 12 mm nominal stroke.</p>
 </TerrainSection>:null}
 <TerrainSection title="Advanced tooth fit">
  {num('Ring wall (mm)','rim',2,10,.5)}{num('Pressure angle (°)','pressureAngle',14.5,30,.5)}
  {(['sunGap','ringGap'] as const).map(key=><div key={key}><label className="terrain-check"><input type="checkbox" disabled={disabled||busy} checked={draft[key]!==undefined} onChange={e=>update({[key]:e.target.checked?draft.normalGap:undefined})}/>Independent {key==='sunGap'?'sun–planet':'planet–ring'} gap</label>{draft[key]!==undefined?num(`${key==='sunGap'?'Sun–planet':'Planet–ring'} gap (mm)`,key,.12,.35,.01):null}</div>)}
  <button type="button" disabled={disabled||busy} onClick={()=>update({sunTeeth:undefined,planetTeeth:undefined,ringTeeth:undefined,lockedModule:undefined,ratio:undefined})}>Use automatic tooth selection</button>
 </TerrainSection>
 </MechanismPage>
 {draft.carrierOutput?<MechanismPage id={`gearbox-${shape.id}`} name="Artwork" active={tab}><CarrierArtworkControls shape={shape} state={draft} sources={sources} disabled={disabled||busy} onChange={artwork=>update({artwork})} onSelectSource={onSelectSource}/></MechanismPage>:null}
 <MechanismPage id={`gearbox-${shape.id}`} name="Motion" active={draft.carrierOutput?tab:'Motion'} linked={Boolean(draft.carrierOutput)}><TerrainSection title="Motion and inspection" open>
  <div className="terrain-actions"><button type="button" disabled={!ready||draft.layout!=='assembled'} onClick={()=>setMotionPreview(shape.id,{playing:!motion.playing})}>{motion.playing?(draft.carrierOutput?'Pause gearbox':'Pause cartridge'):(draft.carrierOutput?'Play gearbox':'Play cartridge')}</button><button type="button" onClick={()=>setMotionPreview(shape.id,{playing:false,angle:0,explode:0,inspectHousing:false,focus:'all',assemblyStep:-1})}>{draft.carrierOutput?"Reset gearbox":"Reset cartridge"}</button></div>
  <div className="terrain-actions" role="group" aria-label="Cartridge inspection views">
   <button type="button" disabled={!ready||draft.layout!=='assembled'} aria-pressed={!motion.inspectHousing&&motion.explode===0} onClick={()=>setMotionPreview(shape.id,{playing:false,inspectHousing:false,explode:0})}>Solid assembly</button>
   <button type="button" disabled={!ready||draft.layout!=='assembled'} aria-pressed={Boolean(motion.inspectHousing)&&motion.explode===0} onClick={()=>setMotionPreview(shape.id,{playing:false,inspectHousing:true,explode:0})}>See inside</button>
   <button type="button" disabled={!ready||draft.layout!=='assembled'} aria-pressed={!motion.inspectHousing&&motion.explode===10} onClick={()=>setMotionPreview(shape.id,{playing:false,inspectHousing:false,explode:10})}>Exploded parts</button>
  </div>
  <p className="terrain-note">Inspection views pause motion and keep the current gear angle. Viewport only; saved parts and exports stay assembled or print-ready according to Layout.</p>
  <label className="terrain-check"><input type="checkbox" disabled={draft.layout!=='assembled'||!ready} checked={Boolean(motion.inspectHousing)} onChange={e=>setMotionPreview(shape.id,{inspectHousing:e.target.checked})}/>See through housing &amp; lid</label>
  {!draft.carrierOutput?<AxialWindowDiagram height={shape.axialCartridge!.height} gap={shape.axialCartridge!.totalAxialGap}/>:null}
  {shape.axialCartridge?.carrierOutput?(()=>{const q=solvePlanetary(cartridgeSolverState(shape.axialCartridge!));return <p role="status"><strong>{Math.pow(q.ratio,shape.axialCartridge!.stages??1).toFixed(2)} input turns per final output turn</strong><br/>Carrier output at {motion.rpm} input RPM: {(motion.rpm/Math.pow(q.ratio,shape.axialCartridge!.stages??1)).toFixed(2)} RPM. {shape.axialCartridge!.stages===2?`Intermediate carrier: ${(motion.rpm/q.ratio).toFixed(2)} RPM. `:''}Both outputs turn with the input; rings stay fixed.</p>;})():null}
  <PlanetarySpinDial id={shape.id} motion={motion}/>
  <TerrainNumber label="Sun input preview RPM" value={motion.rpm} min={1} max={60} onChange={rpm=>setMotionPreview(shape.id,{rpm})}/>
  <label className="terrain-check"><input type="checkbox" checked={motion.reverse} onChange={e=>setMotionPreview(shape.id,{reverse:e.target.checked})}/>Reverse sun input</label>
  <TerrainNumber label="Cartridge exploded inspection (mm)" value={motion.explode} min={0} max={30} onChange={explode=>setMotionPreview(shape.id,{explode})}/>
  <p>Ring and housing stay fixed; sun drives orbiting planets. Explosion and playback are viewport-only. They do not alter printed geometry.</p>
 </TerrainSection>
 </MechanismPage>
 {draft.carrierOutput?<MechanismPage id={`gearbox-${shape.id}`} name="Build" active={tab}><TerrainSection title="Assembly guide" open>
  <label className="terrain-field"><span>Highlight parts</span><select aria-label="Gearbox part focus" value={motion.focus??'all'} onChange={e=>setMotionPreview(shape.id,{focus:e.target.value as typeof motion.focus,assemblyStep:-1})}><option value="all">All parts</option><option value="input">Input · knob, crank and sun</option><option value="output">Output · carrier and display</option><option value="fixed">Fixed · housing and frame</option></select></label>
  <ol>{CARRIER_ASSEMBLY_STEPS.map((step,index)=><li key={step.title}><button type="button" aria-pressed={motion.assemblyStep===index} onClick={()=>setMotionPreview(shape.id,{assemblyStep:motion.assemblyStep===index?-1:index,playing:false,explode:10})}>{step.title}</button>{motion.assemblyStep===index?<p>{step.text}</p>:null}</li>)}</ol>
  <button type="button" onClick={()=>setMotionPreview(shape.id,{assemblyStep:-1,focus:'all',explode:0})}>Return to assembled view</button>
 </TerrainSection></MechanismPage>:null}
 <MechanismPage id={`gearbox-${shape.id}`} name="Print" active={draft.carrierOutput?tab:'Print'} linked={Boolean(draft.carrierOutput)}><TerrainSection title={draft.carrierOutput?"Print and assembly":"Print and physical test"}>
  <button type="button" disabled={!ready||draft.layout!=='print'} onClick={()=>void exportFile(false)}>{draft.carrierOutput?"Export carrier gearbox 3MF":"Export cartridge print kit 3MF"}</button>
  {draft.carrierOutput?<><button type="button" disabled={!ready||draft.layout!=='print'} onClick={()=>void buildArchive()}>Export build kit ZIP · parts and instructions</button><p className="terrain-note">Includes independent 3MF objects, one STL per part, a parts list and assembly instructions. If Bambu Studio rejects the missing project config, use the STL files in a fresh plate with your own process profile. No slicer profile is embedded.</p>{onInsertExample?<><button type="button" disabled={disabled||busy} onClick={()=>void insertScene('sasquatch-forest-carousel')}>Insert Sasquatch forest carousel</button><button type="button" disabled={disabled||busy} onClick={()=>void insertScene()}>Insert Sasquatch carrier and cam example</button></>:null}</>:null}
  {!draft.carrierOutput?<button type="button" disabled={!ready} onClick={()=>void exportFile(true)}>Export axial-stop test packet ZIP</button>:null}
  <p>{draft.carrierOutput?<>Print every part separately. Build has the assembly guide; the ZIP includes the parts list and full instructions. Starting slicer setup: Tree supports, 0.30 mm top Z, Monotonic top surface, no ironing on running faces.</>:<>Use Separate print parts for slicing. Seat the sun and planets in the housing, fit the lid, then hand-tighten three native printed 4 mm nominal screws. The packet regenerates a clean print layout and includes exact recipe, axial-probe data and blank physical results; manual mesh edits are not copied into it.</>}</p>
  <p>Prototype, not physically verified. No tilt/escape, torque, friction or durability certification. Sampled axial interference is not measured free play. This geometry file embeds no slicer process profile.</p>
 </TerrainSection>
 </MechanismPage></fieldset></div>
 <MechanismUpdateFooter busy={busy} ready={ready} disabled={disabled} error={error} label={draft.carrierOutput?"Update gearbox":"Update cartridge"} dirty={axialCartridgeKey(draft)!==axialCartridgeKey(shape.axialCartridge!)} onUpdate={()=>void apply()} onDiscard={()=>{setDraft(shape.axialCartridge!);setError('');}}/>
 </section>;
}

/** Schematic of the applied recipe, not a rendering of sampled interference. */
function AxialWindowDiagram({height,gap}:{height:number;gap:number}){
 return <figure style={{margin:'12px 0',padding:12,border:'1px solid currentColor',borderRadius:10}} aria-label="Applied axial clearance diagram">
  <figcaption><strong>Applied axial window: {gap.toFixed(2)} mm total</strong></figcaption>
  <svg viewBox="0 0 300 150" role="img" aria-label={`${height} mm full-height gear between stops, ${gap.toFixed(2)} mm total design clearance. Gaps shown enlarged.`} style={{width:'100%',display:'block',marginTop:8}}>
   <rect x="10" y="8" width="120" height="16" rx="3" fill="#817488"/><text x="145" y="21" fill="currentColor" fontSize="12">Lid / upper stop</text>
   <path d="M70 27v17m-5-17h10m-10 17h10" stroke="currentColor"/><text x="145" y="41" fill="currentColor" fontSize="12">{(gap/2).toFixed(3)} mm above</text>
   <rect x="24" y="48" width="92" height="48" rx="3" fill="#e7bd54"/><text x="145" y="77" fill="currentColor" fontSize="12">Full gear: {height} mm</text>
   <path d="M70 100v17m-5-17h10m-10 17h10" stroke="currentColor"/><text x="145" y="114" fill="currentColor" fontSize="12">{(gap/2).toFixed(3)} mm below</text>
   <rect x="10" y="122" width="120" height="16" rx="3" fill="#817488"/><text x="145" y="135" fill="currentColor" fontSize="12">Housing floor</text>
  </svg>
  <p className="terrain-note" style={{marginBottom:0}}>Centered design pose; gaps enlarged for visibility. Changing the window moves the lid stop, keeping gear height unchanged. Apply settings to update this diagram and the model. Printed free play must be measured.</p>
 </figure>;
}

function AxialWindowComparison({applied,proposed}:{applied:number;proposed:number}){
 const delta=proposed-applied;if(!Number.isFinite(delta)||Math.abs(delta)<.00001)return null;
 return <div role="status" aria-label="Pending axial window comparison" style={{padding:10,margin:'8px 0',border:'1px solid var(--border-strong)',borderRadius:8}}>
  <strong>After Apply: lid stop {delta>0?'rises':'lowers'} {Math.abs(delta).toFixed(2)} mm</strong>
  {[{label:'Current',value:applied,color:'#817488'},{label:'Proposed',value:proposed,color:'#d39a26'}].map(row=><div key={row.label} style={{marginTop:8}}>
   <div style={{display:'flex',justifyContent:'space-between'}}><span>{row.label}</span><span>{row.value.toFixed(2)} mm total</span></div>
   <div style={{height:8,background:'var(--border-strong)',borderRadius:4,overflow:'hidden',marginTop:4}}><div style={{height:'100%',width:`${Math.max(0,Math.min(1,row.value))*100}%`,background:row.color}}/></div>
  </div>)}
  <p className="terrain-note" style={{marginBottom:0}}>Bars share a 1 mm scale. Gear height and tooth-flank fit stay unchanged by this axial edit. This is a proposed design change, not measured free play.</p>
 </div>;
}
