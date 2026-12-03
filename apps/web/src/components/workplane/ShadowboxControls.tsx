'use client';
import {copyMountObject,mountObjectSolid} from '@/lib/shadowbox/mountObject';
import {constrainMountPoint,mountPointFits} from '@/lib/shadowbox/mountPlacement';
import {perimeterSite} from '@/lib/outlinePerimeter';
import {shadowboxOutline} from '@/lib/shadowbox/profiles';
import {offsetOutline} from '@/lib/outlineOffset';
import {useEffect,useId,useRef,useState,type ReactNode,type PointerEvent as ReactPointerEvent} from 'react';
import type {WorkplaneShape} from '@/types/layerling';
import {PattiesInsertControls} from './PattiesInsertControls';
import {normalizePatties} from '@/lib/pattiesPattern';
import {SurfacePatternPicker} from './SurfacePatternPicker';
import {defaultShadowboxTexture,SHADOWBOX_TEXTURE_PATTERNS,type ShadowboxTexture} from '@/lib/shadowbox/textureSettings';
import {TerrainNumber,TerrainSection as Section,TerrainFileButton,TerrainHelp} from './TerrainFields';
import {shadowboxLayerThickness,shadowboxMountSettings,defaultShadowboxInsert,SHADOWBOX_PRESETS,BEZEL_STYLES,normalizeShadowbox,shadowboxOutlineAllowance,shadowboxKey,validateShadowbox,type ShadowboxState,type ShadowboxFit} from '@/lib/shadowbox/model';
import {shadowboxOffThread} from '@/lib/geometryWorker';
import {shadowboxPreview,type ShadowboxResult} from '@/lib/shadowbox/geometry';
import {loftProfileFromSvg} from '@/lib/loftSvgImport';
import {shadowboxProfileFromSketch} from '@/lib/shadowbox/sketchOutline';
import {getManifoldRuntime} from '@/lib/editorMeshCore';
import {shadowboxArchive,shadowboxProject} from '@/lib/shadowbox/exports';
import {downloadBackup} from '@/lib/backupDownload';
type Props={shape:WorkplaneShape;onUpdate:(patch:Partial<WorkplaneShape>)=>void;disabled:boolean;children?:ReactNode;sketchSources?:readonly WorkplaneShape[]};
export function ShadowboxInspectorBody(p:Props){return p.shape.shadowbox?<ShadowboxControls {...p}/>:<>{p.children}</>;}
function ShadowboxControls({shape,onUpdate,disabled,sketchSources=[]}:Props){
 const [s,set]=useState(normalizeShadowbox(shape.shadowbox!)),[busy,setBusy]=useState(false),[error,setError]=useState(''),[tab,setTab]=useState('Shape');
 const [activeMount,setActiveMount]=useState<string|undefined>(undefined),[placing,setPlacing]=useState(false),[outlinePreview,setOutlinePreview]=useState<{key:string;outline:number[][];inside:number[][][];windows:number[][][];safe:number[][][]}|null>(null);
 const outlineKey=JSON.stringify([s.preset,s.profile,s.width,s.height,s.rotation,s.mirrorX,s.mirrorY,s.outlineMargin,s.wall,s.rearInsert,s.rear.gap,s.rear.wall,s.doubleSided]);
 useEffect(()=>{
  let active=true;
  void getManifoldRuntime().then(r=>{
   const owned=new Set<ReturnType<typeof shadowboxOutline>>(),keep=(p:ReturnType<typeof shadowboxOutline>)=>{owned.add(p);return p;};
   try{
    const source=keep(shadowboxOutline(s,r)),outline=s.outlineMargin?keep(offsetOutline(source,s.outlineMargin)):source,inner=keep(offsetOutline(outline,-s.wall));
    let inside=inner,safe=keep(offsetOutline(inner,-8));const windows:number[][][]=[];
    if(s.rearInsert&&s.rearInsert.mode!=='solid'&&!s.doubleSided){const window=keep(offsetOutline(inner,-(s.rear.gap+s.rear.wall+s.rearInsert.border)));windows.push(...window.toPolygons());inside=keep(inner.subtract(window));safe=keep(safe.subtract(keep(offsetOutline(window,8))));}
    if(active)setOutlinePreview({key:outlineKey,outline:outline.toPolygons()[0],inside:inside.toPolygons(),windows,safe:safe.toPolygons()});
   }catch{if(active)setOutlinePreview(null);}finally{for(const p of owned)p.delete();}
  }).catch(()=>{if(active)setOutlinePreview(null);});
  return()=>{active=false;};
 },[outlineKey]);
 const [objectOutline,setObjectOutline]=useState<number[][][]|null>(null);
 useEffect(()=>{let active=true;if(!s.mountObject){setObjectOutline(null);return;}void getManifoldRuntime().then(r=>{const body=mountObjectSolid(s.mountObject!.source,r),up=body.rotate([90,0,0]),profile=up.project();try{if(active)setObjectOutline(profile.toPolygons());}finally{profile.delete();up.delete();body.delete();}}).catch(()=>{if(active)setObjectOutline(null);});return()=>{active=false;};},[s.mountObject?.source]);
 const [request,regenerate]=useState(0),handled=useRef(0);
 const tabId=useId(),tabs=['Shape','Assembly','Fit','Extras','Preview'];
 const current=useRef({shape,onUpdate,disabled});current.current={shape,onUpdate,disabled};
 const cache=useRef<ShadowboxResult|undefined>(undefined),revision=useRef(0);
 useEffect(()=>{set(normalizeShadowbox(shape.shadowbox!));setError('');},[shape.id,shape.shadowbox]);
 useEffect(()=>{
  if(disabled||placing)return;
  if(s.autoUpdate===false&&request===handled.current){setBusy(false);if(JSON.stringify(shape.shadowbox)!==JSON.stringify(s))current.current.onUpdate({shadowbox:s});return;}
  handled.current=request;
  // A saved, generated box already owns its preview mesh. Merely selecting it
  // must not rebuild the entire fabrication kit (the export path builds on demand).
  if(shape.groupedShapes?.length&&s.generatedFor===shadowboxKey(s)&&JSON.stringify(current.current.shape.shadowbox)===JSON.stringify(s)){setBusy(false);return;}
  const token=++revision.current,abort=new AbortController();
  const timer=setTimeout(()=>{void(async()=>{
   try{
    validateShadowbox(s);setBusy(true);setError('');
    const result=cache.current?.shape.id===shape.id&&cache.current?.shape.shadowbox?.generatedFor===shadowboxKey(s)?cache.current:await shadowboxOffThread(s,shape.id,abort.signal);
    if(token!==revision.current)return;cache.current=result;
    if(JSON.stringify(current.current.shape.shadowbox)===JSON.stringify(s)&&s.generatedFor===shadowboxKey(s))return;
    const next={...s,generatedFor:shadowboxKey(s)},preview=shadowboxPreview(result,next,shape.id),old=current.current.shape;
    current.current.onUpdate({...preview,x:old.x,z:old.z,elevation:old.elevation??preview.elevation,rotation:old.rotation,name:old.name});
   }catch(e){if(!abort.signal.aborted&&token===revision.current)setError(e instanceof Error?e.message:String(e));}
   finally{if(token===revision.current)setBusy(false);}
  })();},250);
  return()=>{clearTimeout(timer);abort.abort();revision.current++;};
 },[s,shape.id,disabled,request,placing]);
 const update=(p:Partial<ShadowboxState>)=>{set(v=>normalizeShadowbox({...v,...p}));setError('');};
 const num=(label:string,key:keyof ShadowboxState,min:number,max:number,help?:string)=><TerrainNumber label={label} value={(s[key]??0) as number} min={min} max={max} step={.1} help={help} disabled={disabled} onChange={v=>update({[key]:v,...(s.aspectLocked&&key==='width'?{height:Number((s.height*v/s.width).toFixed(3))}:s.aspectLocked&&key==='height'?{width:Number((s.width*v/s.height).toFixed(3))}:{})})}/>;
 const check=(label:string,value:boolean,change:(v:boolean)=>void,help?:string)=><label className="terrain-check"><input type="checkbox" checked={value} disabled={disabled} onChange={e=>change(e.target.checked)}/>{label}{help?<TerrainHelp text={help} label={label}/>:null}</label>;
 const select=(label:string,value:string,values:readonly string[],change:(v:string)=>void)=><label className="terrain-field"><span>{label}</span><select aria-label={label} value={value} disabled={disabled} onChange={e=>change(e.target.value)}>{values.map(v=><option key={v} value={v}>{v.replaceAll('-',' ')}</option>)}</select></label>;
 const placementMap=(positions:number[]=[],extras=false)=>{
  const outline=outlinePreview?.key===outlineKey?outlinePreview.outline:cache.current?.perimeter;if(!outline?.length)return null;
  const xs=outline.map(p=>p[0]),ys=outline.map(p=>p[1]),minX=Math.min(...xs),maxY=Math.max(...ys),width=Math.max(...xs)-minX,height=maxY-Math.min(...ys),radius=Math.max(width,height)*.018;
  const markers=positions.map((p,i)=>({point:perimeterSite(outline,p).point,label:`Position ${i+1}: ${p}%`}));
  if(extras){if(s.hanger&&s.hangerPlacement==='manual')markers.push({point:[s.hangerX??0,s.hangerY??0],label:'Hanger'});for(const [i,m]of(s.mounts??[]).entries())markers.push({point:[m.x,m.y],label:`Mount ${i+1}`});if(s.stand)markers.push({point:[s.standX??0,s.standY??s.height*.28],label:'Easel hinge'});}
  return <svg role="img" aria-label="Placement overview" viewBox={`${minX-radius*2} ${-maxY-radius*2} ${width+radius*4} ${height+radius*4}`} style={{width:'100%',maxHeight:180}}><polygon points={outline.map(([x,y])=>`${x},${-y}`).join(' ')} fill="none" stroke="currentColor" strokeWidth={radius*.4}/>{markers.map((m,i)=><g key={i}><circle cx={m.point[0]} cy={-m.point[1]} r={radius} fill="#cf7300"><title>{m.label}</title></circle><text x={m.point[0]+radius*1.4} y={-m.point[1]} fontSize={radius*2.4} fill="currentColor">{i+1}</text></g>)}</svg>;
 };
 const hangerPlacement=()=>{
  const preview=outlinePreview?.key===outlineKey?outlinePreview:undefined,outline=preview?.outline??cache.current?.perimeter;
  const xs=outline?.map(p=>p[0])??[-s.width/2,s.width/2],ys=outline?.map(p=>p[1])??[-s.height/2,s.height/2],minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),padding=10,width=maxX-minX,height=maxY-minY,x=s.hangerX??0,y=s.hangerY??0;
  const inPolygon=(poly:number[][])=>{let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;};
  const valid=preview?preview.safe.reduce((inside,poly)=>inPolygon(poly)?!inside:inside,false):undefined;
  const move=(e:ReactPointerEvent<SVGSVGElement>)=>{const svg=e.currentTarget,ctm=svg.getScreenCTM();if(!ctm)return;const point=svg.createSVGPoint();point.x=e.clientX;point.y=e.clientY;const p=point.matrixTransform(ctm.inverse());update({hangerX:Math.round(Math.max(minX,Math.min(maxX,p.x))*10)/10,hangerY:Math.round(Math.max(minY,Math.min(maxY,-p.y))*10)/10});};
  const slider=(axis:'X'|'Y',value:number,min:number,max:number,key:'hangerX'|'hangerY')=><label className="terrain-field" key={key}><span>Hanger {axis} (mm) <output>{value.toFixed(1)}</output></span><input aria-label={`Hanger ${axis} (mm)`} type="range" min={min} max={max} step={.1} value={value} disabled={disabled} onPointerDown={e=>{e.currentTarget.setPointerCapture?.(e.pointerId);setPlacing(true);}} onLostPointerCapture={()=>setPlacing(false)} onPointerUp={()=>setPlacing(false)} onPointerCancel={()=>setPlacing(false)} onBlur={()=>setPlacing(false)} onChange={e=>update({[key]:Number(e.target.value)})}/></label>;
  return <>{slider('X',x,minX,maxX,'hangerX')}{slider('Y',y,minY,maxY,'hangerY')}
   {outline?<svg role="img" aria-label="Live hanger placement preview" viewBox={`${minX-padding} ${-maxY-padding} ${width+2*padding} ${height+2*padding}`} style={{width:'100%',maxHeight:280,touchAction:'none',cursor:disabled?'default':'crosshair'}} onPointerDown={e=>{if(disabled)return;e.currentTarget.setPointerCapture(e.pointerId);setPlacing(true);move(e);}} onPointerMove={e=>{if(!disabled&&e.currentTarget.hasPointerCapture(e.pointerId))move(e);}} onPointerUp={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);setPlacing(false);}} onPointerCancel={()=>setPlacing(false)} onLostPointerCapture={()=>setPlacing(false)}>
    <title>Inside view of the backing. Slide X/Y or drag the keyhole. Positive Y is up.</title>
    <polygon points={outline.map(([x,y])=>`${x},${-y}`).join(' ')} fill="#76543a18" stroke="currentColor" strokeWidth={.5}/>
    <path d={`M ${minX} 0 H ${maxX} M 0 ${-maxY} V ${-minY}`} stroke="currentColor" strokeWidth={.2} strokeDasharray="2 2" opacity={.4}/>
    {preview?.safe.map((p,i)=><polygon key={i} points={p.map(([x,y])=>`${x},${-y}`).join(' ')} fill="none" stroke="#48804a" strokeDasharray="2 2" strokeWidth={.4}/>)}
    <g transform={`translate(${x} ${-y})`} data-hanger-x={x} data-hanger-y={y}><circle r={8} fill={valid===false?'#cf333322':'#cf730022'} stroke={valid===false?'#c33':'#cf7300'} strokeWidth={.5}/><g transform={`rotate(${-s.hangerAngle})`}><path d="M 0 0 L 0 4" stroke="currentColor" strokeWidth={3.6}/><circle r={3.5} fill="currentColor"/></g></g>
   </svg>:null}
   <small role="status">{valid===false?'Too close to the edge — move into the dashed area.':'Inside view · +X right · +Y up · drag to position'}</small>
  </>;
 };
 const objectControls=()=>{
  const object=s.mountObject,change=(patch:Partial<NonNullable<ShadowboxState['mountObject']>>)=>{if(object)update({mountObject:{...object,...patch}});};
  return <>
   <label className="terrain-field"><span>Object to mount</span><select aria-label="Object to mount" value="" disabled={disabled} onChange={e=>{const source=sketchSources.find(p=>p.id===e.target.value);if(!source)return;try{update({mountObject:{source:copyMountObject(source),x:0,y:0,rotation:0,mode:'screws',pocketDepth:.6,pocketClearance:.2,engagement:5},mounts:[]});}catch(error){setError(error instanceof Error?error.message:String(error));}}}><option value="">{object?object.source.name:'Choose object…'}</option>{sketchSources.filter(p=>p.id!==shape.id&&!p.shadowbox&&!p.terrain&&!p.displayFrame).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
   {object?<>
    {select('Attachment',object.mode,['screws','recess','both'],v=>{update({mountObject:{...object,mode:v as 'screws'|'recess'|'both'},...(v!=='screws'?{mountSettings:{...shadowboxMountSettings(s),offset:0}}:{})});})}
    {(['x','y'] as const).map(axis=><label className="terrain-field" key={axis}><span>Object {axis.toUpperCase()} (mm) <output>{object[axis].toFixed(1)}</output></span><input aria-label={`Object ${axis.toUpperCase()} (mm)`} type="range" min={-(axis==='x'?s.width:s.height)/2} max={(axis==='x'?s.width:s.height)/2} step={.1} value={object[axis]} disabled={disabled} onPointerDown={()=>setPlacing(true)} onPointerUp={()=>setPlacing(false)} onPointerCancel={()=>setPlacing(false)} onBlur={()=>setPlacing(false)} onChange={e=>change({[axis]:Number(e.target.value)})}/></label>)}
    <TerrainNumber label="Object rotation (°)" value={object.rotation} min={-360} max={360} disabled={disabled} onChange={v=>change({rotation:v})}/>
    {object.mode!=='screws'?<><TerrainNumber label="Locating recess depth (mm)" value={object.pocketDepth} min={.1} max={s.backThickness-1.2} step={.1} disabled={disabled} onChange={v=>change({pocketDepth:v})}/><TerrainNumber label="Recess clearance per side (mm)" value={object.pocketClearance} min={0} max={1} step={.05} disabled={disabled} onChange={v=>change({pocketClearance:v})}/></>:null}
    {object.mode!=='recess'?<TerrainNumber label="Thread engagement (mm)" value={object.engagement} min={3} max={30} step={.1} disabled={disabled} onChange={v=>change({engagement:v})}/>:null}
    {objectOutline?<svg role="img" aria-label="Live object placement preview" viewBox={`${-s.width/2-10} ${-s.height/2-10} ${s.width+20} ${s.height+20}`} style={{width:'100%',maxHeight:240}}><polygon points={(outlinePreview?.outline??[]).map(([x,y])=>`${x},${-y}`).join(' ')} fill="none" stroke="currentColor" strokeWidth={.5}/><g transform={`translate(${object.x} ${-object.y}) rotate(${-object.rotation})`}>{objectOutline.map((poly,i)=><polygon key={i} points={poly.map(([x,y])=>`${x},${-y}`).join(' ')} fill="#cf730022" stroke="#cf7300" strokeWidth={.5}/>)}{object.mode!=='recess'?s.mounts?.map((m,i)=><g key={m.id} transform={`translate(${m.x} ${-m.y})`}><circle r={m.screwDiameter/2} fill="none" stroke="currentColor" strokeWidth={.5}/><text x={m.screwDiameter/2+1} fontSize={3}>{i+1}</text></g>):null}</g></svg>:null}
    <button type="button" disabled={disabled} onClick={()=>update({mountObject:undefined,mounts:[]})}>Remove mounting object</button>
   </>:null}
  </>;
 };
 const mountPlacement=()=>{
  const mounts=s.mounts??[],selected=mounts.find(m=>m.id===activeMount)??mounts[0];if(!selected)return null;
  const preview=outlinePreview?.key===outlineKey?outlinePreview:undefined,outline=preview?.outline??cache.current?.perimeter;
  const mountFrame=s.mountObject&&objectOutline?objectOutline:undefined;
  const bounds=s.mountObject&&objectOutline?objectOutline.flat():outline;
  const xs=bounds?.map(p=>p[0])??[-s.width/2,s.width/2],ys=bounds?.map(p=>p[1])??[-s.height/2,s.height/2],minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),pad=shadowboxMountSettings(s).diameter/2+5;
  const position=(id:string,x:number,y:number)=>{if(s.mountObject){if(!objectOutline)return;const constrained=constrainMountPoint(objectOutline,x,y,shadowboxMountSettings(s).screwDiameter/2+2.15);if(!constrained){setError('This object has no room for that screw size.');return;}[x,y]=constrained;}update({mounts:mounts.map(m=>m.id===id?{...m,x:Math.round(x*100)/100,y:Math.round(y*100)/100}:m)});};
  const invalid=(m:typeof selected)=>{
   const radius=m.diameter/2+.5;
   if(s.mountObject&&objectOutline&&!mountPointFits(objectOutline,m.x,m.y,m.screwDiameter/2+2))return true;
   if(preview&&!s.mountObject){let inside=false;for(const poly of preview.inside){let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>m.y)!==(b[1]>m.y)&&m.x<(b[0]-a[0])*(m.y-a[1])/(b[1]-a[1])+a[0])hit=!hit;const dx=b[0]-a[0],dy=b[1]-a[1],length=dx*dx+dy*dy,t=length?Math.max(0,Math.min(1,((m.x-a[0])*dx+(m.y-a[1])*dy)/length)):0;if(Math.hypot(m.x-a[0]-t*dx,m.y-a[1]-t*dy)<radius)return true;}if(hit)inside=!inside;}if(!inside)return true;}
   return mounts.some(other=>other.id!==m.id&&Math.hypot(m.x-other.x,m.y-other.y)<(m.diameter+other.diameter)/2+1);
  };
  const move=(e:ReactPointerEvent<SVGSVGElement>,start=false)=>{const svg=e.currentTarget,ctm=svg.getScreenCTM();if(!ctm)return;const point=svg.createSVGPoint();point.x=e.clientX;point.y=e.clientY;const p=point.matrixTransform(ctm.inverse()),x=Math.max(minX,Math.min(maxX,p.x)),y=Math.max(minY,Math.min(maxY,-p.y));let target=selected;if(start){const near=mounts.reduce((a,b)=>Math.hypot(b.x-x,b.y-y)<Math.hypot(a.x-x,a.y-y)?b:a);if(Math.hypot(near.x-x,near.y-y)<near.diameter/2+3)target=near;setActiveMount(target.id);}position(target.id,x,y);};
  return <>
   <label className="terrain-field"><span>Selected mount</span><select aria-label="Selected mount" value={selected.id} disabled={disabled} onChange={e=>setActiveMount(e.target.value)}>{mounts.map((m,i)=><option key={m.id} value={m.id}>Mount {i+1}</option>)}</select></label>
   {(['x','y'] as const).map(axis=><label className="terrain-field" key={axis}><span>Mount {axis.toUpperCase()} (mm) <output>{selected[axis].toFixed(1)}</output></span><input aria-label={`Mount ${axis.toUpperCase()} (mm)`} type="range" min={axis==='x'?minX:minY} max={axis==='x'?maxX:maxY} step={.1} value={selected[axis]} disabled={disabled} onPointerDown={e=>{e.currentTarget.setPointerCapture?.(e.pointerId);setPlacing(true);}} onPointerUp={()=>setPlacing(false)} onPointerCancel={()=>setPlacing(false)} onLostPointerCapture={()=>setPlacing(false)} onBlur={()=>setPlacing(false)} onChange={e=>position(selected.id,axis==='x'?Number(e.target.value):selected.x,axis==='y'?Number(e.target.value):selected.y)}/></label>)}
   {outline?<svg role="img" aria-label="Live mounting point placement preview" viewBox={`${minX-pad} ${-maxY-pad} ${maxX-minX+2*pad} ${maxY-minY+2*pad}`} style={{width:'100%',maxHeight:280,touchAction:'none',cursor:disabled?'default':'crosshair'}} onPointerDown={e=>{if(disabled)return;e.currentTarget.setPointerCapture(e.pointerId);setPlacing(true);move(e,true);}} onPointerMove={e=>{if(!disabled&&e.currentTarget.hasPointerCapture(e.pointerId))move(e);}} onPointerUp={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);setPlacing(false);}} onPointerCancel={()=>setPlacing(false)} onLostPointerCapture={()=>setPlacing(false)}>
    <title>Object-local view. Mounts move with the object. Positive Y is up.</title><polygon points={(mountFrame?.[0]??outline).map(([x,y])=>`${x},${-y}`).join(' ')} fill="#76543a18" stroke="currentColor" strokeWidth={.5}/><path d={`M ${minX} 0 H ${maxX} M 0 ${-maxY} V ${-minY}`} stroke="currentColor" strokeWidth={.2} strokeDasharray="2 2"/>
    {(!s.mountObject?preview?.windows:undefined)?.map((p,i)=><polygon key={i} points={p.map(([x,y])=>`${x},${-y}`).join(' ')} fill="#ffffff99" stroke="currentColor" strokeDasharray="2 2" strokeWidth={.4}><title>Rear insert window: no solid mounting support</title></polygon>)}
    {mountFrame?.slice(1).map((poly,i)=><polygon key={i} points={poly.map(([x,y])=>`${x},${-y}`).join(' ')} fill="white" stroke="currentColor" strokeWidth={.4}/>)}
    {mounts.map((m,i)=><g key={m.id} transform={`translate(${m.x} ${-m.y})`} data-mount-id={m.id} data-mount-x={m.x} data-mount-y={m.y}><circle r={m.diameter/2} fill={invalid(m)?'#cf333322':'#cf730022'} stroke={invalid(m)?'#c33':m.id===selected.id?'#cf7300':'currentColor'} strokeWidth={m.id===selected.id?1:.4}/><circle r={m.screwDiameter/2} fill="none" stroke="currentColor" strokeWidth={.3}/><text textAnchor="middle" dominantBaseline="central" fontSize={3} fill="currentColor">{i+1}</text></g>)}
   </svg>:null}
   <small role="status">{mounts.some(invalid)?'Red mounts need solid backing, edge clearance and separation.':'Inside view · +X right · +Y up · select or drag a mount'}</small>
   <button type="button" disabled={disabled} onClick={()=>update({mounts:mounts.filter(m=>m.id!==selected.id)})}>Remove mount {mounts.indexOf(selected)+1}</button>
  </>;
 };
 const fit=(side:'front'|'rear')=>{const f=s[side],change=(p:Partial<ShadowboxFit>)=>{const next={...f,...p};update(s.linkedFits?{front:next,rear:{...next}}:{[side]:next});};return <Section title={`${side==='front'?'Front':'Rear'} lid fit`} open help="Uses the existing Lid tool's click bumps and matching body dimples. Clearance is per side; increasing bump height increases retention.">
 {select('Fit preset',f.gap===.15?'tight':f.gap===.2?'normal':f.gap===.3?'loose':'custom',['tight','normal','loose','custom'],v=>{if(v!=='custom')change({gap:v==='tight'?.15:v==='loose'?.3:.2});})}
 {(['depth','wall','gap','bumpHeight','maxBumps'] as const).map((k,i)=><TerrainNumber key={k} label={['Lip depth (mm)','Lip wall (mm)','Fit gap per side (mm)','Click bump height (mm)','Maximum bumps (0 = auto)'][i]} min={[3,1,.05,.2,0][i]} max={[side==='rear'&&s.rearInsert?.mode&&s.rearInsert.mode!=='solid'?24:12,4,.5,.8,24][i]} step={k==='maxBumps'?1:.05} value={f[k]} disabled={disabled} onChange={v=>change({[k]:k==='maxBumps'?Math.round(v):v})}/>)}
 {check('Click bumps',f.bumps,v=>change({bumps:v}))}
 {f.bumps?<>{check('Custom bump locations',!!f.positions,v=>change({positions:v?[12.5,37.5,62.5,87.5]:undefined}),'Distance around the outline, starting at its highest point. Move catches away from tight crevices. Both bumps and body dimples move together.')}
 {placementMap(f.positions)}
 {f.positions?.map((position,i)=><div key={i}><TerrainNumber key={i} label={`Bump ${i+1} position (%)`} value={position} min={0} max={99.9} step={.5} disabled={disabled} onChange={v=>change({positions:f.positions!.map((p,j)=>i===j?v:p)})}/><button type="button" disabled={disabled||f.positions!.length===1} onClick={()=>change({positions:f.positions!.filter((_,j)=>i!==j)})}>Remove bump {i+1}</button></div>)}
 {f.positions?<button type="button" disabled={disabled||f.positions.length>=24} onClick={()=>{const used=f.positions!,position=Array.from({length:200},(_,i)=>i*.5).find(v=>!used.includes(v));if(position!==undefined)change({positions:[...used,position]});}}>Add bump</button>:null}
 </>:null}</Section>;};
 const texturePanel=(key:'wallTexture'|'rearTexture')=>{
  const value=s[key]??defaultShadowboxTexture(),change=(patch:Partial<ShadowboxTexture>)=>update({[key]:{...value,...patch}});
  const field=(label:string,k:'spacing'|'depth'|'width'|'angle'|'seed',min:number,max:number)=><TerrainNumber label={label} value={value[k]} min={min} max={max} step={k==='seed'?1:.1} disabled={disabled} onChange={n=>change({[k]:k==='seed'?Math.round(n):n})}/>;
  return <Section title={key==='wallTexture'?'Outside wall texture':'Inside backing texture'} help={key==='wallTexture'?'Uses the native surface texture engine on the exterior only. Lid zones, snap dimples, acrylic seat and inside walls remain smooth. Engraving can remove at most 25% of the wall thickness.':'Textures the inside backing face visible through the acrylic. The outside back, insertion lip and snap fit stay smooth. Blind keyholes automatically increase backing thickness to keep the display face intact. Inactive with double-sided acrylic.'}>
   {check(key==='wallTexture'?'Texture outside walls':'Texture facing acrylic',value.enabled,v=>change({enabled:v}))}
   {value.enabled?<><SurfacePatternPicker value={value.pattern} patterns={SHADOWBOX_TEXTURE_PATTERNS} disabled={disabled} onChange={pattern=>change({pattern})}/>
   {select('Relief direction',value.direction,['inward','outward'],v=>change({direction:v as 'inward'|'outward'}))}
   {field('Texture spacing (mm)','spacing',1,30)}{field('Texture depth (mm)','depth',.05,.8)}{field('Pattern width ratio','width',.1,1)}{field('Texture angle (°)','angle',-90,90)}{field('Pattern seed','seed',1,9999)}
   </>:null}
  </Section>;
 };
 const run=async(project:boolean)=>{setBusy(true);setError('');try{const result=cache.current?.shape.shadowbox?.generatedFor===shadowboxKey(s)?cache.current:await shadowboxOffThread(s,shape.id);cache.current=result;const bytes=await(project?shadowboxProject(result):shadowboxArchive(s,result));downloadBackup(new Blob([new Uint8Array(bytes)],{type:project?'model/3mf':'application/zip'}),project?'Shadowbox-H2D.3mf':'SVG-Shadowbox-Kit.zip');}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 return <section className="terrain-controls" aria-label="SVG Shadowbox">
 <div className="terrain-tabs shell-opening-options" role="tablist" aria-label="Shadowbox settings" onKeyDown={e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const i=tabs.indexOf(tab),next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;setTab(tabs[next]);e.currentTarget.querySelectorAll<HTMLButtonElement>('[role=tab]')[next]?.focus();}}>{tabs.map(t=><button type="button" role="tab" id={`${tabId}-${t}`} aria-controls={`${tabId}-content`} aria-selected={tab===t} tabIndex={tab===t?0:-1} key={t} className={tab===t?'active':''} onClick={()=>setTab(t)}>{t}</button>)}</div>
 <div className="terrain-tab-content" role="tabpanel" id={`${tabId}-content`} aria-labelledby={`${tabId}-${tab}`}>
 {tab==='Shape'?<><Section title="Master outline" open help="One closed SVG outline without holes, or the finished silhouette of a sketch/layer, including its growth. Internal holes are filled for the enclosure. The same outline drives all assembly parts. Narrow regions that cannot contain the wall and lid are rejected.">
 {select('Preset',s.profile?'imported':s.preset,[...SHADOWBOX_PRESETS,...(s.profile?['imported']:[])],v=>{if(v!=='imported')update({preset:v as ShadowboxState['preset'],profile:undefined});})}
 <TerrainFileButton label="Import SVG outline" inputLabel="Shadowbox SVG" accept=".svg,image/svg+xml" disabled={disabled} onFile={file=>{void(async()=>{try{if(file.size>2_000_000)throw Error('SVG must be smaller than 2 MB.');update({profile:loftProfileFromSvg(await file.text(),file.name),outlineMargin:Math.max(s.outlineMargin??0,shadowboxOutlineAllowance(s))});}catch(e){setError(String(e));}})();}}/>
 {sketchSources.length?<label className="terrain-field"><span>Copy sketch outline</span><select aria-label="Copy sketch outline" value="" disabled={disabled} onChange={e=>{const source=sketchSources.find(p=>p.id===e.target.value);if(!source)return;const token=++revision.current;setBusy(true);setError('');void getManifoldRuntime().then(runtime=>{if(token!==revision.current||current.current.disabled)return;update({profile:shadowboxProfileFromSketch(source,runtime),outlineMargin:Math.max(s.outlineMargin??0,shadowboxOutlineAllowance(s))});}).catch(error=>{if(token===revision.current)setError(error instanceof Error?error.message:String(error));}).finally(()=>{if(token===revision.current)setBusy(false);});}}><option value="">Choose sketch…</option>{sketchSources.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>:null}
 {s.profile?<span>{s.profile.name}</span>:null}
 {num('Width (mm)','width',35,1000)}{num('Height (mm)','height',35,1000)}{check('Lock aspect ratio',s.aspectLocked,v=>update({aspectLocked:v}))}
 {num('Outline margin (mm)','outlineMargin',0,100,'Adds material outside the source silhouette before calculating the wall, window and acrylic seat. Imported silhouettes start with enough allowance to surround fine details. Zero keeps the original outer-size layout. Overall size grows by twice this margin.')}
 {num('Outline rotation (°)','rotation',-360,360)}{check('Mirror horizontally',s.mirrorX,v=>update({mirrorX:v}))}{check('Mirror vertically',s.mirrorY,v=>update({mirrorY:v}))}
 </Section><Section title="Body" open>{num('Body depth (mm)','depth',16,300)}{num('Wall thickness (mm)','wall',1.6,12)}{num('Acrylic seat width (mm)','seatWidth',1,8)}</Section></>:null}
 {tab==='Assembly'?<><Section title="Front bezel" open help="Prints with its insertion lip down and visible face up. The plate has sloping transitions to support that orientation; its thickness must accommodate the selected wall and face width.">
 {select('Front seating',s.frontSeating??'raised',['flush','on-top','raised'],v=>update({frontSeating:v as 'flush'|'on-top'|'raised'}))}<TerrainHelp label="Front seating" text="Flush recesses the face within the body rim. On top places the rim above the container with its supporting slope seated inside the body; it still prints face up. Raised keeps the original slope above the body."/>{s.frontSeating==='flush'?num('Top seating lip width (mm)','topLip',.8,s.wall-.4,'The body keeps this narrow rim. The bezel seats inside it and its top face finishes flush with the body.'):null}
 {num('Bezel face width (mm)','bezelWidth',1,15)}{num('Bezel thickness (mm)','bezelThickness',1,15)}{select('Bezel style',s.style,BEZEL_STYLES,v=>update({style:v as ShadowboxState['style']}))}{s.style!=='flat'?num('Edge treatment size (mm)','edgeSize',0,4):null}</Section>
 <Section title="Acrylic" open>{num('Acrylic thickness (mm)','acrylicThickness',.5,10)}{num('Cut clearance per side (mm)','cutClearance',0,1,'0.2 mm removes 0.2 mm from each edge: overall width and height are each 0.4 mm smaller than the body opening. This does not change lid fit.')}{num('Axial clearance (mm)','axialClearance',0,.5,'Space between the acrylic face and insertion lip, along the body depth.')}{num('Laser kerf compensation (mm)','kerf',-.5,.5,'Positive values enlarge the cut outline by half this value on each edge. Do not compensate again in the laser software.')}{check('Double-sided acrylic',s.doubleSided,v=>update({doubleSided:v,layers:[],layerOptions:[],hanger:false}))}</Section>
 {!s.doubleSided?<Section title="Rear lid" open>{num('Rear thickness (mm)','backThickness',1.2,12)}{select('Rear lid type',s.backType,['plug','cap'],v=>update({backType:v as 'plug'|'cap'}))}{select('Removal handle',s.handle,['none','tab','notch'],v=>update({handle:v as ShadowboxState['handle']}))}{s.handle==='notch'?<>{num('Removal notch position (%)','notchPosition',0,99.9,'Position around the outline, starting at the highest point.')}{placementMap([s.notchPosition??0])}</>:null}
 {select('Rear panel',s.rearInsert?.mode??'solid',['solid','acrylic','pattern'],v=>update({rearInsert:{...(s.rearInsert??defaultShadowboxInsert()),mode:v as 'solid'|'acrylic'|'pattern'},linkedFits:v==='solid'?s.linkedFits:false}))}
 {s.rearInsert&&s.rearInsert.mode!=='solid'?<>{check('Acrylic behind patterned insert',s.rearInsert.acrylicBehind,v=>update({rearInsert:{...s.rearInsert!,acrylicBehind:v}}))}
 {(['border','thickness','spacing','web'] as const).map((key,i)=><TerrainNumber key={key} label={['Insert border (mm)','Pattern thickness (mm)','Pattern spacing (mm)','Pattern web (mm)'][i]} value={s.rearInsert![key]} min={[2,1.2,4,1][i]} max={[20,5,25,s.rearInsert!.spacing/2][i]} step={.1} disabled={disabled} onChange={v=>update({rearInsert:{...s.rearInsert!,[key]:v}})}/>)}
 {s.rearInsert.mode==='pattern'?select('Insert pattern',s.rearInsert.pattern,['honeycomb','circles','diamonds','triangles'],v=>update({rearInsert:{...s.rearInsert!,pattern:v as 'honeycomb'|'circles'|'diamonds'|'triangles'}})):null}
 </>:null}</Section>:null}</>:null}
 {tab==='Fit'?<>{(!s.rearInsert||s.rearInsert.mode==='solid')?check('Link front and rear fit',s.linkedFits,v=>update({linkedFits:v,...(v?{rear:{...s.front}}:{})})):null}{fit('front')}{!s.linkedFits&&!s.doubleSided?fit('rear'):null}</>:null}
 {tab==='Extras'?<>{placementMap([],true)}{texturePanel('wallTexture')}{!s.doubleSided?texturePanel('rearTexture'):null}<Section title="Lighting" open>{check('LED recess channel',s.ledChannel,v=>update({ledChannel:v}),'A 6 mm wide, 0.8 mm deep interior channel at mid-depth. Requires at least 2.4 mm walls.')}{num('Cable hole diameter (mm)','cableDiameter',0,10,'Zero disables the cable exit at the bottom of the outline.')}</Section>
 {!s.doubleSided?<><Section title="Internal layers" help="Mix plain acrylic and Patties stencil inserts. Both use the same panel outline and removable spacer rings. Patties inserts are printed, with optional laser drawings for flat holes. Positions are distances from the rear opening to the back of each panel.">
 {s.layers.map((v,i)=>{const layer=s.layerOptions?.[i]??{mode:'acrylic' as const,thickness:2},options=s.layers.map((_,j)=>s.layerOptions?.[j]??null),setLayer=(patch:Partial<typeof layer>)=>update({layerOptions:options.map((value,j)=>i===j?{...layer,...patch}:value)});return <Section key={i} title={`Layer ${i+1}`} open>
 <TerrainNumber label={`Layer ${i+1} depth (mm)`} value={v} min={s.rear.depth+1} max={s.depth} disabled={disabled} onChange={n=>update({layers:s.layers.map((x,j)=>i===j?n:x)})}/>
 {select(`Layer ${i+1} material`,layer.mode,['acrylic','patties'],mode=>setLayer({mode:mode as 'acrylic'|'patties',...(mode==='patties'&&!layer.patties?{patties:normalizePatties({mode:'stencil',outline:'rectangle'})}:{})}))}
 {layer.mode==='patties'?<><TerrainNumber label={`Layer ${i+1} insert thickness (mm)`} value={layer.thickness} min={.8} max={10} step={.1} disabled={disabled} onChange={thickness=>setLayer({thickness})}/><PattiesInsertControls value={layer.patties} disabled={disabled} sources={sketchSources} onChange={patties=>setLayer({patties})}/></>:null}
 <button type="button" disabled={disabled} onClick={()=>update({layers:s.layers.filter((_,j)=>i!==j),layerOptions:options.filter((_,j)=>i!==j)})}>Remove layer {i+1}</button></Section>;})}
 <button type="button" disabled={disabled||s.layers.length>=6} onClick={()=>update({layers:[...s.layers,s.layers.length?s.layers.at(-1)!+shadowboxLayerThickness(s,s.layers.length-1)+2:s.rear.depth+s.acrylicThickness+2],layerOptions:[...s.layers.map((_,i)=>s.layerOptions?.[i]??null),null]})}>Add internal layer</button></Section>
 <Section title="Wall hanging">{check('Rear keyhole',s.hanger,v=>update({hanger:v,backThickness:v?Math.max(3,s.backThickness):s.backThickness}))}{s.hanger?<>{num('Hanger direction (°)','hangerAngle',-180,180)}{select('Hanger placement',s.hangerPlacement??'auto',['auto','manual'],v=>update({hangerPlacement:v as 'auto'|'manual'}))}{s.hangerPlacement==='manual'?<>{hangerPlacement()}</>:null}</>:null}</Section>
 <Section title="Folding stand" help="Removable brackets slide into dovetail channels from opposite sides. Fit both brackets, add the flap, then insert the retained pins to lock their spacing. The backing stays flat for printing. Move the hinge onto a wide solid area; backing thickness increases to protect the display face.">{check('Folding easel',s.stand??false,v=>update({stand:v}))}{s.stand?<>{num('Stand X (mm)','standX',-s.width/2,s.width/2)}<TerrainNumber label="Stand hinge Y (mm)" value={s.standY??s.height*.28} min={-s.height/2} max={s.height/2} step={.1} disabled={disabled} onChange={v=>update({standY:v})}/><TerrainNumber label="Stand angle (°)" value={s.standAngle??30} min={25} max={40} step={1} disabled={disabled} onChange={v=>update({standAngle:v})}/>{check('Show stand open',s.standOpen??false,v=>update({standOpen:v}))}</>:null}</Section>
 <Section title="Object mounting points" help="Screws enter through the outside back and thread into the selected object. Choose screws, a locating recess, or both. Mount positions are relative to the object and require solid material around each threaded socket. The selected object is copied; the original remains unchanged.">{objectControls()}
 {s.mountObject?.mode!=='recess'?<>{(['offset','diameter','screwDiameter','pitch'] as const).map((key,j)=><TerrainNumber key={key} label={['Object offset (mm)','Boss diameter (mm)','Screw diameter (mm)','Thread pitch (mm)'][j]} value={shadowboxMountSettings(s)[key]} min={[0,7,3,1][j]} max={[30,30,10,2.5][j]} step={.1} disabled={disabled||key==='offset'&&!!s.mountObject&&s.mountObject.mode!=='screws'} help={j===0?'Shared by every mounting point. Zero places the object directly on the backing.':undefined} onChange={v=>update({mountSettings:{...shadowboxMountSettings(s),[key]:v}})}/>)}
 {mountPlacement()}
 <button type="button" disabled={disabled||(s.mounts?.length??0)>=12} onClick={()=>{const id=`mount-${Date.now()}`,settings=shadowboxMountSettings(s),point=s.mountObject&&objectOutline?constrainMountPoint(objectOutline,0,0,settings.screwDiameter/2+2.15):[0,0];if(!point){setError('This object has no room for that screw size.');return;}setActiveMount(id);update({mounts:[...(s.mounts??[]),{id,x:point[0],y:point[1],...settings}]});}}>Add mounting point</button></>:null}</Section></>:null}
 </>:null}
 {tab==='Preview'?<><Section title="Assembly view" open>{select('View',s.view,['assembly','exploded','print'],v=>update({view:v as ShadowboxState['view']}))}{s.view==='exploded'?num('Explode distance (mm)','explode',0,150):null}{(['showBody','showFront','showRear','showAcrylic'] as const).map((k,i)=><div key={k}>{check(['Body','Front bezel','Rear lid','Panels / inserts'][i],s[k],v=>update({[k]:v}))}</div>)}</Section><Section title="Component colours">{(['bodyColor','bezelColor','backColor','acrylicColor'] as const).map((k,i)=><label key={k} className="terrain-field"><span>{['Body colour','Bezel colour','Rear colour','Acrylic tint'][i]}</span><input type="color" value={s[k]} disabled={disabled} onChange={e=>update({[k]:e.target.value})}/></label>)}</Section><Section title="Editable objects" help="Keeps all current parts and colours, and removes parametric regeneration. Ungroup the result to edit individual components."><button type="button" disabled={disabled||busy} onClick={()=>onUpdate({shadowbox:undefined})}>Convert to editable objects</button></Section></>:null}
 </div><footer className="terrain-generation-footer edge-modifier-footer" aria-label="Shadowbox generation actions">{check('Update on change',s.autoUpdate!==false,v=>update({autoUpdate:v}))}<button type="button" disabled={disabled||busy} onClick={()=>regenerate(v=>v+1)}>Regenerate</button><span role="status">{busy?'Updating shadowbox…':error?'Needs attention':s.generatedFor!==shadowboxKey(s)?'Changes pending':'Up to date'}</span>{error?<p role="alert">{error}</p>:null}{cache.current?.warnings.map(w=><p key={w}>{w}</p>)}<div className="terrain-actions edge-modifier-quick-actions"><button type="button" className="primary" disabled={disabled||busy||!!error} onClick={()=>void run(true)}>Export Bambu project</button><button type="button" disabled={disabled||busy||!!error} onClick={()=>void run(false)}>Export manufacturing ZIP</button></div></footer>
 </section>;
}
