"use client";
import { useId, useMemo, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import { elevationRange, project, sample, unproject, type GeoArea, type Heightfield, type GeoFeature, type Point } from '@/lib/terrain/model';
/** One DEM-backed map for the compact summary and the native geographic-area tool. */
export function TerrainCropSelector({dem,area,features=[],disabled,onChange,interactive=false,shading=true,showBoundary=true}:{dem:Heightfield;features?:GeoFeature[];area:GeoArea;disabled:boolean;onChange:(area:GeoArea)=>void;interactive?:boolean;shading?:boolean;showBoundary?:boolean}) {
  const clipId=useId(),[view,setView]=useState({x:0,y:0,width:300,height:190});
  const drag=useRef<{point:Point;area:GeoArea;view:typeof view;mode:'pan'|'resize'|'move';moved:boolean}|null>(null);
  const cells=useMemo(()=>{const [low,high]=elevationRange(dem);return Array.from({length:32*32},(_,i)=>{const x=i%32,y=Math.floor(i/32),z=sample(dem,(x+.5)/32,(y+.5)/32),t=high===low?.5:(z-low)/(high-low);return {x,y,color:`hsl(${110-t*75} 28% ${35+t*45}%)`};});},[dem]);
  const scale=Math.min(300/dem.area.width,190/dem.area.depth),w=dem.area.width*scale,h=dem.area.depth*scale,x0=(300-w)/2,y0=(190-h)/2;
  const pixel=(p:Point):Point=>[150+p[0]*scale,95-p[1]*scale];
  const mapFeatures=useMemo(()=>features.map(f=>({id:f.id,category:f.category,name:f.tags.name,point:f.geometry[0]?.[0],polygon:f.polygon,path:f.geometry.map(r=>r.map(([lon,lat],i)=>{const [x,y]=project(lon,lat,dem.area);return `${i?'L':'M'}${150+x*scale},${95-y*scale}`;}).join(' ')+(f.polygon?' Z':'')).join(' ')})),[features,dem.area,scale]);
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>{const [lon,lat]=unproject(x*area.width/2,y*area.depth/2,area);return pixel(project(lon,lat,dem.area));});
  const position=(event:MouseEvent<SVGSVGElement>|PointerEvent<SVGSVGElement>,basis=view):Point=>{const rect=event.currentTarget.getBoundingClientRect(),factor=Math.min(rect.width/basis.width,rect.height/basis.height),left=(rect.width-basis.width*factor)/2,top=(rect.height-basis.height*factor)/2;return [basis.x+(event.clientX-rect.left-left)/factor,basis.y+(event.clientY-rect.top-top)/factor];};
  const move=(x:number,y:number)=>{const [longitude,latitude]=unproject((x-150)/scale,(95-y)/scale,dem.area);onChange({...area,longitude,latitude});};
  const zoom=(factor:number)=>setView(v=>{const width=Math.max(10,Math.min(1200,v.width*factor)),height=width*190/300;return {x:v.x+(v.width-width)/2,y:v.y+(v.height-height)/2,width,height};});
  const click=(event:MouseEvent<SVGSVGElement>)=>{if(disabled||interactive)return;const [x,y]=position(event);if(x>=x0&&x<=x0+w&&y>=y0&&y<=y0+h)move(x,y);};
  const down=(e:PointerEvent<SVGSVGElement>)=>{
    if(!interactive||disabled)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
    const mode=e.shiftKey||e.button===1?'pan':(e.target as Element).hasAttribute('data-crop-resize')?'resize':'move';
    drag.current={point:position(e),area:{...area},view:{...view},mode,moved:false};
  };
  const motion=(e:PointerEvent<SVGSVGElement>)=>{
    const d=drag.current;if(!d)return;const [x,y]=position(e,d.view),dx=x-d.point[0],dy=y-d.point[1];if(Math.hypot(dx,dy)<.5)return;d.moved=true;
    if(d.mode==='pan'){setView({...d.view,x:d.view.x-dx,y:d.view.y-dy});return;}
    const [east,north]=project(d.area.longitude,d.area.latitude,dem.area);
    if(d.mode==='resize'){onChange({...d.area,width:Math.min(50000,Math.max(10,2*Math.abs((x-150)/scale-east))),depth:Math.min(50000,Math.max(10,2*Math.abs((95-y)/scale-north)))});return;}
    const [longitude,latitude]=unproject(east+dx/scale,north-dy/scale,dem.area);onChange({...d.area,longitude,latitude});
  };
  return <div className={interactive?'terrain-crop-workspace':'terrain-crop-thumbnail'}>
    <svg role="img" tabIndex={interactive?0:undefined} aria-label="Downloaded elevation map. Click to center the geographic crop." viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`} onClick={click} onPointerDown={down} onPointerMove={motion} onPointerUp={e=>{const d=drag.current;drag.current=null;if(d&&!d.moved&&d.mode==='move'){const [x,y]=position(e);move(x,y);}}} onPointerCancel={()=>{drag.current=null;}} onWheel={e=>{if(interactive)zoom(e.deltaY>0?1.15:1/1.15);}} onKeyDown={e=>{if(!interactive||disabled)return;const dirs:Record<string,Point>={ArrowLeft:[-.02,0],ArrowRight:[.02,0],ArrowUp:[0,.02],ArrowDown:[0,-.02]};const v=dirs[e.key];if(v){e.preventDefault();const [east,north]=project(area.longitude,area.latitude,dem.area),[longitude,latitude]=unproject(east+v[0]*area.width,north+v[1]*area.depth,dem.area);onChange({...area,longitude,latitude});}if(e.key==='+'||e.key==='=')zoom(.8);if(e.key==='-')zoom(1.25);}} style={{width:'100%',display:'block',touchAction:interactive?'none':undefined,cursor:disabled?'wait':interactive?'grab':'pointer'}}>
      <defs><clipPath id={clipId}><rect x={x0} y={y0} width={w} height={h}/></clipPath></defs>
      <g clipPath={`url(#${clipId})`}>{shading?cells.map(c=><rect key={`${c.x}/${c.y}`} x={x0+c.x*w/32} y={y0+(31-c.y)*h/32} width={w/32+.1} height={h/32+.1} fill={c.color}/>):null}
      {mapFeatures.filter(f=>f.category!=='labels').map(f=><path key={f.id} d={f.path} fill={f.polygon?(f.category==='water'?'#2189c9':'#444'):'none'} fillOpacity={.5} fillRule="evenodd" stroke={f.category==='water'?'#126da3':'#444'} strokeWidth={f.category==='roads'?.7:.4}/>)}
      {interactive?mapFeatures.filter(f=>f.category==='labels'&&f.point&&f.name).slice(0,60).map(f=>{const [x,y]=pixel(project(f.point![0],f.point![1],dem.area));return <text key={f.id} x={x} y={y} fontSize="3" fill="#222" stroke="#fff" strokeWidth=".1">{f.name}</text>;}):null}</g>
      {showBoundary?<rect x={x0} y={y0} width={w} height={h} fill="none" stroke="#444" strokeDasharray="3 2" strokeWidth=".6"/>:null}
      <polygon points={corners.map(p=>p.join(',')).join(' ')} fill="#fff2" stroke="#ff6500" strokeWidth="1.5"/>
      {interactive?corners.map(([x,y],i)=><rect key={i} data-crop-resize="true" x={x-2} y={y-2} width="4" height="4" fill="#ff6500" stroke="#fff" strokeWidth=".5" style={{cursor:'nwse-resize'}}/>):null}
      <text x={view.x+5} y={view.y+14} fill="currentColor" fontSize="11">N ↑</text>
    </svg>
    {interactive?<><div className="terrain-actions edge-modifier-quick-actions"><button type="button" disabled={disabled} onClick={()=>zoom(.8)} aria-label="Zoom map in">+</button><button type="button" disabled={disabled} onClick={()=>zoom(1.25)} aria-label="Zoom map out">−</button><button type="button" onClick={()=>{const xs=corners.map(p=>p[0]),ys=corners.map(p=>p[1]),width=Math.max(Math.max(...xs)-Math.min(...xs),(Math.max(...ys)-Math.min(...ys))*300/190)*1.2;setView({x:(Math.min(...xs)+Math.max(...xs)-width)/2,y:(Math.min(...ys)+Math.max(...ys)-width*190/300)/2,width,height:width*190/300});}}>Fit Selection</button><button type="button" onClick={()=>setView({x:0,y:0,width:300,height:190})}>Fit Downloaded Coverage</button></div><small>Drag to move the crop; use orange corners to resize. Shift-drag to pan; scroll to zoom.</small>
    <div className="terrain-actions edge-modifier-quick-actions"><button type="button" disabled={disabled} onClick={()=>onChange({...area,width:Math.max(10,area.width*.8),depth:Math.max(10,area.depth*.8)})}>Smaller crop</button><button type="button" disabled={disabled} onClick={()=>onChange({...area,width:Math.min(50000,area.width/.8),depth:Math.min(50000,area.depth/.8)})}>Larger crop</button><button type="button" disabled={disabled} onClick={()=>onChange({...dem.area})}>Use full downloaded area</button></div></>:null}
  </div>;
}
