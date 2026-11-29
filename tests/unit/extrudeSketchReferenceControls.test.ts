// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { ExtrudeSketchReferenceControls } from '@/components/workplane/ExtrudeSketchReferenceControls';
import { ProjectVariablesContext } from '@/components/workplane/ProjectVariablesContext';
import type { WorkplaneShape } from '@/types/layerling';
(globalThis as {IS_REACT_ACT_ENVIRONMENT?:boolean}).IS_REACT_ACT_ENVIRONMENT=true;
const source:WorkplaneShape={id:'source',name:'My profile',kind:'mesh',x:0,z:0,size:20,width:20,depth:10,height:2,rotation:0,color:'#f00',sketchProfile:{points:[],segments:[]},sketchOperation:'extrude'};
it('offers creation, source editing, source selection and unlinking through the existing editor context',async()=>{
  const container=document.createElement('div'),root=createRoot(container),link=vi.fn(async()=>{}),edit=vi.fn();
  const shape={...source,id:'body',sketchSourceId:source.id};
  try{
    await act(async()=>root.render(createElement(ProjectVariablesContext.Provider,{value:{variables:[],objects:[source,shape],linkExtrudeSketch:link,editSourceSketch:edit}},createElement(ExtrudeSketchReferenceControls,{shape}))));
    const buttons=()=>[...container.querySelectorAll('button')];
    act(()=>buttons().find(button=>button.textContent==='Edit Source Sketch')!.click());expect(edit).toHaveBeenCalledWith(source.id);
    await act(async()=>buttons().find(button=>button.textContent?.includes('Unlink Sketch'))!.click());expect(link).toHaveBeenLastCalledWith('body',null,false);
    await act(async()=>buttons().find(button=>button.textContent?.includes('Create linked Extrude'))!.click());expect(link).toHaveBeenLastCalledWith('body','source',true);
    await act(async()=>{const select=container.querySelector('select')!;select.value='';select.dispatchEvent(new Event('change',{bubbles:true}));});expect(link).toHaveBeenLastCalledWith('body',null,false);
    await act(async()=>root.render(createElement(ProjectVariablesContext.Provider,{value:{variables:[],objects:[shape],linkExtrudeSketch:link,editSourceSketch:edit}},createElement(ExtrudeSketchReferenceControls,{shape}))));
    expect(container.textContent).toContain('Missing source');expect(buttons().find(button=>button.textContent==='Edit Source Sketch')!.disabled).toBe(true);
    expect(buttons().find(button=>button.textContent?.includes('Unlink Sketch'))!.disabled).toBe(false);
  }finally{act(()=>root.unmount());}
});
