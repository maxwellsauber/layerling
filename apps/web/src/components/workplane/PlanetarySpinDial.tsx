'use client';
import {useRef,type PointerEvent} from 'react';
import {getMotionPreview,setMotionPreview,type MotionPreview} from '@/lib/planetary/motionPreview';
export function PlanetarySpinDial({id,motion}:{id:string;motion:MotionPreview}){
 const drag=useRef<{angle:number;time:number;velocity:number}|undefined>(undefined);
 const pointerAngle=(e:PointerEvent<SVGSVGElement>)=>{const b=e.currentTarget.getBoundingClientRect();return Math.atan2(e.clientY-b.top-b.height/2,e.clientX-b.left-b.width/2);};
 const move=(e:PointerEvent<SVGSVGElement>)=>{
  if(!drag.current)return;const angle=pointerAngle(e),now=performance.now(),delta=Math.atan2(Math.sin(angle-drag.current.angle),Math.cos(angle-drag.current.angle));
  const elapsed=Math.max(.016,(now-drag.current.time)/1000);drag.current={angle,time:now,velocity:delta/elapsed};setMotionPreview(id,{angle:getMotionPreview(id).angle+delta,playing:false});
 };
 return <div><svg aria-label="Spin dial" role="slider" tabIndex={0} aria-valuemin={0} aria-valuemax={360} aria-valuenow={Math.round((motion.angle*180/Math.PI%360+360)%360)} viewBox="0 0 120 120" width="140" height="140" style={{touchAction:'none',cursor:'grab'}}
  onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);drag.current={angle:pointerAngle(e),time:performance.now(),velocity:0};setMotionPreview(id,{playing:false});}}
  onPointerMove={move} onPointerUp={e=>{if(!drag.current)return;const velocity=performance.now()-drag.current.time<120?drag.current.velocity:0;drag.current=undefined;e.currentTarget.releasePointerCapture(e.pointerId);if(Math.abs(velocity)>.3)setMotionPreview(id,{playing:true,rpm:Math.abs(velocity)*60/(2*Math.PI),reverse:velocity<0});}}
  onPointerCancel={()=>{drag.current=undefined;setMotionPreview(id,{playing:false});}}
  onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();setMotionPreview(id,{playing:false,angle:motion.angle+(e.key==='ArrowLeft'?-1:1)*Math.PI/12});}}}>
  <circle cx="60" cy="60" r="49" fill="none" stroke="currentColor" strokeWidth="5"/><circle cx="60" cy="60" r="25" fill="none" stroke="currentColor" strokeWidth="2"/>
  <path d="M60 18 L54 29 L66 29 Z" fill="currentColor" transform={`rotate(${motion.angle*180/Math.PI} 60 60)`}/><text x="60" y="64" textAnchor="middle" fill="currentColor" fontSize="10">FLICK</text>
 </svg><p className="terrain-note">Drag the dial to turn; flick to play. Arrow keys step 15°. Constant-speed illustrative motion, not measured spin-down.</p></div>;
}
