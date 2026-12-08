'use client';
import {type ReactNode} from 'react';
import {Check,LoaderCircle,RotateCcw} from 'lucide-react';

/** Only the page scrolls; navigation and the commit action stay in the inspector. */
export function MechanismTabs({tabs,value,onChange,label,id}:{tabs:readonly string[];value:string;onChange:(value:string)=>void;label:string;id:string}){
 return <nav className="terrain-tabs shell-opening-options mechanism-tabs" role="tablist" aria-label={label} onKeyDown={event=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  event.preventDefault();const index=tabs.indexOf(value),next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(index+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
  onChange(tabs[next]);event.currentTarget.querySelectorAll<HTMLButtonElement>('[role=tab]')[next]?.focus();
 }}>{tabs.map(name=><button key={name} type="button" role="tab" className={value===name?'active':undefined} id={`${id}-${name}`} aria-controls={`${id}-${name}-panel`} aria-selected={value===name} tabIndex={value===name?0:-1} onClick={()=>onChange(name)}>{name}</button>)}</nav>;
}
export function MechanismPage({name,active,children,id,linked=true}:{name:string;active:string;children:ReactNode;id:string;linked?:boolean}){
 return <div role={linked?"tabpanel":undefined} id={`${id}-${name}-panel`} aria-labelledby={linked?`${id}-${name}`:undefined} aria-label={name} hidden={name!==active} className="mechanism-page">{children}</div>;
}
export function MechanismUpdateFooter({busy,ready,disabled,error,label,onUpdate,onDiscard,dirty=!ready}:{busy:boolean;ready:boolean;disabled:boolean;error:string;label:string;onUpdate:()=>void;onDiscard?:()=>void;dirty?:boolean}){
 return <footer className="mechanism-update-footer terrain-generation-footer edge-modifier-footer">
  {error?<p role="alert">{error} Your last applied model is preserved.</p>:null}
  <div className="mechanism-update-status"><span role="status" aria-live="polite">{busy?'Working…':ready?'Up to date':dirty?'Changes pending':'Update required'}</span>{dirty&&!busy&&onDiscard?<button type="button" className="secondary mechanism-discard" disabled={disabled} onClick={onDiscard}><RotateCcw size={13} aria-hidden="true"/>Discard changes</button>:null}</div>
  <button type="button" className="primary" disabled={disabled||busy} onClick={()=>{if(!ready)onUpdate();}}>{busy?<LoaderCircle size={16} className="edge-modifier-spinner" aria-hidden="true"/>:<Check size={16} aria-hidden="true"/>}{busy?'Working…':label}</button>
 </footer>;
}
