import type {ManifoldToplevel} from 'manifold-3d';
import type {WorkplaneShape} from '@/types/layerling';
import {kitPrimitive as p,kitBody,kitMesh,kitHex,kitBore,kitFastener} from './crankMount';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
export const CAM_PROFILES=[
 {id:'eccentric',name:'Smooth eccentric'}, {id:'rise-dwell-fall',name:'Rise · pause · fall · pause'}, {id:'double-bounce',name:'Double bounce'},
 {id:'quick-return',name:'Slow rise · quick return'}, {id:'triple-bounce',name:'Triple bounce'}, {id:'cycloidal-dwell',name:'Soft rise · pause · soft fall'}, {id:'heartbeat',name:'Heartbeat · strong / soft pulse'}
] as const;
export type CamProfile=typeof CAM_PROFILES[number]['id'];
export type CamSettings={eccentric:number;phase:number;profile?:CamProfile};
export function isFaceCam(c?:CamSettings){return Boolean(c?.profile&&c.profile!=='eccentric');}
export function camMaximumEccentricity(profile?:CamProfile){return profile&&['quick-return','triple-bounce','heartbeat'].includes(profile)?4:8;}
export function camDisplacement(angle:number,c:CamSettings){
 const a=angle+c.phase*Math.PI/180,t=((a/(2*Math.PI))%1+1)%1,e=c.eccentric;
 const cosine=(u:number)=>(1-Math.cos(Math.PI*u))/2,cycloid=(u:number)=>u-Math.sin(2*Math.PI*u)/(2*Math.PI);
 if(c.profile==='double-bounce')return -e*Math.cos(2*a);
 if(c.profile==='triple-bounce')return -e*Math.cos(3*a);
 if(c.profile==='heartbeat'){const first=t<.55,u=first?t/.55:(t-.55)/.45;return -e+(first?2:1.3)*e*(1-Math.cos(2*Math.PI*u))/2;}
 if(c.profile==='quick-return')return e*(2*(t<.7?cosine(t/.7):1-cosine((t-.7)/.3))-1);
 if(c.profile==='rise-dwell-fall'||c.profile==='cycloidal-dwell'){const ramp=c.profile==='cycloidal-dwell'?cycloid:cosine,lift=t<.25?ramp(t*4):t<.5?1:t<.75?1-ramp((t-.5)*4):0;return e*(2*lift-1);}
 return e*Math.cos(a);
}
export const CAM_PRESETS=[{name:'Gentle · 4 mm stroke',eccentric:2},{name:'Easy · 8 mm stroke',eccentric:4},{name:'Classic · 12 mm stroke',eccentric:6},{name:'Lively · 16 mm stroke',eccentric:8}] as const;
export function validateCam(c:CamSettings){if(c.profile!==undefined&&!CAM_PROFILES.some(p=>p.id===c.profile))throw Error('Invalid cam motion profile.');if(!Number.isFinite(c.eccentric)||c.eccentric<2||c.eccentric>camMaximumEccentricity(c.profile)||!Number.isInteger(c.phase)||c.phase<0||c.phase>=360||c.phase%60)throw Error(`Cam: choose 2–${camMaximumEccentricity(c.profile)} mm eccentricity and a 60° indexed phase (0–300°).`);}
/** Shared physical interface: 8 mm key, six receiver positions, two recessed M3 screws. */
export function camCartridge(deck:WorkplaneShape,y:number,c:CamSettings,r:ManifoldToplevel,id:string){
 validateCam(c);const face=isFaceCam(c),phase=c.phase*Math.PI/180,x=c.eccentric*Math.cos(phase),z=c.eccentric*Math.sin(phase),pinTop=y+6.2;
 const feet=Array.from({length:6},(_,i)=>({x:10*Math.cos(i*Math.PI/3),z:10*Math.sin(i*Math.PI/3)}));
 const socket=kitBody(r,[deck,...feet.map(f=>p('cylinder',7,7,7.5,f.x,f.z,y-10))],[mountObjectSolid(p('cylinder',face?84.6:32.6,face?84.6:32.6,3,0,0,y-2.6),r),...feet.map(f=>kitBore(r,3,8.2,y-1.8,f.x,f.z))]);
 let socketMesh:WorkplaneShape;try{socketMesh=kitMesh(socket,deck.id,deck.name,deck.color);}finally{socket.delete();}
 const keyed=kitBody(r,[socketMesh,kitHex(8,3.2,y-2.7)]);let mounted:WorkplaneShape;try{mounted=kitMesh(keyed,deck.id,'Upper deck with indexed interchangeable cam seat',deck.color);}finally{keyed.delete();}
 const used=[2,4].map(i=>feet[(i+c.phase/60)%6]);
 let groove:ReturnType<typeof mountObjectSolid>|undefined;
 if(face){const points=Array.from({length:720},(_,i)=>{const a=i*2*Math.PI/720,R=28+camDisplacement(-a,c);return [R*Math.cos(a),-R*Math.sin(a)] as [number,number];});const outline=new r.CrossSection([points],'NonZero'),outer=outline.offset(3.35,'Round',2,32),inner=outline.offset(-3.35,'Round',2,32),track=outer.subtract(inner),raw=track.extrude(4.5),turn=raw.rotate([-90,0,0]);groove=turn.translate([0,y+2.6,0]);outline.delete();outer.delete();inner.delete();track.delete();raw.delete();turn.delete();}
 const puckBody=kitBody(r,[p('cylinder',32,32,3.3,0,0,y-2.5),...(face?[p('cylinder',84,84,9.1,0,0,y-2.5)]:[p('cylinder',12,12,5.5,x,z,y+.7)])],[mountObjectSolid(kitHex(8.5,3.6,y-2.6),r),...(face?[groove!]:[kitBore(r,3,5.5,pinTop,x,z),mountObjectSolid(p('cylinder',3.5,3.5,.5,x,z,pinTop-.15),r)]),...used.flatMap(f=>[mountObjectSolid(p('cylinder',3.8,3.8,face?10:4,f.x,f.z,y-2.7),r),mountObjectSolid(p('cylinder',9.8,9.8,face?9:3,f.x,f.z,y-1.8),r)])]);
 let puck:WorkplaneShape;try{puck=kitMesh(puckBody,`${id}-cam-cartridge`,`${c.profile??'eccentric'} · ${2*c.eccentric} mm stroke cam · ${c.phase}° index`,'#e8b76c');}finally{puckBody.delete();}
 const bolts=used.map((f,i)=>({...kitFastener(`${id}-cam-bolt-${i}`,3,8,8),x:f.x,z:f.z,elevation:y-9.8,rotationX:180}));
 return {mounted,puck,bolts,pinTop};
}
