'use client';
import {individualDancers,type DanceFormation} from '@/lib/planetary/danceFormation';
import {useId,useState} from 'react';
import type {WorkplaneShape} from '@/types/layerling';
import {createLocalId} from '@/lib/localIds';
import {containsPlanetary,makePlanetaryAttachment} from '@/lib/planetary/attachments';
import {outerPlanetaryState,solvePlanetary} from '@/lib/planetary/model';
import {sideDriveMechanism,type SideDriveState,type SideDriveArtwork} from '@/lib/planetary/sideDriveModel';
import {TerrainNumber,TerrainSection} from './TerrainFields';
type Props={shape:WorkplaneShape;state:SideDriveState;sources:readonly WorkplaneShape[];disabled:boolean;onChange:(artwork:SideDriveArtwork[])=>void;onSelectSource?:(id:string)=>void};
export function SideDriveArtworkControls({shape,state,sources,disabled,onChange,onSelectSource}:Props){
 const artworkGroup=useId();
 const [sourceId,setSourceId]=useState(''),[error,setError]=useState(''),[formation,setFormation]=useState<DanceFormation>('circle'),[everyOther,setEveryOther]=useState(false);
 const choices=sources.filter(p=>p.id!==shape.id&&!p.hole&&!containsPlanetary(p));
 const targets:[string,string][]=[['base','Fixed base'],['backdrop','Stationary backdrop'],['upper-second','Second articulated figure'],['centerpiece','Stationary centerpiece · removable'],['upper-output','Upper rotating stage'],['upper-slider','Upper guided dancer'],['sun','Stationary sun'],['ring','Driven inner ring'],['all-planets','All inner planets'],...Array.from({length:state.planets},(_,i)=>[`planet-${i+1}`,`Inner planet ${i+1}`] as [string,string]),...(state.concentric?[['outer-ring','Driven outer ring'],['all-outer-planets','All outer planets'],...Array.from({length:state.outerPlanets},(_,i)=>[`outer-planet-${i+1}`,`Outer planet ${i+1}`]) ] as [string,string][]:[])];
 const update=(id:string,patch:Partial<SideDriveArtwork>)=>{onChange((state.artwork??[]).map(a=>a.id===id?{...a,...patch}:a));setError('');};
 const fit=(a:SideDriveArtwork)=>{try{
  const core=sideDriveMechanism(state),outer=a.target.startsWith('outer-')||a.target==='all-outer-planets',s=outer?outerPlanetaryState(core):core,q=solvePlanetary(s),ring=a.target==='ring'||a.target==='outer-ring',base=a.target==='base',sun=a.target==='sun';
  const radius=base?state.diameter/10:ring?s.rim*.35:q.module*((sun?q.sun:q.planet)-2.5)/2-1;
  update(a.id,{scale:Math.max(.01,Math.min(10,2*radius/Math.hypot(a.source.width,a.source.depth??a.source.size))),x:base?-state.diameter/3:ring?s.diameter/2-s.rim/2:sun?8:0,z:0});
 }catch(e){setError(String(e));}};
 const select=(label:string,value:string,options:readonly (readonly [string,string])[],change:(value:string)=>void,unavailable=false)=><label className="terrain-field"><span>{label}</span><select aria-label={label} value={value} disabled={disabled||unavailable} onChange={e=>change(e.target.value)}>{options.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>;
 return <TerrainSection title="Artwork on this drive" open help="Copies the source production geometry and keeps it linked. Update assembly builds the attachment; the source object stays in place. Artwork follows its gear during playback. Static overlaps with the drivetrain are rejected; sampled motion inspection checks poses during rotation. Fits are not physically certified.">
  {state.artwork?.some(a=>a.unresolved)?<><button type="button" disabled={disabled} onClick={()=>onChange(state.artwork!.map(a=>a.unresolved?{...a,sourceId:undefined,sourceKey:undefined,unresolved:undefined}:a))}>Use saved artwork for missing sources</button><p className="terrain-note">Keeps each stored artwork copy and removes only broken source links. Existing sources remain linked.</p></>:null}
  {select('Cranky artwork source',sourceId,[['','Choose sketch, SVG, text or object…'],...choices.map(p=>[p.id,p.name] as const)],setSourceId,!choices.length)}
  <button type="button" disabled={disabled||!choices.some(p=>p.id===sourceId)||(state.artwork?.length??0)>=24} onClick={()=>{try{const source=choices.find(p=>p.id===sourceId)!;onChange([...(state.artwork??[]),{...makePlanetaryAttachment(source,createLocalId('cranky-art')),target:'all-planets'}]);setError('');}catch(e){setError(String(e));}}}>Add artwork to drive</button>
  {!state.artwork?.length?<p className="terrain-note">{choices.length?'Choose a workplane object, then add it to a gear or the fixed base.':'Add a sketch, SVG, text or another object to your workplane to use as artwork.'}</p>:null}
  {state.artwork?.map((a,index)=><TerrainSection key={a.id} title={a.name} name={artworkGroup} open={index===0}>
   {a.unresolved?<p role="alert">{a.unresolved}. Restore the source or make an independent copy.</p>:null}
   <label className="terrain-check"><input type="checkbox" disabled={disabled||a.target==='backdrop'||a.target==='centerpiece'||a.target.startsWith('upper-')} checked={Boolean(a.connector)} onChange={e=>update(a.id,e.target.checked?{connector:{kind:'hex-screw',clearance:.25},target:a.target==='base'||a.target==='centerpiece'||a.target.startsWith('upper-')||/^(all-(outer-)?planets|(outer-)?planet-[1-8])$/.test(a.target)?a.target:'all-planets',operation:'union',face:'front',offset:0}:{connector:undefined})}/>Removable keyed artwork mount</label>
   {a.connector?<><TerrainNumber label="Artwork socket radial clearance (mm)" value={a.connector.clearance} min={.15} max={.4} step={.05} disabled={disabled} onChange={clearance=>update(a.id,{connector:{kind:'hex-screw',clearance}})}/><p className="terrain-note">8 mm across-flats keyed post, 16 mm socket pedestal and native 4 mm cross screw. Front-mounted planets, fixed base or stationary centerpiece; Join and zero axial offset required. Artwork sits 9.25 mm above the gear/base face. Print layout separates the ornaments and retaining screws. Keep the screw accessible when placing large figures.</p></>:null}
   {select('Drive artwork target',a.target,targets,v=>update(a.id,{target:v as SideDriveArtwork['target'],...(v==='backdrop'?{connector:undefined,face:'front' as const,operation:'union' as const,x:0,z:0,offset:30}:{}),...(v==='centerpiece'||v.startsWith('upper-')?{connector:{kind:'hex-screw' as const,clearance:.25},face:'front' as const,operation:'union' as const,x:0,z:0,offset:0}:{})}))}
   {['all-planets','all-outer-planets'].includes(a.target)?<>
    {select('Dance starting directions',formation,[['circle','Around the circle'],['parallel','All the same direction'],['alternating','Alternating directions']],v=>setFormation(v as DanceFormation))}
    <label className="terrain-check"><input type="checkbox" checked={everyOther} disabled={disabled} onChange={e=>setEveryOther(e.target.checked)}/>Use every other planet</label>
    <button type="button" disabled={disabled} onClick={()=>{try{onChange(individualDancers(state,a.id,formation,everyOther));setError('');}catch(e){setError(String(e));}}}>Create individually editable dancers</button>
    <p className="terrain-note">Creates ordinary per-planet attachments. Edit each dancer's rotation, source or scale below. Directions are starting orientations; gear ratios still determine their motion.</p>
   </>:null}
   {a.target!=='centerpiece'&&!a.target.startsWith('upper-')?<>{select('Drive artwork face',a.face,[['front','Front'],['back','Back'],['middle','Middle']],v=>update(a.id,{face:v as SideDriveArtwork['face']}))}
   {select('Drive artwork operation',a.operation,[['union','Join to component'],['subtract','Cut into component']],v=>update(a.id,{operation:v as SideDriveArtwork['operation']}))}</>:null}
   {(['x','z','offset','rotation','scale'] as const).filter(key=>a.target==='centerpiece'||a.target==='upper-slider'||a.target==='upper-second'?key==='rotation'||key==='scale':!a.target.startsWith('upper-')||key!=='offset').map(key=><TerrainNumber key={key} label={key==='x'?'Artwork local X (mm)':key==='z'?'Artwork local Y (mm)':key==='offset'?'Artwork axial offset (mm)':key==='rotation'?'Artwork rotation (°)':'Artwork scale'} value={a[key]} min={key==='scale'?.01:key==='rotation'?-360:-100} max={key==='scale'?10:key==='rotation'?360:100} step={key==='scale'?.01:.1} disabled={disabled} onChange={v=>update(a.id,{[key]:v})}/>)}
   {a.target!=='centerpiece'&&!a.target.startsWith('upper-')?<button type="button" disabled={disabled} onClick={()=>fit(a)}>Fit artwork to target</button>:<p className="terrain-note">{a.target==='centerpiece'?'Fit the sun retaining screw first, then the tree/socket and cross screw. The centerpiece stays fixed.':'Upper sockets follow the rotating deck or guided follower. The orbiting badge is parked for connecting rods, face cams and twin dancers. The second articulated target selects its own source. With the waving hand enabled, guided artwork is a fixed body on the guide instead of a removable moving badge.'} Leave clearance around the full moving figures.</p>}
   {a.sourceId&&onSelectSource?<button type="button" disabled={disabled} onClick={()=>onSelectSource(a.sourceId!)}>Select artwork source</button>:null}
   <button type="button" disabled={disabled||!choices.some(p=>p.id===sourceId)} onClick={()=>{try{const source=choices.find(p=>p.id===sourceId)!;const replacement=makePlanetaryAttachment(source,a.id);update(a.id,{source:replacement.source,sourceId:replacement.sourceId,sourceKey:replacement.sourceKey,name:replacement.name,unresolved:undefined});}catch(e){setError(String(e));}}}>Replace artwork source</button>
   {a.sourceId?<button type="button" disabled={disabled} onClick={()=>update(a.id,{sourceId:undefined,sourceKey:undefined,unresolved:undefined})}>Make artwork independent</button>:null}
   <button type="button" disabled={disabled} onClick={()=>onChange(state.artwork!.filter(p=>p.id!==a.id))}>Remove drive artwork</button>
  </TerrainSection>)}
  {error?<p role="alert">{error}</p>:null}
 </TerrainSection>;
}
