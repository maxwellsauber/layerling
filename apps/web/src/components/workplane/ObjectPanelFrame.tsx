"use client";
import { useEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type RefObject } from 'react';

/** The Objects window's resizable frame, shared by other object-management panels. */
export function ObjectPanelFrame({panelRef,className='',style,widthKey='layerling.editor.objectListWidth',initialWidthKey,...props}:HTMLAttributes<HTMLElement>&{panelRef:RefObject<HTMLElement|null>;style?:CSSProperties;widthKey?:string;initialWidthKey?:string}) {
  const [width,setWidth]=useState<number|null>(null),widthRef=useRef(width);
  widthRef.current=width;
  useEffect(()=>{
    try{const value=Number(localStorage.getItem(widthKey)??(initialWidthKey?localStorage.getItem(initialWidthKey):null));if(value>=240&&value<=600)setWidth(Math.round(value));}catch{/* Storage may be unavailable. */}
  },[widthKey,initialWidthKey]);
  useEffect(()=>{
    const panel=panelRef.current;if(!panel||typeof ResizeObserver==='undefined')return;
    const observer=new ResizeObserver(()=>{
      const dragged=Number.parseFloat(panel.style.width);if(!Number.isFinite(dragged))return;
      const next=Math.round(Math.min(600,Math.max(240,dragged)));if(next===widthRef.current)return;
      widthRef.current=next;setWidth(next);try{localStorage.setItem(widthKey,String(next));}catch{/* Keep session width. */}
    });observer.observe(panel);return()=>observer.disconnect();
  },[panelRef,widthKey]);
  return <div {...props} ref={panelRef as RefObject<HTMLDivElement|null>} className={`outliner-panel ${className}`} style={width===null?style:{...style,width}}/>;
}
