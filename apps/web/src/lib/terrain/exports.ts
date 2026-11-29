import { framePartCatalog, frameAssemblyGuide } from './frameParts';
import { strToU8, zipSync } from 'fflate';
import type { LaserPart, LaserPath, TerrainResult } from './manufacturing';
import type { WorkplaneShape } from '@/types/layerling';
import type { TerrainState, Point } from './model';
const num=(n:number)=>Number(n.toFixed(5)).toString();
const escape=(s:string)=>s.replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]!));
export type LayoutPart={part:LaserPart;x:number;y:number};
function bounds(paths:LaserPath[]) {let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;for(const path of paths)for(const [x,y]of path.points){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}if(!Number.isFinite(x0))throw new Error('Empty laser part.');return {x0,y0,x1,y1,width:x1-x0,height:y1-y0};}
export function arrangeParts(parts:LaserPart[],width:number,depth:number,spacing:number):LayoutPart[][] {
  if(width<=0||depth<=0||spacing<0)throw new Error('Invalid cut-sheet dimensions.');
  const sheets:LayoutPart[][]=[[]];let x=spacing,y=spacing,row=0;
  for(const part of parts){const b=bounds(part.paths);if(b.width+2*spacing>width||b.height+2*spacing>depth)throw new Error(`${part.name} does not fit the cut sheet.`);
    if(x+b.width+spacing>width){x=spacing;y+=row+spacing;row=0;}
    if(y+b.height+spacing>depth){sheets.push([]);x=y=spacing;row=0;}
    sheets[sheets.length-1].push({part,x:x-b.x0,y:y-b.y0});x+=b.width+spacing;row=Math.max(row,b.height);
  }return sheets;
}
export function svg(paths:LaserPath[],width:number,depth:number,offset:Point=[width/2,depth/2],attribution='') {
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="${num(width)}mm" height="${num(depth)}mm" viewBox="0 0 ${num(width)} ${num(depth)}"><metadata>${escape(attribution)}</metadata>${(['cut','engrave','score'] as const).map(operation=>`<g id="${operation}" data-operation="${operation}" fill="none" stroke="${operation==='cut'?'#ff0000':operation==='engrave'?'#0000ff':'#00aa00'}" stroke-width="0.05">${paths.filter(p=>p.operation===operation).map(p=>`<path d="${p.points.map(([x,y],i)=>`${i?'L':'M'}${num(x+offset[0])},${num(offset[1]-y)}`).join(' ')}${p.closed?' Z':''}"/>`).join('')}</g>`).join('')}</svg>`;
}
export function dxf(paths:LaserPath[]) {
  const lines:(string|number)[]=[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,9,'$MEASUREMENT',70,1,0,'ENDSEC',0,'SECTION',2,'ENTITIES'];
  for(const p of paths){if(p.points.length<2)continue;lines.push(0,'LWPOLYLINE',100,'AcDbEntity',8,p.operation.toUpperCase(),62,p.operation==='cut'?1:p.operation==='engrave'?5:3,100,'AcDbPolyline',90,p.points.length,70,p.closed?1:0);for(const [x,y]of p.points)lines.push(10,num(x),20,num(y));}
  lines.push(0,'ENDSEC',0,'EOF');return lines.join('\n')+'\n';
}
function sheetPaths(sheet:LayoutPart[]):LaserPath[]{return sheet.flatMap(({part,x,y})=>part.paths.map(p=>({...p,points:p.points.map(([a,b])=>[a+x,b+y] as Point)})));}
export function terrainArchive(state:TerrainState,result:TerrainResult,additional:Record<string,Uint8Array>={}) {
  const s=state.settings,files:Record<string,Uint8Array>={...additional},attribution=[state.source?.dem.attribution,state.source?.featureAttribution].filter(Boolean).join('\n');
  result.parts.forEach((part,i)=>{
    const name=`${String(i+1).padStart(2,'0')}-${part.name.replace(/[^a-zA-Z0-9_-]+/g,'-')}`;
    // Individual layers all use the same crop frame. Overlays keep that registration too.
    const margin=Math.abs(s.kerf)/2+(s.frame?.enabled?s.frame.rimWidth:0);
    files[`${name}.svg`]=strToU8(svg(part.paths,s.width+2*margin,s.depth+2*margin,[s.width/2+margin,s.depth/2+margin],attribution));
    files[`${name}.dxf`]=strToU8(dxf(part.paths));
  });
  if(result.parts.length)arrangeParts(result.parts,s.sheetWidth,s.sheetDepth,s.spacing).forEach((sheet,i)=>{const paths=sheetPaths(sheet);files[`cut-sheet-${i+1}.svg`]=strToU8(svg(paths,s.sheetWidth,s.sheetDepth,[0,s.sheetDepth],attribution));files[`cut-sheet-${i+1}.dxf`]=strToU8(dxf(paths));});
  files['manifest.json']=strToU8(JSON.stringify({version:1,settings:s,dem:{area:state.source?.dem.area,acquired:state.source?.dem.acquired,attribution:state.source?.dem.attribution},featureAttribution:state.source?.featureAttribution,frames:result.frameKits?.map(k=>({mode:k.mode,dimensions:k.dimensions,railCount:k.rails.filter(p=>!p.name.includes(' corner block (')).length,cornerBlockCount:k.rails.filter(p=>p.name.includes(' corner block (')).length,clipCount:k.clips.length})),parts:result.parts.map(p=>({name:p.name,layer:p.layer+1,featureIds:p.featureIds}))},null,2));
  files['assembly.txt']=strToU8(`Layerling Topographic Terrain\n${s.width} × ${s.depth} mm\n${s.layers} layers × ${s.thickness} mm = ${s.layers*s.thickness} mm assembled\nFor multicolor printing, open terrain-with-features.3mf as one assembly; assign filaments to its named parts. Individual STL files retain assembly coordinates and must be imported together as parts of one object. The combined STL has one material.\nStack numbered terrain layers from bottom to top, maintaining the shared north-up crop registration. Overlay pieces identify their supporting layer. Red/CUT paths cut; blue/ENGRAVE paths engrave; green/SCORE paths score. DXF units are millimeters; SVG dimensions are millimeters. Kerf is applied only to cut paths.\n\n${attribution}\n\n${result.warnings.join('\n')}`);
  return zipSync(files);
}
/** Shelf layout in physical millimeters; every disconnected print stays on the bed. */
export function arrangeFrameParts(parts:WorkplaneShape[],bedSize:number,spacing=4):WorkplaneShape[][] {
  const plates:WorkplaneShape[][]=[[]];let x=spacing,z=spacing,rowDepth=0;
  for(const part of parts){const w=part.width??part.size,d=part.depth??part.size;
    if(w+2*spacing>bedSize||d+2*spacing>bedSize)throw new Error(`${part.name} exceeds the configured frame plate size. Reduce frame height or rail length.`);
    if(x+w+spacing>bedSize){x=spacing;z+=rowDepth+spacing;rowDepth=0;}
    if(z+d+spacing>bedSize){plates.push([]);x=z=spacing;rowDepth=0;}
    plates.at(-1)!.push({...part,x:x+w/2,z:z+d/2,elevation:0});x+=w+spacing;rowDepth=Math.max(rowDepth,d);
  }return plates;
}

/** Reuse the editor's native STL and 3MF exporters for the combined manufacturing download. */
export async function manufacturingArchive(state:TerrainState,result:TerrainResult):Promise<Uint8Array> {
  const files:Record<string,Uint8Array>={},print=result.patch.groupedShapes?.find(g=>g.name==='3D Print');
  if(print){
    const [{meshForShape},{exportMeshesToStl},{exportMeshesTo3mfAsync},{exportBodiesWithLooseHoles,colorSeparatedExportMeshes}]=await Promise.all([import('@/lib/editorMeshCore'),import('@/lib/stlExport'),import('@/lib/threemfExport'),import('@/lib/editorBooleans')]);
    if(result.printable)files['terrain-with-features.stl']=new Uint8Array(exportMeshesToStl([meshForShape(result.printable)]));
    if(result.terrainOnly)files['terrain-only.stl']=new Uint8Array(exportMeshesToStl([meshForShape(result.terrainOnly)]));
    const visible=(print.groupedShapes??[]).filter(c=>!c.hidden);
    // Use the same kernel cleanup and indexed topology as the normal export.
    // Writing the imported triangle soups directly can weld adjacent pocket
    // vertices together and leave nonmanifold terrain edges in the ZIP alone.
    const bodies=await exportBodiesWithLooseHoles(visible),prepared=await colorSeparatedExportMeshes(bodies.solids,bodies.meshes,bodies.cut);
    if(prepared.gescheitert)throw new Error('Terrain export cleanup failed. Reduce mesh detail and regenerate before exporting.');
    const printableParts=prepared.meshes.map((mesh,i)=>{const source=bodies.solids[prepared.quellen[i]];return {...mesh,name:source.name,color:source.color};});
    files['terrain-with-features.3mf']=await exportMeshesTo3mfAsync(printableParts,{title:'Topographic Terrain',assembly:true});
    printableParts.forEach((mesh,i)=>{const child=bodies.solids[prepared.quellen[i]],name=`${child.id}-${child.name}`.replace(/[^a-zA-Z0-9_-]/g,'-');files[`print-parts/${name}.stl`]=new Uint8Array(exportMeshesToStl([mesh]));});
  }
  if(result.frameKits?.length){
    const [{meshForShape},{exportMeshesToStl},{exportMeshesTo3mfAsync}]=await Promise.all([import('@/lib/editorMeshCore'),import('@/lib/stlExport'),import('@/lib/threemfExport')]);
    for(const kit of result.frameKits){
      const dir=`frame-${kit.mode}`,d=kit.dimensions,kerf=state.settings.kerf;
      const cut:LaserPath[]=[{closed:true,operation:'cut',points:[[-d.acrylicWidth/2-kerf/2,-d.acrylicDepth/2-kerf/2],[d.acrylicWidth/2+kerf/2,-d.acrylicDepth/2-kerf/2],[d.acrylicWidth/2+kerf/2,d.acrylicDepth/2+kerf/2],[-d.acrylicWidth/2-kerf/2,d.acrylicDepth/2+kerf/2]]}];
      files[`${dir}/acrylic-cover.svg`]=strToU8(svg(cut,d.acrylicWidth+kerf,d.acrylicDepth+kerf));files[`${dir}/acrylic-cover.dxf`]=strToU8(dxf(cut));
      const catalog=framePartCatalog([...kit.printRails,...kit.printClips]);
      for(const {part,file}of catalog)files[`${dir}/parts/${file}`]=new Uint8Array(exportMeshesToStl([meshForShape(part)]));
      files[`${dir}/parts-list.json`]=strToU8(JSON.stringify(catalog.map(({file,quantity,instances})=>({file:`parts/${file}`,quantity,instances})),null,2));
      const bed=state.settings.frame.maxRailLength+12;
      for(const [label,parts]of [['rails',kit.printRails],['clips',kit.printClips],['corner-fit-test',kit.coupon]] as const){
        const plates=arrangeFrameParts(parts,bed);
        for(const [i,plate]of plates.entries())files[`${dir}/${label}-plate-${i+1}.3mf`]=await exportMeshesTo3mfAsync(plate.map(part=>({...meshForShape(part),name:part.name,color:part.color})),{title:`Terrain frame ${label} plate ${i+1}`});
      }
      files[`${dir}/assembly.txt`]=strToU8(`${frameAssemblyGuide(kit)}\nLayerling display frame\nPrint the CORNER FIT TEST first, in the materials you will use. Nominal fit clearance: ${state.settings.frame.clearance} mm per side; fork spring preload: ${state.settings.frame.clipClearance} mm. Adjust settings and regenerate if necessary.\n\nPrint ${kit.rails.length} frame components as oriented in the supplied STL and plate files: rails on the long outside edge with panel grooves facing up, corner blocks display-face down. The panel grooves and enclosed connector tunnels require bridging. Print ${kit.clips.length} spring clips flat; PETG is recommended for clips. Rail plates and clip plates are separate so the frame can be printed in PLA without filament changes.\n\nInsert the appropriate split-fork clips through the component ends, then slide the adjacent components onto the exposed forks until the retaining cams latch. Straight splices use straight two-ended fork clips. Assemble three sides, slide in the map mounting rim and acrylic cover, then close the remaining side. Alignment diamonds register the faces. The clips are hidden inside enclosed tunnels, not pressed in from the rear. These clips require matching regenerated fork-slot rails and do not fit older post-style rails. Do not force removal or lever against the acrylic. No glue is intended.\n\nWall hanger: ${state.settings.frame.wallHanger?`rear keyholes on ${state.settings.frame.hangerEdges.join(', ')||'no selected'} edges; 7 mm entry, 3.5 mm shaft slot, 4 mm slide toward each selected outer edge. Use a smaller screw head and shaft; test retention before mounting.`:'disabled.'}\n\nMap rim: ${d.rimThickness} mm thick. Acrylic blank: ${d.acrylicWidth.toFixed(3)} x ${d.acrylicDepth.toFixed(3)} x ${state.settings.frame.acrylicThickness} mm. Acrylic cut paths include ${kerf} mm external kerf compensation; the blue workplane object retains nominal dimensions.\nThe cover sits above all generated map features. Outer frame: ${d.outerWidth.toFixed(3)} x ${d.outerDepth.toFixed(3)} x ${d.height.toFixed(3)} mm.\nThe acrylic workplane object is a laser-cut reference, not a part to print. Export the terrain and frame print parts separately. Physical clip retention must be checked with the coupon before mounting the finished display.\n`);
    }
  }
  return terrainArchive(state,result,files);
}
