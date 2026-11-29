// @vitest-environment jsdom
import { act, createElement, createRef } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { ObjectPanelFrame } from '@/components/workplane/ObjectPanelFrame';
(globalThis as {IS_REACT_ACT_ENVIRONMENT?:boolean}).IS_REACT_ACT_ENVIRONMENT=true;
let root:Root|undefined,container:HTMLDivElement;
afterEach(()=>{act(()=>root?.unmount());container?.remove();localStorage.clear();vi.unstubAllGlobals();});
function render(widthKey?:string,initialWidthKey?:string){
  const panelRef=createRef<HTMLElement>();container=document.createElement('div');document.body.append(container);root=createRoot(container);
  act(()=>root!.render(createElement(ObjectPanelFrame,{panelRef,widthKey,initialWidthKey,'aria-label':'Panel'},'Contents')));
  return panelRef.current!;
}
it('uses the Objects frame and its saved width',()=>{
  localStorage.setItem('layerling.editor.objectListWidth','480');const panel=render();
  expect(panel.classList.contains('outliner-panel')).toBe(true);expect(panel.style.width).toBe('480px');
});
it('starts a terrain frame at the Objects width without modifying it',()=>{
  localStorage.setItem('layerling.editor.objectListWidth','480');
  const panel=render('layerling.editor.terrainPanelWidth','layerling.editor.objectListWidth');
  expect(panel.style.width).toBe('480px');expect(panel.classList.contains('shape-inspector')).toBe(false);
  expect(localStorage.getItem('layerling.editor.objectListWidth')).toBe('480');
});
it('keeps an independently resized terrain width across reopening',()=>{
  localStorage.setItem('layerling.editor.objectListWidth','480');localStorage.setItem('layerling.editor.terrainPanelWidth','540');
  expect(render('layerling.editor.terrainPanelWidth','layerling.editor.objectListWidth').style.width).toBe('540px');
});
it('persists the native resize grip width to the correct panel',()=>{
  let resized=()=>{};vi.stubGlobal('ResizeObserver',class{constructor(callback:()=>void){resized=callback;}observe(){}disconnect(){}});
  localStorage.setItem('layerling.editor.objectListWidth','480');const panel=render('layerling.editor.terrainPanelWidth','layerling.editor.objectListWidth');
  act(()=>{panel.style.width='520px';resized();});
  expect(localStorage.getItem('layerling.editor.terrainPanelWidth')).toBe('520');expect(localStorage.getItem('layerling.editor.objectListWidth')).toBe('480');
});
