"use client";
import { useContext, useRef, useState } from 'react';
import { Link2, Unlink } from 'lucide-react';
import { ProjectVariablesContext } from './ProjectVariablesContext';
import type { WorkplaneShape } from '@/types/layerling';

export function ExtrudeSketchReferenceControls({shape, disabled}: {shape:WorkplaneShape; disabled?:boolean}) {
  const {objects=[],linkExtrudeSketch,editSourceSketch}=useContext(ProjectVariablesContext);
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const running=useRef(false);
  if(!linkExtrudeSketch||!shape.sketchProfile||(shape.sketchOperation&&shape.sketchOperation!=='extrude'))return null;
  const source=objects.find(object=>object.id===shape.sketchSourceId&&object.sketchProfile);
  async function apply(sourceId:string|null,duplicate=false){
    if(running.current||disabled)return;
    running.current=true;setBusy(true);setError('');
    try{await linkExtrudeSketch!(shape.id,sourceId,duplicate);}catch(error){setError(error instanceof Error?error.message:String(error));}
    finally{running.current=false;setBusy(false);}
  }
  return <div className="loft-svg-controls" aria-label="Extrude sketch reference">
    <div className="loft-svg-file">
      <label><Link2 size={15} aria-hidden="true"/> Sketch source
        <select aria-label="Extrude sketch source" value={shape.sketchSourceId??''} disabled={disabled||busy} onChange={event=>void apply(event.currentTarget.value||null)}>
          <option value="">Independent sketch</option>
          {shape.sketchSourceId&&!source&&<option value={shape.sketchSourceId}>Missing source sketch</option>}
          {objects.filter(object=>object.id!==shape.id&&object.sketchProfile).map(object=><option key={object.id} value={object.id}>{object.name}</option>)}
        </select>
      </label>
      {shape.sketchSourceId?<>
        <small>{source?`Linked to ${source.name}. Extrusion settings remain independent.`:'Missing source. Last valid geometry is retained; restore the source or unlink this sketch.'}</small>
        <button className="inspector-action-button" type="button" disabled={disabled||busy||!source} onClick={()=>editSourceSketch?.(shape.sketchSourceId!)}>Edit Source Sketch</button>
        <button className="inspector-action-button" type="button" disabled={disabled||busy} onClick={()=>void apply(null)}><Unlink size={15}/> Unlink Sketch</button>
      </>:null}
      <button className="inspector-action-button" type="button" disabled={disabled||busy} onClick={()=>void apply(shape.sketchSourceId??shape.id,true)}><Link2 size={15}/> Create linked Extrude</button>
      {busy&&<small role="status">Updating linked sketch…</small>}
      {error&&<small className="sketch-constraint-error" role="alert">{error}</small>}
    </div>
  </div>;
}
