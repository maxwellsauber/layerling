'use client';
import { FrameCornerControls } from './FrameCornerControls';
import { preserveCubeSize } from '@/lib/terrain/frameCube';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Download } from 'lucide-react';
import type { WorkplaneShape } from '@/types/layerling';
import { TerrainHelp, TerrainNumber, TerrainSection as Section } from './TerrainFields';
import { getManifoldRuntime } from '@/lib/editorMeshCore';
import { buildDisplayFrame } from '@/lib/displayFrame/geometry';
import { displayFrameArchive, displayFrameProject } from '@/lib/displayFrame/exports';
import { artworkPositionLimits, backingEdgeClearance, backingDimensions, frameMounting, displayFrameKey, type DisplayFrameState, type FrameMountingSettings } from '@/lib/displayFrame/model';
import { displayFramePreview, displayFrameAssemblyPose } from '@/lib/displayFrame/preview';
import { downloadBackup } from '@/lib/backupDownload';
type Props={shape:WorkplaneShape;onUpdate:(patch:Partial<WorkplaneShape>)=>void;disabled:boolean;children?:ReactNode};
export function DisplayFrameInspectorBody(props:Props){return props.shape.displayFrame?<DisplayFrameControls {...props}/>:<>{props.children}</>;}
const tabs=['Frame','Artwork','Mounting','Preview','Advanced'] as const;
export function DisplayFrameControls({shape,onUpdate,disabled,children}:Props){
 const [s,set]=useState(shape.displayFrame!),[busy,setBusy]=useState(false),[error,setError]=useState(''),[tab,setTab]=useState<typeof tabs[number]>('Frame');
 const tabId=useId();
 const exportPrinter='h2d' as const;
 const latest=useRef({shape,onUpdate,disabled});latest.current={shape,onUpdate,disabled};
 const revision=useRef(0),pending=useRef(false);
 useEffect(()=>{revision.current++;pending.current=!!shape.displayFrame!.generatedFor&&shape.displayFrame!.generatedFor!==displayFrameKey(shape.displayFrame!);set(shape.displayFrame!);setError('');setBusy(false);},[shape.id,shape.displayFrame]);
 useEffect(()=>()=>{revision.current++;},[]);
 const update=(patch:Partial<DisplayFrameState>)=>{pending.current=true;set(current=>{const next={...current,...patch},limits=artworkPositionLimits(next);return {...next,artworkX:Math.max(-limits.x,Math.min(limits.x,next.artworkX??0)),artworkY:Math.max(-limits.y,Math.min(limits.y,next.artworkY??0))};});setError('');};
 const preview=(patch:Partial<DisplayFrameState>)=>{const next={...s,...patch};set(next);if(pending.current)return;try{onUpdate(displayFramePreview({...shape,displayFrame:next}));setError('');}catch(e){setError(e instanceof Error?e.message:String(e));}};
 useEffect(()=>{
  if(!pending.current||disabled)return;
  const token=++revision.current;
  const timer=setTimeout(()=>{void (async()=>{
   setBusy(true);setError('');
   try{
    const runtime=await getManifoldRuntime();
    if(token!==revision.current||latest.current.disabled)return;
    const current=latest.current.shape;
    const result=buildDisplayFrame({...s,exploded:false,showLooseScrews:false},current.id,runtime);
    if(token!==revision.current)return;
    pending.current=false;
    latest.current.onUpdate(displayFramePreview({...result.shape,...displayFrameAssemblyPose(current),id:current.id,name:current.name,displayFrame:{...result.shape.displayFrame!,exploded:s.exploded,showLooseScrews:s.showLooseScrews}}));
   }catch(e){if(token===revision.current)setError(e instanceof Error?e.message:String(e));}
   finally{if(token===revision.current)setBusy(false);}
  })();},250);
  return ()=>{clearTimeout(timer);revision.current++;};
 },[s,disabled]);
 const frame=(patch:Partial<DisplayFrameState['frame']>)=>{const next={...(patch.profileWidth!==undefined?preserveCubeSize(s.frame,shape):s.frame),...patch};next.profileWidth=Math.max(next.profileWidth,26,next.rimWidth+next.clearance+21);update({frame:next});};
 const m=frameMounting(s);
 const mount=(patch:Partial<FrameMountingSettings>)=>{const next={...m,...patch};if(next.fastener==='printed'){next.bossDiameter=Math.max(next.bossDiameter,next.screwDiameter+2*next.threadClearance+4);next.bossHeight=Math.max(next.bossHeight,Math.ceil((2.35*next.threadPitch+1.2)*10)/10);next.tabWidth=Math.max(next.tabWidth,next.screwDiameter+2*next.threadClearance+4);next.inset=Math.max(next.inset,next.bossDiameter/2);}const margin=next.mode==='tabs'?Math.max(s.margin,next.tabWidth+2+next.clearance):s.margin;update({mounting:next,...(next.mode==='tabs'&&s.content.length?{margin,width:Math.max(s.width,(s.contentWidth??0)+2*margin),depth:Math.max(s.depth,(s.contentDepth??0)+2*margin)}:{})});};
 const locked=disabled||busy;
 const mn=(label:string,key:Exclude<keyof FrameMountingSettings,'mode'|'fastener'|'artworkOffset'|'pocketDepth'|'pocketClearance'>,min:number,max:number,step=.1)=><TerrainNumber label={label} help={key==='bossHeight'?'Socket depth includes the closed roof. When the artwork offset is smaller, sockets extend into the object and require sufficient solid material.':key==='inset'?'Distance of the preferred mounting positions from the artwork edges. Positions adapt to available solid underside material.':key==='threadPitch'?'Coarser threads are easier to print; socket depth must allow at least two full turns.':key==='clearance'?'Vertical clearance between the artwork and retaining tabs.':undefined} value={m[key]} min={min} max={max} step={step} disabled={locked} onChange={value=>mount({[key]:value})}/>;
 const num=(label:string,key:'width'|'depth'|'boardThickness'|'standAngle',min:number,max:number,step=1)=><TerrainNumber label={label} value={s[key]} min={min} max={max} step={step} disabled={locked} onChange={value=>update({[key]:value})}/>;
 const fn=(label:string,key:'profileWidth'|'maxRailLength'|'acrylicThickness'|'coverGap'|'clearance'|'clipClearance'|'rimWidth',min:number,max:number,step=.1)=><TerrainNumber label={label} value={s.frame[key]} min={min} max={max} step={step} disabled={locked} onChange={value=>frame({[key]:value})}/>;
 const check=(label:string,value:boolean,change:(v:boolean)=>void)=><label className="terrain-check"><input type="checkbox" aria-label={label} checked={value} disabled={locked} onChange={e=>change(e.target.checked)}/>{label}</label>;
 const run=async(project=false)=>{setBusy(true);setError('');try{const result=buildDisplayFrame({...s,exploded:false,showLooseScrews:false},shape.id,await getManifoldRuntime());{const bytes=await (project?displayFrameProject(s,result,exportPrinter):displayFrameArchive(s,result,exportPrinter));downloadBackup(new Blob([new Uint8Array(bytes)],{type:project?'model/3mf':'application/zip'}),project?'Display-Frame-Bambu-Project.3mf':'Display-Frame-Kit.zip');}}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 return <section className="terrain-controls" aria-label="Display Frame">
  <div className="terrain-tabs shell-opening-options" role="tablist" aria-label="Display frame settings tabs" onKeyDown={e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const index=tabs.indexOf(tab),next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(index+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;setTab(tabs[next]);e.currentTarget.querySelectorAll<HTMLButtonElement>('[role=tab]')[next]?.focus();}}>
   {tabs.map(name=><button type="button" role="tab" id={`${tabId}-${name}`} aria-controls={`${tabId}-content`} aria-selected={tab===name} tabIndex={tab===name?0:-1} className={tab===name?'active':''} key={name} onClick={()=>setTab(name)}>{name}</button>)}
  </div>
  <div className="terrain-tab-content" role="tabpanel" id={`${tabId}-content`} aria-labelledby={`${tabId}-${tab}`} key={tab}>
  {tab==='Frame'?<>
  <div className="terrain-summary"><strong>{s.content.length?`Framing ${s.content.map(c=>c.name).join(', ')}`:'Display frame with empty backing'}</strong>{!s.content.length?<span>Select artwork before adding a frame, or set the opening dimensions below.</span>:null}</div>
  <Section title="Backing and contents" help="Changes apply automatically. Content margin sets the space around the artwork. Backing edge clearance adjusts only the backing size; its help explains total versus per-edge clearance." open>{num('Opening width (mm)','width',Math.max(30,s.contentWidth??0),1500)}{num('Opening height (mm)','depth',Math.max(40,s.contentDepth??0),1500)}{num('Backing thickness (mm)','boardThickness',1,10,.1)}<TerrainNumber label="Backing corner radius (mm)" value={s.backingCornerRadius??2} min={0} max={Math.min(backingDimensions(s).width,backingDimensions(s).depth)/2} step={.5} disabled={locked} onChange={backingCornerRadius=>update({backingCornerRadius})} help="Rounds the backing’s outer corners to help reduce lifting. Default: 2 mm. Set 0 for square corners. Overall backing dimensions and edge clearance stay the same. Included in print and backing cut exports."/><TerrainNumber label="Backing edge clearance (total) (mm)" value={backingEdgeClearance(s)} min={0} max={2} step={.05} disabled={locked} onChange={backingEdgeClearance=>update({backingEdgeClearance})} help={`Total edge-to-edge play across width AND height, not per side. 0.2 mm total means 0.1 mm per edge when centered. Smaller clearance makes the backing larger: new size = old size + old clearance − new clearance. Example: reducing 0.8 to 0.2 mm adds 0.6 mm to EACH dimension, so 38 × 48 becomes 38.6 × 48.6 mm. Thickness stays unchanged. Current backing: ${backingDimensions(s).width.toFixed(2)} × ${backingDimensions(s).depth.toFixed(2)} × ${s.boardThickness.toFixed(2)} mm. Clips, rails, cube pockets and acrylic stay unchanged.`}/>{s.content.length?<TerrainNumber label="Content margin (mm)" value={s.margin} min={0} max={100} disabled={locked} onChange={margin=>update({margin,width:Math.max(30,(s.contentWidth??0)+2*margin),depth:Math.max(40,(s.contentDepth??0)+2*margin)})}/>:null}</Section>
  <Section title="Frame rails" help="Rails use hidden corner clips and straight clips at long rail splices. Maximum rail length controls segmentation; it does not resize the frame opening." open>{fn('Frame face width (mm)','profileWidth',26,50)}{fn('Maximum frame rail length (mm)','maxRailLength',90,1000,1)}{fn('Backing lip engagement (mm)','rimWidth',2,10)}</Section>
  <FrameCornerControls shape={shape} frame={s.frame} onChange={frame} disabled={locked}/>
  <Section title="Acrylic cover" help="Includes a blue workplane reference plus SVG/DXF cut files. The blue sheet is a cutting reference, not a printable part.">{check('Include acrylic cover',s.acrylic,acrylic=>update({acrylic}))}{s.acrylic?<>{fn('Acrylic thickness (mm)','acrylicThickness',1,10)}{fn('Clearance above contents (mm)','coverGap',1,100)}{check('Show acrylic cover',s.frame.showAcrylic,showAcrylic=>frame({showAcrylic}))}</>:null}</Section>
  </>:null}
  {tab==='Artwork'?<>
  {s.content.length?<Section title="Artwork position" help="Positive horizontal moves right; positive vertical moves toward the top. Mounts, screw holes and glue pockets follow the artwork while the frame opening stays fixed." open>
   {(['x','y'] as const).map(axis=>{const key=axis==='x'?'artworkX':'artworkY',label=axis==='x'?'Horizontal position (mm)':'Vertical position (mm)',limit=artworkPositionLimits(s)[axis],sliderLimit=Math.floor(limit*2)/2,value=s[key]??0;return <div key={axis}>
    <TerrainNumber label={label} help={axis==='x'?'Positive moves right, negative moves left within the fixed opening.':'Positive moves toward the top of the frame, negative toward the bottom. Mounts and pockets move with the artwork.'} value={value} min={-limit} max={limit} step={.5} disabled={locked} onChange={value=>update({[key]:value})}/>
    <input type="range" aria-label={axis==='x'?'Horizontal position slider':'Vertical position slider'} min={-sliderLimit} max={sliderLimit} step={.5} value={value} disabled={locked||sliderLimit===0} style={{width:'100%'}} onChange={e=>update({[key]:Number(e.target.value)})}/>
   </div>;})}
   <div className="terrain-actions edge-modifier-quick-actions"><button type="button" disabled={locked} onClick={()=>update({artworkX:0,artworkY:0})}>Center artwork</button></div>
   
  </Section>:null}
  <Section title="Artwork attachment" help="Choose adhesive, a locating pocket, threaded underside mounts, or removable retaining tabs. Matching printable screws and sockets are included when selected." open>
   <label className="terrain-field edge-modifier-field"><span>Attachment method<TerrainHelp label="Attachment method" text="Hidden mounting bosses use rear-entry screws. Retaining tabs capture level artwork edges and require extra margin. Glue locating pockets register the artwork without screws."/></span><select aria-label="Attachment method" disabled={locked} value={m.mode} onChange={e=>mount({mode:e.target.value as FrameMountingSettings['mode']})}><option value="none">None / adhesive</option><option value="pocket" disabled={!s.content.length}>Glue locating pocket</option><option value="bosses" disabled={!s.content.length}>Hidden mounting bosses</option><option value="tabs" disabled={!s.content.length}>Retaining tabs</option></select></label>
   {(m.mode==='bosses'||m.mode==='tabs')?<><label className="terrain-field edge-modifier-field"><span>Fasteners<TerrainHelp label="Fasteners" text="Printed coarse screws use Layerling Thread geometry, with matching blind sockets and screws included in the export. Purchased screws use pilot holes. Select filament and process settings in Bambu Studio before slicing."/></span><select aria-label="Fasteners" disabled={locked} value={m.fastener} onChange={e=>mount(e.target.value==='printed'?{fastener:'printed',screwDiameter:Math.max(6,m.screwDiameter),bossDiameter:Math.max(12,m.bossDiameter),bossHeight:Math.max(8,m.bossHeight),tabWidth:Math.max(12,m.tabWidth),threadPitch:1.5,threadClearance:.2}:{fastener:'purchased',screwDiameter:3,pilotDiameter:2.6})}><option value="printed">Printed coarse screws + threads</option><option value="purchased">Purchased thread-forming screws</option></select></label>{mn('Screw diameter (mm)','screwDiameter',m.fastener==='printed'?4:2,m.fastener==='printed'?12:5)}{m.fastener==='printed'?<>{mn('Thread pitch (mm)','threadPitch',.6,Math.min(3,m.screwDiameter*.4))}{mn('Thread fit clearance (mm)','threadClearance',.1,.4,.025)}</>:mn('Pilot hole diameter (mm)','pilotDiameter',1.5,m.screwDiameter-.1)}</>:null}
   {m.mode==='pocket'?<>
    <TerrainNumber label="Pocket depth (mm)" help="Shallow locating recess following the actual artwork base. Artwork seats on its floor for gluing. Leaves at least 0.8 mm of backing below it; use the printed backing export to retain the recess." value={m.pocketDepth??.6} min={.1} max={Math.max(.1,s.boardThickness-.8)} step={.1} disabled={locked} onChange={pocketDepth=>mount({pocketDepth})}/>
    <TerrainNumber label="Pocket clearance (mm)" help="Extra clearance on each side of the artwork outline. For example, 0.25 mm gives 0.5 mm extra across the full pocket." value={m.pocketClearance??.25} min={0} max={2} step={.05} disabled={locked} onChange={pocketClearance=>mount({pocketClearance})}/>
    
   </>:null}
   {m.mode==='bosses'?<>{mn('Boss diameter (mm)','bossDiameter',8,24)}<TerrainNumber label="Artwork offset (mm)" help="Zero seats the object directly on the backing. Positive values raise it on integral spacers. Sockets extend into the artwork where needed; leave enough solid material above them." value={m.artworkOffset??m.bossHeight} min={0} max={12} step={.5} disabled={locked} onChange={artworkOffset=>mount({artworkOffset})}/>{mn('Mount socket depth (mm)','bossHeight',3,12)}{mn('Boss inset (mm)','inset',m.bossDiameter/2,50)}</>:null}
   {m.mode==='tabs'?<>{mn('Tab overlap (mm)','tabOverlap',1,8)}{mn('Tab width (mm)','tabWidth',m.fastener==='printed'?m.screwDiameter+2*m.threadClearance+4:6,24)}{mn('Tab thickness (mm)','tabThickness',1.6,4)}{mn('Artwork clearance (mm)','clearance',.1,.6)}</>:null}
  </Section>
  </>:null}
  {tab==='Mounting'?<>
  <Section title="Mounting and folding easel" help="The folding leg uses faceted hinge housings, wraparound stops and two 5 mm printed pins. Export matching backing, leg and pins; earlier 3 mm pins are incompatible. Test hinge fit and strength before use. Folded hinges project behind the frame; allow wall clearance. Backings with both front retaining posts and rear hinges may need supports." open>{check('Keyhole wall hangers',s.frame.wallHanger,wallHanger=>frame({wallHanger}))}{s.frame.wallHanger?(['north','east','south','west'] as const).map(edge=><div key={edge}>{check(`${edge} hanger`,s.frame.hangerEdges.includes(edge),enabled=>frame({hangerEdges:enabled?[...s.frame.hangerEdges,edge]:s.frame.hangerEdges.filter(e=>e!==edge)}))}</div>):null}{check('Folding easel stand',s.stand,stand=>update({stand}))}{s.stand?<>{num('Easel opening stop (degrees)','standAngle',25,40)}{check('Preview stand open',!!s.standOpen,standOpen=>update({standOpen}))}</>:null}</Section>
  </>:null}
  {tab==='Preview'?<>
  <Section title="Preview" help="Changes the workspace layout immediately. Bambu project and ZIP exports always retain their manufacturing print layouts." open>{check('Exploded view',!!s.exploded,exploded=>preview({exploded}))}{check('Show screws on workplane',s.showLooseScrews??true,showLooseScrews=>preview({showLooseScrews}))}</Section>
  </>:null}
  {tab==='Advanced'?<>
  <Section title="Connector fit" help="These settings affect mechanical fit. Print the corner-fit test before the full frame. Retaining shoulder pull adjusts straight clips only; rail pockets and backing are unchanged." open>{fn('Assembly clearance (mm)','clearance',.1,.4,.05)}{fn('Fork spring preload (mm)','clipClearance',.05,.3,.025)}<TerrainNumber label="Retaining shoulder pull (mm)" help="Moves each straight clip shoulder toward the joint to keep it pulled closed. Starts at 0.2 mm per end; zero removes axial pull. Changing this value alone requires reprinting clips only. The rounded-nose travel-stop revision requires matching regenerated rails/blocks and straight clips. It prevents over-insertion; increasing shoulder pull does not replace that stop." value={s.frame.clipShoulderPull??.2} min={0} max={.4} step={.05} disabled={locked} onChange={clipShoulderPull=>frame({clipShoulderPull})}/></Section>
  <Section title="Editable objects" help="Conversion keeps the current parts but removes parametric regeneration. Convert before manual geometry edits. Regeneration otherwise replaces generated parts and restores source artwork."><div className="terrain-actions edge-modifier-quick-actions"><button type="button" disabled={locked} onClick={()=>onUpdate({displayFrame:undefined})}>Convert to editable objects</button></div></Section>
  {children?<Section title="Object properties">{children}</Section>:null}
  </>:null}
  </div>
  <footer className="terrain-generation-footer edge-modifier-footer" aria-label="Display frame generation actions">
   <span role="status">{busy?'Building display frame…':s.generatedFor===displayFrameKey(s)?'Up to date':'Updating frame…'}</span>
   {error?<p role="alert">{error}</p>:null}
   <div className="terrain-actions edge-modifier-quick-actions"><button type="button" title="One Bambu Studio project with named plates for every printable component" className="primary" disabled={locked||pending.current||!!error} onClick={()=>void run(true)}><Download size={14}/>Export Bambu project</button><button type="button" title="Combined project plus individual STL, 3MF, SVG and DXF files" disabled={locked||pending.current||!!error} onClick={()=>void run()}><Download size={14}/>Export manufacturing ZIP</button></div>
  </footer>
 </section>;
}
