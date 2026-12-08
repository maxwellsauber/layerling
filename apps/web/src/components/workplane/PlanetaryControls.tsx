'use client';
import {MechanismUpdateFooter} from './MechanismInspector';
import {planetaryHasNativeScale,planetaryNativeDimensions} from '@/lib/planetary/manufacturingScale';
import {AxialCartridgeControls} from './AxialCartridgeControls';
import {SideDriveControls} from './SideDriveControls';
import {sideDriveFromPlanetary,placedSideDriveUpgrade} from '@/lib/planetary/sideDriveConversion';
import {useContext,useEffect,useId,useRef,useState,useSyncExternalStore,type ReactNode} from 'react';
import type {WorkplaneShape} from '@/types/layerling';
import {defaultPlanetaryPrint,planetaryPrinters,profileFromPlanetary,applyPlanetaryPrint,readPlanetaryPrintProfiles,savePlanetaryPrintProfile,planetaryPrintWarnings,planetaryMaterialDensity,type PlanetaryPrintProfile} from '@/lib/planetary/manufacturing';
import {PlanetarySpinDial} from './PlanetarySpinDial';
import {TerrainNumber,TerrainSection} from './TerrainFields';
import {ProjectVariablesContext} from './ProjectVariablesContext';
import {PLANETARY_PARAMETERS,outerPlanetaryState,planetaryKey,planetarySolutions,solvePlanetary,type PlanetaryState,type PlanetaryAttachment} from '@/lib/planetary/model';
import {placedPlanetary} from '@/lib/planetary/placement';
import {recolorPlanetary} from '@/lib/planetary/colors';
import {makePlanetaryAttachment,containsPlanetary} from '@/lib/planetary/attachments';
import {planetaryMass,type inspectPlanetaryMotion} from '@/lib/planetary/analysis';
import {planetaryProject} from '@/lib/planetary/exports';
import {type CalibrationParameter} from '@/lib/planetary/calibration';
import {downloadBackup} from '@/lib/backupDownload';
import {getMotionPreview,setMotionPreview,clearMotionPreview,subscribeMotionPreview} from '@/lib/planetary/motionPreview';
import {sideDriveOffThread,axialCartridgePacketOffThread,planetaryOffThread,planetaryAxialCheckOffThread,planetaryCheckOffThread,planetaryCalibrationOffThread,planetaryExampleOffThread} from '@/lib/geometryWorker';
import {createLocalId} from '@/lib/localIds';
type Props={shape:WorkplaneShape;onUpdate:(patch:Partial<WorkplaneShape>)=>void;disabled:boolean;children?:ReactNode;sources?:readonly WorkplaneShape[];onSelectSource?:(id:string)=>void;onInsertExample?:(bytes:Uint8Array)=>Promise<void>};
export function PlanetaryInspectorBody(p:Props){return p.shape.axialCartridge?<AxialCartridgeControls {...p}/>:p.shape.sideDrive?<SideDriveControls {...p}/>:p.shape.planetary?<PlanetaryControls {...p}/>:<>{p.children}</>;}
function PlanetaryControls({shape,onUpdate,disabled,sources=[],onSelectSource,onInsertExample}:Props){
 const [draft,setDraft]=useState(shape.planetary!),[busy,setBusy]=useState(false),[error,setError]=useState(''),[tab,setTab]=useState('Gears');
 const tabId=useId(),tabs=['Gears','Fit','Artwork','Motion','Print'];
 const [print,setPrint]=useState(shape.planetary!.manufacturing??defaultPlanetaryPrint()),[profiles,setProfiles]=useState<PlanetaryPrintProfile[]>([]);
 const savedProfileKey=JSON.stringify(shape.planetary?.manufacturing??null);
 useEffect(()=>{setPrint(shape.planetary!.manufacturing??defaultPlanetaryPrint());},[shape.id,savedProfileKey]);
 useEffect(()=>{setProfiles(readPlanetaryPrintProfiles(localStorage));},[]);
 const [cartridgeGap,setCartridgeGap]=useState(.3);
 const [kit,setKit]=useState({reach:30,gripDiameter:16,gripHeight:18,radialClearance:.25,axialClearance:.4});
 const [sourceId,setSourceId]=useState(''),[density,setDensity]=useState(1.24),[mass,setMass]=useState<ReturnType<typeof planetaryMass>>(),[check,setCheck]=useState<ReturnType<typeof inspectPlanetaryMotion>>();
 const [axial,setAxial]=useState<Awaited<ReturnType<typeof planetaryAxialCheckOffThread>>>();
 const [parameter,setParameter]=useState<CalibrationParameter>('normalGap'),[from,setFrom]=useState(.16),[to,setTo]=useState(.28),[step,setStep]=useState(.04);
 const variables=useContext(ProjectVariablesContext),[bindingField,setBindingField]=useState('planetaryDiameter'),[expression,setExpression]=useState('');
 const motion=useSyncExternalStore(subscribeMotionPreview,()=>getMotionPreview(shape.id),()=>getMotionPreview(shape.id));
 useEffect(()=>()=>clearMotionPreview(shape.id),[shape.id]);
 useEffect(()=>setCheck(undefined),[motion.drive]);
 useEffect(()=>{if(!shape.planetary?.outerStage&&motion.drive==='outer-ring')setMotionPreview(shape.id,{drive:'ring',angle:0,outerAngle:0});},[shape.id,shape.planetary?.outerStage,motion.drive]);
 const mounted=useRef(true);useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 const current=useRef({shape,onUpdate});current.current={shape,onUpdate};
 useEffect(()=>{setDraft(shape.planetary!);setBusy(false);setMass(undefined);setCheck(undefined);setAxial(undefined);},[shape.id,shape.planetary]);
 const generation=useRef<AbortController|null>(null);
 useEffect(()=>()=>generation.current?.abort(),[shape.id,shape.planetary]);
 const apply=async()=>{
  generation.current?.abort();const abort=new AbortController();generation.current=abort;
  const id=shape.id,original=shape.planetary,children=shape.groupedShapes;
  setBusy(true);setError('');
  try{const result=await planetaryOffThread(draft,id,abort.signal);
   const old=current.current.shape;if(abort.signal.aborted||old.id!==id||old.planetary!==original||old.groupedShapes!==children)return;
   current.current.onUpdate(placedPlanetary(old,result));
  }catch(e){if(!abort.signal.aborted)setError(e instanceof Error?e.message:String(e));}
  finally{if(mounted.current&&generation.current===abort)setBusy(false);}
 };
 const addSideDrive=async(motor:boolean)=>{
  const original=current.current.shape,source=original.planetary,children=original.groupedShapes;
  generation.current?.abort();const abort=new AbortController();generation.current=abort;
  setBusy(true);setError('');
  try{
   const state=sideDriveFromPlanetary(original,motor),next=await sideDriveOffThread(state,original.id),old=current.current.shape;
   if(abort.signal.aborted||!mounted.current||old.id!==original.id||old.planetary!==source||old.groupedShapes!==children||!planetaryHasNativeScale(old))return;
   current.current.onUpdate(placedSideDriveUpgrade(old,next));clearMotionPreview(old.id);
  }catch(e){if(!abort.signal.aborted&&mounted.current)setError(e instanceof Error?e.message:String(e));}
  finally{if(mounted.current&&generation.current===abort)setBusy(false);}
 };
 const update=(patch:Partial<PlanetaryState>)=>{if(!patch.manufacturing&&['axialAllowance','normalGap','sunGap','ringGap','helix','firstLayerRelief','edgeRelief'].some(k=>k in patch))setPrint(p=>({...p,tested:false}));setDraft(v=>({...v,...patch,generatedFor:undefined}));setError('');setMass(undefined);setCheck(undefined);setAxial(undefined);};
 const fail=(e:unknown)=>setError(e instanceof Error?e.message:String(e));
 const nativeScale=planetaryHasNativeScale(shape),ready=!busy&&nativeScale&&planetaryKey(draft)===shape.planetary?.generatedFor;
 const num=(label:string,key:keyof PlanetaryState,min:number,max:number,step=.1)=><TerrainNumber label={label} value={(draft[key]??({pressureAngle:20,gripDepth:.6,gripCount:24,pinchRise:1.5}[key as 'pressureAngle']??0)) as number} min={min} max={max} step={step} disabled={disabled||busy} onChange={v=>update({[key]:v})}/>;
 const select=(label:string,value:string,options:readonly (readonly [string,string])[],change:(v:string)=>void)=><label className="terrain-field"><span>{label}</span><select aria-label={label} disabled={disabled} value={value} onChange={e=>change(e.target.value)}>{value&&!options.some(([v])=>v===value)?<option value={value}>{value} (unresolved)</option>:null}{options.map(([v,text])=><option key={v} value={v}>{text}</option>)}</select></label>;
 const attachment=(id:string,patch:Partial<PlanetaryAttachment>)=>update({attachments:draft.attachments?.map(a=>a.id===id?{...a,...patch}:a)});
 let summary='',solution:ReturnType<typeof solvePlanetary>|undefined;try{solution=solvePlanetary(draft);summary=`${solution.sun} sun / ${solution.planet} planet / ${solution.ring} ring · module ${solution.module.toFixed(3)} mm · fixed-ring ratio ${solution.ratio.toFixed(3)}:1`;}catch(e){summary=e instanceof Error?e.message:String(e);}
 const targets=[['sun','Sun'],['ring',draft.outerStage?'Coupled ring / outer sun':'Ring'],['all-planets','All inner planets'],...Array.from({length:draft.planets},(_,i)=>[`planet-${i+1}`,`Planet ${i+1}`]),...(draft.outerStage?[['outer-ring','Outer ring'],['all-outer-planets','All outer planets'],...Array.from({length:draft.outerStage.planets},(_,i)=>[`outer-planet-${i+1}`,`Outer planet ${i+1}`])]:[])];
 const exportFile=async()=>{try{downloadBackup(new Blob([new Uint8Array(await planetaryProject(current.current.shape))],{type:'model/3mf'}),'Planetary-spinner.3mf');}catch(e){fail(e);}};
 return <section className="terrain-controls planetary-controls" aria-label="Planetary Gear System">
  <nav className="terrain-tabs shell-opening-options mechanism-tabs" role="tablist" aria-label="Planetary settings" onKeyDown={e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const i=tabs.indexOf(tab),next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;setTab(tabs[next]);e.currentTarget.querySelectorAll<HTMLButtonElement>('[role=tab]')[next]?.focus();}}>{tabs.map(name=><button key={name} id={`${tabId}-${name}`} aria-controls={`${tabId}-content`} tabIndex={tab===name?0:-1} className={tab===name?'active':''} type="button" role="tab" aria-selected={tab===name} onClick={()=>setTab(name)}>{name}</button>)}</nav>
  {!nativeScale&&shape.groupedShapes?.length?<div className="planetary-scale-notice edge-modifier-quick-actions" role="status"><p>Viewport scaling changes gear clearances. Use Gears dimensions to regenerate, or restore the generated size before the dedicated print export.</p><button type="button" disabled={disabled||busy} onClick={()=>{const dimensions=planetaryNativeDimensions(shape);if(dimensions)onUpdate(dimensions);}}>Restore generated size</button></div>:null}
  {shape.planetary?.generatedFor==='part-edits-pending'?<p className="mechanism-notice" role="status">Part edits are preserved. Updating rebuilds generated parts from these settings and replaces manual part edits.</p>:null}
  <div className="terrain-tab-content" id={`${tabId}-content`} role="tabpanel" aria-labelledby={`${tabId}-${tab}`} aria-label={tab}><fieldset className="mechanism-fields edge-modifier-quick-actions" disabled={disabled||busy}>
  {tab==='Gears'?<>
   <TerrainSection title="Configuration" open>
    {select('Preset',draft.preset,[['balanced','Balanced'],['easy-release','Easy release'],['heavy-rim','Heavy rim']],v=>update({preset:v as PlanetaryState['preset'],normalGap:v==='easy-release'?.3:.16,rim:v==='heavy-rim'?5:3}))}
    {num(draft.outerStage?'Inner mechanism diameter (mm)':'Outside diameter (mm)','diameter',40,300)}
    {select('Center',draft.center,[['finger','Finger opening'],['solid','Solid center'],['pinch','Raised pinch pad']],v=>update({center:v as PlanetaryState['center']}))}
    {draft.center==='finger'?num('Finger opening (mm)','opening',12,70):draft.center==='pinch'?num('Pinch pad rise (mm)','pinchRise',.5,3):null}
    {num('Planets','planets',3,8,1)}{num('Gear face thickness (mm)','height',6,20)}
    <p className="terrain-note">{summary}</p>
   </TerrainSection>
   <TerrainSection title="Concentric stage">
    {!draft.outerStage?<button type="button" disabled={disabled||draft.diameter>270} onClick={()=>update({outerStage:{diameter:Math.min(300,Math.max(120,draft.diameter+50)),planets:6,rim:3}})}>Add concentric gear stage</button>:<>
     <TerrainNumber label="Total outside diameter (mm)" value={draft.outerStage.diameter} min={draft.diameter+30} max={300} step={1} onChange={v=>update({outerStage:{...draft.outerStage!,diameter:v}})}/>
     <TerrainNumber label="Outer planets" value={draft.outerStage.planets} min={3} max={8} step={1} onChange={v=>update({outerStage:{...draft.outerStage!,planets:v}})}/>
     <TerrainNumber label="Outer ring wall (mm)" value={draft.outerStage.rim} min={2} max={10} step={.1} onChange={v=>update({outerStage:{...draft.outerStage!,rim:v}})}/>
     <button type="button" onClick={()=>update({outerStage:undefined})}>Remove outer stage</button>
     <p className="terrain-note">A real compound gear joins the inner ring to the outer sun. Two inputs remain: the inner drive and the outer ring. Set the outer-ring input in Motion. Both stages retain independent moving planets.</p>
     {(()=>{try{const q=solvePlanetary(outerPlanetaryState(draft));return <p>Outer: {q.sun}/{q.planet}/{q.ring} · m {q.module.toFixed(3)} mm</p>;}catch(e){return <p role="alert">{e instanceof Error?e.message:String(e)}</p>;}})()}
    </>}
   </TerrainSection>
   <TerrainSection title="Gears & configuration explorer">
    {select('Tooth profile',draft.profile??'involute',[['involute','Involute'],['round','Rounded (experimental)']],v=>update({profile:v as PlanetaryState['profile']}))}
    {num('Pressure angle (°)','pressureAngle',20,30,1)}
    {(['sunTeeth','planetTeeth','ringTeeth','lockedModule','ratio'] as const).map(key=><div key={key}><label className="terrain-check"><input type="checkbox" checked={draft[key]!==undefined} disabled={disabled||busy} onChange={e=>update({[key]:e.target.checked?(key==='sunTeeth'?solution?.sun:key==='planetTeeth'?solution?.planet:key==='ringTeeth'?solution?.ring:key==='lockedModule'?solution?.module:solution?.ratio):undefined})}/>{key==='lockedModule'?'Lock transverse module':key==='ratio'?'Lock fixed-ring ratio':`Lock ${key.replace('Teeth',' tooth count')}`}</label>{draft[key]!==undefined?num(key==='lockedModule'?'Module (mm)':key==='ratio'?'Fixed-ring ratio':key.replace('Teeth',' teeth'),key,key==='lockedModule'?.4:key==='ratio'?1.1:8,key==='lockedModule'?3:key==='ratio'?20:360,key.endsWith('Teeth')?1:.001):null}</div>)}
    <p className="terrain-note">Locked dimensions stay exact. Incompatible locks stop generation. Ratios here describe a conventional fixed-ring gearbox, not the carrierless spinner’s free-spin duration.</p>
    {(()=>{try{return planetarySolutions(draft,5).map(q=><button type="button" key={`${q.sun}/${q.planet}`} onClick={()=>update({sunTeeth:q.sun,planetTeeth:q.planet,ringTeeth:q.ring})}>{q.sun}/{q.planet}/{q.ring} · m {q.module.toFixed(3)} · wall {q.sunWall.toFixed(1)} mm</button>);}catch{return null;}})()}
   </TerrainSection>
   <TerrainSection title="Component colors">{[['sun','Sun','#7351ab'],['ring','Ring','#8b68bd'],['planets',draft.outerStage?'All inner planets':'All planets','#e8b76c'],...Array.from({length:draft.planets},(_,i)=>[`planet-${i+1}`,`Planet ${i+1}`,draft.colors?.planets??'#e8b76c']),...(draft.outerStage?[['outer-ring','Outer ring','#487b93'],['outer-planets','All outer planets','#edbb70'],...Array.from({length:draft.outerStage.planets},(_,i)=>[`outer-planet-${i+1}`,`Outer planet ${i+1}`,draft.colors?.['outer-planets']??'#edbb70'])]:[])].map(([key,label,fallback])=><label className="terrain-field" key={key}><span>{label}</span><input aria-label={`${label} color`} type="color" value={draft.colors?.[key]??fallback} disabled={disabled||!ready} onChange={e=>{try{onUpdate(recolorPlanetary(shape,key,e.target.value));}catch(error){fail(error);}}}/></label>)}</TerrainSection>
   <TerrainSection title="Outer grip">
    {select('Grip',draft.grip??'smooth',[['smooth','Smooth'],['fluted','Rounded flutes'],['scalloped','Soft scallops'],['spiral','Spiral flutes'],['faceted','Polygon grip']],v=>update({grip:v as PlanetaryState['grip']}))}
    {draft.grip&&draft.grip!=='smooth'?<>{draft.grip!=='faceted'?num('Grip depth (mm)','gripDepth',0,Math.max(0,Math.min(1.5,draft.rim-1.6-2*Math.max(draft.firstLayerRelief,draft.edgeRelief)))):null}{num(draft.grip==='faceted'?'Facets':'Grip repeats','gripCount',8,80,1)}<p className="terrain-note">Outside rim only; tooth geometry stays unchanged. A 1.6 mm wall is reserved after edge relief. Polygon grips with too few facets for the rim thickness are rejected; increase facets or rim thickness.</p></>:null}
   </TerrainSection>
  </>:null}
  {tab==='Fit'?<>
   <TerrainSection title="Manufacturing profile">
    {select('Printer',print.printerId,[['generic','Generic FDM'],...planetaryPrinters.map(p=>[p.id,`${p.vendor} ${p.model}`] as const)],v=>setPrint(p=>({...p,printerId:v,tested:false})))}
    {select('Material',print.material,[['pla','PLA'],['matte-pla','Matte PLA'],['petg','PETG'],['petg-hf','PETG-HF'],['custom','Custom']],v=>{setPrint(p=>({...p,material:v as PlanetaryPrintProfile['material'],tested:false}));setDensity(planetaryMaterialDensity(v as PlanetaryPrintProfile['material']));})}
    <TerrainNumber label="Nozzle (mm)" value={print.nozzle} min={.15} max={1.2} step={.05} onChange={v=>setPrint(p=>({...p,nozzle:v,tested:false}))}/><TerrainNumber label="Layer height (mm)" value={print.layerHeight} min={.06} max={.5} step={.02} onChange={v=>setPrint(p=>({...p,layerHeight:v,tested:false}))}/>
    <label className="terrain-field"><span>Profile name</span><input aria-label="Fit profile name" value={print.name} maxLength={100} onChange={e=>setPrint(p=>({...p,name:e.target.value}))}/></label>
    <label className="terrain-check"><input type="checkbox" disabled={disabled||!ready} checked={print.tested} onChange={e=>setPrint(p=>({...p,tested:e.target.checked,testedOn:undefined}))}/>I physically tested these settings</label>
    <label className="terrain-field"><span>Physical results / notes</span><textarea aria-label="Physical calibration notes" value={print.notes} maxLength={2000} onChange={e=>setPrint(p=>({...p,notes:e.target.value}))}/></label>
    <button type="button" disabled={!ready} onClick={()=>{try{const profile=profileFromPlanetary(draft,print);setProfiles(savePlanetaryPrintProfile(localStorage,profile));setPrint(profile);onUpdate({planetary:{...shape.planetary!,manufacturing:profile}});}catch(e){fail(e);}}}>Save current fit profile</button>
    {select('Saved fit profile','',[['','Apply a saved profile…'],...profiles.map(p=>[p.name,`${p.name}${p.tested?' · tested':' · untested'}`] as const)],v=>{const p=profiles.find(p=>p.name===v);if(p){setPrint(p);update(applyPlanetaryPrint(draft,p));}})}
    {planetaryPrintWarnings(draft,print).map(w=><p className="terrain-note" key={w}>{w}</p>)}
    <p className="terrain-note">Use a captive coupon for fit. Start with 4–5 walls and a seam away from sliding contact; do not add slicer compensation twice. Printer identity does not imply these settings were calibrated on that machine.</p>
   </TerrainSection>
   <TerrainSection title="Fit & printability" open>
    {num('Added axial allowance, experimental (mm)','axialAllowance',0,.2,.02)}
    <p>Adds helix-projected flank clearance without changing height or phase. Also increases rotational backlash. Not measured free play; print a calibration coupon.</p>
    {num('Normal flank gap, pair total (mm)','normalGap',.12,.35,.01)}
    {num('Helix angle (°)','helix',18,35,1)}{num('Outer rim (mm)','rim',2,10)}
    {num('First-layer radial relief (mm)','firstLayerRelief',0,.3,.01)}{num('Top-edge radial chamfer (mm)','edgeRelief',.1,.5,.05)}
    {(['sunGap','ringGap'] as const).map(key=><div key={key}><label className="terrain-check"><input type="checkbox" checked={draft[key]!==undefined} onChange={e=>update({[key]:e.target.checked?draft.normalGap:undefined})}/>Independent {key==='sunGap'?'sun–planet':'planet–ring'} gap</label>{draft[key]!==undefined?num(`${key==='sunGap'?'Sun–planet':'Planet–ring'} pair normal gap (mm)`,key,.12,.35,.01):null}</div>)}
    <p className="terrain-note">Transverse module. Clearances stay in absolute millimeters when resizing here. General viewport scaling also scales gaps. Unsupported clearance combinations are rejected rather than clamped by the gear engine.</p>
   </TerrainSection>
   <TerrainSection title="Print notes" open><p>Print flat. Balanced and heavy-rim builds have been successfully printed by Max on the A1; settings are starting points, not universal calibration. Pinch pads and artwork need their own checks. Back-face artwork can require separate assembly or supports.</p></TerrainSection>
  </>:null}
  {tab==='Artwork'?<>
   <TerrainSection title="Attach existing geometry" open>
    {select('Source object',sourceId,[['','Choose sketch, SVG, text or object…'],...sources.filter(p=>p.id!==shape.id&&!p.hole&&!containsPlanetary(p)).map(p=>[p.id,p.name] as const)],setSourceId)}
    <button type="button" disabled={disabled||!sourceId} onClick={()=>{try{const source=sources.find(p=>p.id===sourceId);if(source)update({attachments:[...draft.attachments??[],makePlanetaryAttachment(source,createLocalId('planetary-art'))]});}catch(e){fail(e);}}}>Add attachment</button>
    <p className="terrain-note">Uses a centered copy of the source’s production geometry. Editing a linked source updates the attachment. Source placement is unchanged. Choose an existing extruded sketch for SVG/text artwork.</p>
   </TerrainSection>
   {draft.attachments?.map(a=><TerrainSection key={a.id} title={a.name} open>
    {a.unresolved?<p role="alert">{a.unresolved}</p>:null}
    {select('Attach to',a.target,targets as [string,string][],v=>attachment(a.id,{target:v as PlanetaryAttachment['target']}))}
    {select('Face',a.face,[['front','Front'],['back','Back'],['middle','Middle']],v=>attachment(a.id,{face:v as PlanetaryAttachment['face']}))}
    {select('Operation',a.operation,[['union','Join to component'],['subtract','Cut into component']],v=>attachment(a.id,{operation:v as PlanetaryAttachment['operation']}))}
    {(['x','z','offset','rotation','scale'] as const).map(key=><TerrainNumber key={key} label={key==='x'?'Local X (mm)':key==='z'?'Local Y (mm)':key==='offset'?'Axial offset (mm)':key==='rotation'?'Rotation (°)':'Scale'} value={a[key]} min={key==='scale'?.01:key==='rotation'?-360:-100} max={key==='scale'?10:key==='rotation'?360:100} step={key==='scale'?.01:.1} disabled={disabled||busy} onChange={v=>attachment(a.id,{[key]:v})}/>)}
    <button type="button" onClick={()=>{if(!solution)return;const outer=a.target.startsWith('outer-')||a.target==='all-outer-planets',state=outer&&draft.outerStage?outerPlanetaryState(draft):draft,q=outer?solvePlanetary(state):solution;const ring=a.target==='ring'||a.target==='outer-ring',finger=a.target==='sun'&&state.center==='finger',radius=ring?state.rim*.35:finger?q.sunWall*.35:q.module*((a.target==='sun'?q.sun:q.planet)-2.5)/2-1;const diagonal=Math.hypot(a.source.width,a.source.depth??a.source.size);attachment(a.id,{scale:Math.max(.01,Math.min(10,2*radius/diagonal)),x:ring?state.diameter/2-state.rim/2:finger?state.opening/2+q.sunWall/2:0,z:0});}}>Fit within face envelope</button>
    {a.sourceId&&onSelectSource?<button type="button" onClick={()=>onSelectSource(a.sourceId!)}>Select source object</button>:null}
    <button type="button" disabled={!sourceId} onClick={()=>{try{const source=sources.find(p=>p.id===sourceId);if(source){const replacement=makePlanetaryAttachment(source,a.id);attachment(a.id,{source:replacement.source,sourceId:replacement.sourceId,sourceKey:replacement.sourceKey,name:replacement.name,unresolved:undefined});}}catch(e){fail(e);}}}>Replace with selected source</button>
    {a.sourceId?<button type="button" onClick={()=>attachment(a.id,{sourceId:undefined,sourceKey:undefined,unresolved:undefined})}>Make independent copy</button>:null}
    <button type="button" onClick={()=>update({attachments:draft.attachments?.filter(p=>p.id!==a.id)})}>Remove attachment</button>
   </TerrainSection>)}
   <p className="terrain-note">Static intersections are rejected. Use Make → Check sampled motion after adding artwork; an initial fit does not prove clearance throughout motion.</p>
  </>:null}
  {tab==='Motion'?<>
   <TerrainSection title="Fixed side drive · crank or motor" help="Upgrades this selected gear system through the native geometry worker and normal undo history. Keeps its axis, gear tooth counts, fit settings and linked artwork. A keyed stationary sun and external drive teeth are required. Unsupported sizes or variable bindings are reported without changing the model.">
    <p className="terrain-note">Add a fixed input to these gears. This upgrades the selected object instead of inserting another assembly. The center becomes a keyed stationary sun.</p>
    {draft.crank?<p className="terrain-note">The ring-mounted crank will be replaced by the fixed side input.</p>:null}
    <div className="terrain-actions"><button type="button" disabled={disabled||busy||!ready} onClick={()=>void addSideDrive(false)}>Add side crank to these gears</button><button type="button" disabled={disabled||busy||!ready} onClick={()=>void addSideDrive(true)}>Add motor drive to these gears</button></div>
   </TerrainSection>
   <TerrainSection title="Hand crank">
    <label className="terrain-check"><input type="checkbox" aria-label="Add hand crank" checked={Boolean(draft.crank)} disabled={disabled||Boolean(draft.crank?.kit)} onChange={e=>update({crank:e.target.checked?{reach:20,gripDiameter:10,gripHeight:18}:undefined})}/>Add hand crank to {draft.outerStage?'outer ring':'ring'}</label>
    {draft.crank&&!draft.crank.kit?<>
     {([['reach','Crank reach beyond rim (mm)',12,60],['gripDiameter','Crank grip diameter (mm)',8,16],['gripHeight','Crank grip height (mm)',8,30]] as const).map(([key,label,min,max])=><TerrainNumber key={key} label={label} value={draft.crank![key]} min={min} max={max} step={1} disabled={disabled||busy} onChange={v=>update({crank:{...draft.crank!,[key]:v}})}/>)}
     <button type="button" disabled={!ready||disabled} onClick={()=>setMotionPreview(shape.id,{drive:draft.outerStage?'outer-ring':'ring',angle:0,outerAngle:0,explode:0,playing:true})}>Preview crank drive</button>
     <p className="terrain-note">Integral 4 mm arm and fixed grip, printed on the bed outside the ring. Hold {draft.outerStage?'the intermediate ring to drive the outer stage; the inner mechanism remains free':'the center sun and turn the crank'}. No base or freely spinning grip is included. Keep fingers clear of teeth. The crank adds imbalance.</p>
     <p className="terrain-note">Swept outside diameter: {((draft.outerStage?.diameter??draft.diameter)+2*draft.crank.reach+draft.crank.gripDiameter).toFixed(1)} mm. Artwork can enter this sweep; run sampled motion inspection.</p>
    </>:null}
   </TerrainSection>
   {draft.crank?.kit?<p className="terrain-note">Use the editor’s normal export with all kit parts selected for the complete kit. This rotor belongs to a separate-part kit. Changing its dimensions requires inserting a fresh matching kit; accessory bodies do not regenerate with the rotor.</p>:null}
   <TerrainSection title="Full crank assembly kit">
    <p className="terrain-note">A separate printable copy with a keyed holding base, removable arm, freely rotating grip and four native printed screws. Uses a solid keyed sun instead of the finger opening. Existing artwork is copied as independent snapshots.</p>
    {([['reach','Kit crank reach (mm)',20,60,1],['gripDiameter','Kit grip diameter (mm)',14,16,1],['gripHeight','Kit grip height (mm)',8,30,1],['radialClearance','Grip and key radial clearance (mm)',.15,.4,.05],['axialClearance','Grip total axial clearance (mm)',.2,.8,.1]] as const).map(([key,label,min,max,step])=><TerrainNumber key={key} label={label} value={kit[key]} min={min} max={max} step={step} disabled={disabled||busy} onChange={v=>setKit(old=>({...old,[key]:v}))}/>)}
    {(['full-crank-kit','crank-kit-assembly'] as const).map(example=><button type="button" key={example} disabled={disabled||busy||!ready||!onInsertExample||Boolean(draft.outerStage)} onClick={()=>{
     const id=shape.id,state:PlanetaryState={...draft,manufacturing:draft.manufacturing?{...draft.manufacturing,tested:false}:undefined,center:'solid',crank:{reach:kit.reach,gripDiameter:kit.gripDiameter,gripHeight:kit.gripHeight,kit:{radialClearance:kit.radialClearance,axialClearance:kit.axialClearance}},attachments:draft.attachments?.map(a=>({...a,sourceId:undefined,sourceKey:undefined})),generatedFor:undefined};
     setBusy(true);void planetaryExampleOffThread(example,state).then(async bytes=>{if(mounted.current&&current.current.shape.id===id)await onInsertExample!(bytes);}).catch(e=>{if(mounted.current)fail(e);}).finally(()=>{if(mounted.current)setBusy(false);});
    }}>{example==='full-crank-kit'?'Insert printable full crank kit':'Insert crank assembly study'}</button>)}
    <p className="terrain-note">Print the separated layout. Seat the keyed sun on the base and fit the large retaining screw. Fasten the arm with the two 6 mm printed screws. Slide the sleeve onto its shoulder axle, then tighten the 4 mm printed cap onto the shoulder. The sleeve must remain free. Four 5 mm holes let you screw down the base. Fit-test printed threads before tightening.</p>
    <p className="terrain-note">Single-stage kit; concentric designs keep the integral crank option. Assembly study is a static fit view, not a print layout or a motion simulation. Hand operation only; strength and fit still need physical testing.</p>
   </TerrainSection>
   {!draft.crank?.kit?<TerrainSection title="Motion preview" open>
   <div className="terrain-actions"><button type="button" disabled={disabled||!shape.groupedShapes?.length} onClick={()=>setMotionPreview(shape.id,{playing:!motion.playing})}>{motion.playing?'Pause':'Play'}</button><button type="button" onClick={()=>setMotionPreview(shape.id,{playing:false,angle:0,explode:0,outerAngle:0})}>Reset position</button></div>
   {select('Hold stationary',motion.drive,[['ring','Sun fixed · drive ring'],['sun','Ring fixed · drive sun'],...(draft.outerStage?[['outer-ring','Intermediate ring fixed · drive outer ring'] as const]:[])],v=>setMotionPreview(shape.id,{drive:v as 'ring'|'sun'|'outer-ring',angle:0}))}
   {draft.outerStage&&motion.drive!=='outer-ring'?<label className="terrain-field"><span>Outer ring input: {motion.outerRpm} RPM (0 = held fixed)</span><input aria-label="Outer ring speed (RPM)" type="range" min="-60" max="60" value={motion.outerRpm} onChange={e=>setMotionPreview(shape.id,{outerRpm:Number(e.target.value)})}/></label>:null}
   <label className="terrain-check"><input type="checkbox" checked={Boolean(motion.footprints)} onChange={e=>setMotionPreview(shape.id,{footprints:e.target.checked})}/>Show rotating footprints</label>
   {motion.footprints?<p className="terrain-note">Blue: ring outside. Green: sun teeth. Orange: nominal planet sweep boundaries. Purple: conservative radial bounds including modeled artwork and crank arms, when present. These projected bounds exclude vertical clearance and tilt. Not safe attachment envelopes or a collision-free guarantee.</p>:null}
   <PlanetarySpinDial id={shape.id} motion={motion}/>
   <label className="terrain-field"><span>Drive speed: {motion.rpm} RPM</span><input aria-label="Drive speed (RPM)" type="range" min="1" max="60" value={motion.rpm} onChange={e=>setMotionPreview(shape.id,{rpm:Number(e.target.value)})}/></label>
   <label className="terrain-check"><input type="checkbox" checked={motion.reverse} onChange={e=>setMotionPreview(shape.id,{reverse:e.target.checked})}/>Reverse direction</label>
   <label className="terrain-field"><span>Exploded inspection: {motion.explode.toFixed(0)} mm</span><input aria-label="Exploded preview separation (mm)" type="range" min="0" max="30" value={motion.explode} onChange={e=>setMotionPreview(shape.id,{explode:Number(e.target.value)})}/></label>
   <p className="terrain-note">Artwork follows component motion. Preview only; exports retain printing positions. Closing the inspector resets the preview.</p>
  </TerrainSection>:null}</>:null}
  {tab==='Print'?<>
   <TerrainSection title="Print export" open><button type="button" disabled={disabled||!ready||Boolean(check?.collisions.length)} onClick={()=>{void exportFile();}}>{draft.crank?.kit?'Export kit rotor only (3MF)':draft.attachments?.some(a=>a.face==='back')?'Export assembly 3MF':'Export print-in-place 3MF'}</button><p className="terrain-note">Exports the applied geometry. Update any pending changes first.</p></TerrainSection>
   <TerrainSection title="Inspect & estimate" open>
    <TerrainNumber label="Material density (g/cm³)" value={density} min={.1} max={10} step={.01} onChange={v=>{setDensity(v);setMass(undefined);}}/>
    <button type="button" disabled={!ready} onClick={()=>{try{setMass(planetaryMass(shape,density));}catch(e){fail(e);}}}>Estimate solid mass & balance</button>
    {mass?<p role="status">{mass.mass.toFixed(2)} g CAD-solid estimate · center offset {mass.imbalance.toFixed(3)} mm · ring-drive inertia (sun fixed) {mass.reflectedInertia.toFixed(1)} g·mm². Sliced mass depends on walls and infill; inertia is evaluated in the manufacturing pose.</p>:null}
    <button type="button" disabled={!ready} onClick={()=>{setBusy(true);const checkedShape=shape,checkedDrive=motion.drive;void planetaryCheckOffThread(checkedShape,{drive:checkedDrive,cycle:'repeat',samples:97}).then(result=>{if(mounted.current&&current.current.shape===checkedShape&&getMotionPreview(checkedShape.id).drive===checkedDrive)setCheck(result);}).catch(e=>{if(mounted.current)fail(e);}).finally(()=>{if(mounted.current)setBusy(false);});}}>Check selected-drive sampled motion</button>
    <p className="terrain-note">Uses the selected Motion input; other independent inputs are held fixed. Preview RPM does not change this inspection trajectory. Distributed samples cover the full orientation-repeat interval, not every pose.</p>
    {check?<p role="status">{check.collisions.length?`${check.collisions.length} sampled collisions: ${check.collisions[0].a} / ${check.collisions[0].b}`:'No intersections in sampled poses.'} {check.scope}</p>:null}
   </TerrainSection>
   <TerrainSection title="Axial retention probes">
    <button type="button" disabled={!ready} onClick={()=>{setBusy(true);const checkedShape=shape;void planetaryAxialCheckOffThread(checkedShape).then(result=>{if(current.current.shape===checkedShape)setAxial(result);}).catch(fail).finally(()=>setBusy(false));}}>Check axial interference</button>
    {axial?<><table><thead><tr><th>Planet</th><th>Down: first blocked sample</th><th>Up: first blocked sample</th></tr></thead><tbody>{axial.planets.map(p=><tr key={p.id}><td>{p.name}</td>{p.directions.map(d=><td key={d.direction}>{d.firstBlocked===null?'None through 2 mm':d.firstBlocked===0?'Intersects at rest':`${d.firstBlocked} mm`}</td>)}</tr>)}</tbody></table><p role="status">{axial.scope} Probes: {axial.distances.join(', ')} mm; obstruction threshold 0.005 mm³.</p></>:<p>Probe both axial directions at the printing pose. This checks interference with the sun and ring, not bed adhesion or measured free play.</p>}
   </TerrainSection>
   <TerrainSection title="Calibration laboratory">
    {select('Sweep',parameter,[['axialAllowance','Added axial allowance'],['normalGap','Pair normal gap'],['helix','Helix angle'],['firstLayerRelief','First-layer relief']],v=>{setParameter(v as CalibrationParameter);setFrom(v==='axialAllowance'?0:v==='helix'?20:v==='firstLayerRelief'?.1:.16);setTo(v==='axialAllowance'?.2:v==='helix'?30:v==='firstLayerRelief'?.25:.28);setStep(v==='axialAllowance'?.1:v==='helix'?5:v==='firstLayerRelief'?.05:.04);})}
    <TerrainNumber label="From" value={from} min={0} max={35} step={.01} onChange={setFrom}/><TerrainNumber label="To" value={to} min={0} max={35} step={.01} onChange={setTo}/><TerrainNumber label="Step" value={step} min={.01} max={10} step={.01} onChange={setStep}/>
    <button type="button" disabled={busy||disabled||!onInsertExample} onClick={()=>{const id=shape.id;setBusy(true);void planetaryCalibrationOffThread(draft,parameter,from,to,step,'project').then(async bytes=>{if(mounted.current&&current.current.shape.id===id)await onInsertExample!(bytes);}).catch(e=>{if(mounted.current)fail(e);}).finally(()=>{if(mounted.current)setBusy(false);});}}>Insert calibration coupons into design</button>
    <button type="button" disabled={busy} onClick={()=>{setBusy(true);void planetaryCalibrationOffThread(draft,parameter,from,to,step).then(bytes=>downloadBackup(new Blob([new Uint8Array(bytes)],{type:'application/zip'}),'Planetary-calibration.zip')).catch(fail).finally(()=>setBusy(false));}}>Export captive calibration coupons</button>
    <p className="terrain-note">44 mm captive three-planet mechanisms, at most eight specimens. Raised value tags, a combined print plate, numbered 3MF files, settings and a results sheet. Record release, wobble, retention and measured spin time; no software spin-time predictions.</p>
   </TerrainSection>
   <TerrainSection title="Independent axial-stop test cartridge">
    <p className="terrain-note">A separate single-stage spur kit. Full-height sun and planets are retained between a stationary floor and a screwed-on lid. Housing height sets the axial design window independently of tooth-flank gaps. Assembly required; this does not alter your herringbone spinner.</p>
    <TerrainNumber label="Cartridge total axial design gap (mm)" value={cartridgeGap} min={.2} max={1} step={.05} disabled={busy||disabled} onChange={setCartridgeGap}/>
    {(['axial-cartridge','axial-cartridge-assembly'] as const).map(example=><button type="button" key={example} disabled={busy||disabled||!onInsertExample||Boolean(draft.outerStage)||draft.profile==='round'} onClick={()=>{const id=shape.id;setBusy(true);void planetaryExampleOffThread(example,draft,undefined,cartridgeGap).then(async bytes=>{if(mounted.current&&current.current.shape.id===id)await onInsertExample!(bytes);}).catch(e=>{if(mounted.current)fail(e);}).finally(()=>{if(mounted.current)setBusy(false);});}}>{example==='axial-cartridge'?'Insert axial-stop print kit':'Insert axial-stop assembled kit'}</button>)}
    <button type="button" disabled={busy||disabled||Boolean(draft.outerStage)||draft.profile==='round'} onClick={()=>{setBusy(true);void axialCartridgePacketOffThread(draft,cartridgeGap).then(bytes=>downloadBackup(new Blob([new Uint8Array(bytes)],{type:'application/zip'}),'Axial-stop-test.zip')).catch(e=>{if(mounted.current)fail(e);}).finally(()=>{if(mounted.current)setBusy(false);});}}>Export axial-stop test packet ZIP</button>
    <p className="terrain-note">Single-stage involute teeth only. Print the separate parts, seat the sun/planets in the housing, then fit the lid and three native printed screws. Hold the housing and turn the sun through its finger opening. Hide the lid or use section view to inspect. Assembled layout has native fixed-ring/sun-input preview; use the print layout for slicing. Artwork/cranks are not copied. Design gap is not measured printed free play; tilt/escape and durability remain unverified.</p>
   </TerrainSection>
   <TerrainSection title="Editable example projects">{(['sasquatch-forest-carousel','cranky-sasquatch-display','cranky-sasquatch-counterrotation','cranky-kinetic-display','classic','orbiting-artwork','kinetic-logo','product-family','concentric','hand-crank','full-crank-kit','crank-kit-assembly','side-crank','side-crank-print','side-motor','side-motor-print'] as const).map(example=><button key={example} type="button" disabled={busy||disabled||!onInsertExample} onClick={()=>{const id=shape.id;setBusy(true);void planetaryExampleOffThread(example).then(async bytes=>{if(mounted.current&&current.current.shape.id===id)await onInsertExample!(bytes);}).catch(e=>{if(mounted.current)fail(e);}).finally(()=>{if(mounted.current)setBusy(false);});}}>{`Insert ${example.replaceAll('-',' ')}`}</button>)}<p>Adds editable objects beside the current design in one undo step. Artwork links and example variables are preserved.</p></TerrainSection>
   {variables.bind?<TerrainSection title="Global Variables & Design Variants">
    {select('Parameter',bindingField,Object.keys(PLANETARY_PARAMETERS).map(k=>[k,k.replace('planetary','')]),setBindingField)}
    <label className="terrain-field"><span>Expression</span><input aria-label="Planetary variable expression" value={expression} onChange={e=>setExpression(e.target.value)}/></label>
    <button type="button" disabled={disabled} onClick={()=>{try{variables.bind!(shape.id,bindingField,expression);}catch(e){fail(e);}}}>Bind expression</button><p>Uses project variables and the existing Design Variants panel. Integer fields must evaluate to whole numbers.</p>
   </TerrainSection>:null}
  </>:null}
  </fieldset></div>
  <MechanismUpdateFooter busy={busy} ready={ready} disabled={disabled} error={error} label="Update gears" dirty={planetaryKey(draft)!==planetaryKey(shape.planetary!)} onUpdate={()=>void apply()} onDiscard={()=>{setDraft(shape.planetary!);setPrint(shape.planetary!.manufacturing??defaultPlanetaryPrint());setError('');setMass(undefined);setCheck(undefined);setAxial(undefined);}}/>
 </section>;
}
