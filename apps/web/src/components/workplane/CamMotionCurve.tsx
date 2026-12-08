'use client';
import {camDisplacement,type CamSettings} from '@/lib/planetary/camCartridge';
/** Same law drives the cut groove and preview; this is displacement, not measured force. */
export function CamMotionCurve({cam}:{cam:CamSettings}){
 const path=Array.from({length:241},(_,i)=>`${i?'L':'M'}${20+i} ${55-35*camDisplacement(i/240*2*Math.PI,cam)/cam.eccentric}`).join(' ');
 return <figure style={{margin:'12px 0'}}><svg viewBox="0 0 280 100" role="img" aria-label={`Follower displacement through one stage turn, ${2*cam.eccentric} mm stroke`} style={{width:'100%',display:'block',color:'inherit'}}><path d="M20 12V90H260 M20 55H260" fill="none" stroke="currentColor" opacity=".3"/><path d={path} fill="none" stroke="currentColor" strokeWidth="2.5"/><text x="20" y="99" fill="currentColor" fontSize="9">0°</text><text x="237" y="99" fill="currentColor" fontSize="9">360°</text></svg><figcaption className="terrain-note">One stage turn · {2*cam.eccentric} mm peak-to-peak. This curve cuts the physical groove; preview uses the same motion.</figcaption></figure>;
}
