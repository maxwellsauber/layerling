"use client";
import {parseMeasurementInput} from "@/lib/measurementUnits";
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import {createPortal} from 'react-dom';
import { CircleHelp, Upload } from 'lucide-react';

/** Shared compact help, accessible by hover, keyboard focus and tap.
 * Render outside scroll panels so long explanations cannot be clipped. */
export function TerrainHelp({text,label='Help'}:{text:string;label?:string}){
 const id=useId(),anchor=useRef<HTMLSpanElement>(null),[position,setPosition]=useState<{left:number;top:number;above:boolean}|null>(null);
 const show=()=>{const r=anchor.current?.getBoundingClientRect();if(r)setPosition({left:Math.max(8,Math.min(r.left,window.innerWidth-336)),top:r.bottom+8,above:r.bottom>window.innerHeight-200});};
 useEffect(()=>{if(!position)return;const close=()=>setPosition(null);window.addEventListener('resize',close);window.addEventListener('scroll',close,true);return()=>{window.removeEventListener('resize',close);window.removeEventListener('scroll',close,true);};},[position]);
 return <><span ref={anchor} className="terrain-help" role="button" tabIndex={0} aria-label={`Help: ${label}`} aria-describedby={position?id:undefined} data-help={text} onMouseEnter={show} onMouseLeave={()=>setPosition(null)} onFocus={show} onBlur={()=>setPosition(null)} onClick={e=>{e.preventDefault();e.stopPropagation();show();}} onKeyDown={e=>{if(['Escape','Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();if(e.key==='Escape')setPosition(null);else show();}}}><CircleHelp size={14}/></span>{position?createPortal(<div id={id} role="tooltip" className="terrain-help-tooltip" style={{left:position.left,...(position.above?{bottom:Math.max(8,window.innerHeight-(anchor.current?.getBoundingClientRect().top??0)+8)}:{top:position.top})}}>{text}</div>,document.body):null}</>;
}

export function TerrainNumber({label,value,min,max,step=1,disabled=false,onChange,help}:{label:string;value:number;min:number;max:number;step?:number;disabled?:boolean;help?:string;onChange:(n:number)=>void}) {
  const [draft,setDraft]=useState(String(value));
  useEffect(()=>setDraft(String(value)),[value]);
  const commit=()=>{const n=parseMeasurementInput(draft);if(draft.trim()&&Number.isFinite(n)){const v=Math.max(min,Math.min(max,n));onChange(v);setDraft(String(v));}else setDraft(String(value));};
  return <label className="terrain-field edge-modifier-field"><span>{label}{help?<TerrainHelp text={help} label={label}/>:null}</span><input type="text" inputMode="decimal" aria-label={label} min={min} max={max} step={step} value={draft} disabled={disabled} onChange={e=>setDraft(e.target.value)} onBlur={commit} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur();}}}/></label>;
}
export function TerrainSection({title,children,open=false,help,name}:{title:string;children:ReactNode;open?:boolean;help?:string;name?:string}) {
  return <details className="terrain-section" open={open} name={name}><summary>{title}{help?<TerrainHelp text={help} label={title}/>:null}</summary><div className="terrain-fields">{children}</div></details>;
}
/** Native file chooser, with the same compact button treatment as tool panels. */
export function TerrainFileButton({label,inputLabel,accept,disabled,onFile}:{label:string;inputLabel:string;accept:string;disabled:boolean;onFile:(file:File)=>void}) {
  const input=useRef<HTMLInputElement>(null);
  return <><button type="button" disabled={disabled} onClick={()=>input.current?.click()}><Upload size={14}/>{label}</button><input ref={input} hidden type="file" aria-label={inputLabel} accept={accept} disabled={disabled} onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)onFile(file);}}/></>;
}
