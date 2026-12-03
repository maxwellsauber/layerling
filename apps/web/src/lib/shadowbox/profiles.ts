import type {ManifoldToplevel,CrossSection} from 'manifold-3d';
import {meshForShape} from '@/lib/editorMeshCore';
import {Shape} from 'three';
import type {ShadowboxState} from './model';
/** Presets use catalog geometry and native curves; user outlines use the existing SVG importer. */
export function shadowboxOutline(s:ShadowboxState,r:ManifoldToplevel):CrossSection{
 let section:CrossSection;
 if(s.profile)section=new r.CrossSection([s.profile.points.map(p=>[p.x*s.width,p.z*s.height] as [number,number])],'EvenOdd');
 else if(s.preset==='guitar'){
  const a=r.CrossSection.circle(1,64),lower=a.scale([30,26]),low=lower.translate([0,-20]),upper=a.scale([22,20]),top=upper.translate([0,12]),neck=r.CrossSection.square([14,50],true),n=neck.translate([0,35]),head=r.CrossSection.square([20,15],true),h=head.translate([0,61]);
  try{section=r.CrossSection.union([low,top,n,h]);}finally{[a,lower,low,upper,top,neck,n,head,h].forEach(p=>p.delete());}
 }else if(s.preset==='ghost'){
  // Use native curve sampling here: workers have no DOMParser. User SVGs are
  // normalized by the existing importer on the UI thread before dispatch.
  const path=new Shape();path.moveTo(-50,45);path.lineTo(-50,-5);path.bezierCurveTo(-50,-75,50,-75,50,-5);
  for(const [x,y]of [[50,45],[33,30],[16,45],[0,30],[-16,45],[-33,30],[-50,45]])path.lineTo(x,y);
  section=new r.CrossSection([path.getPoints(64).map(p=>[p.x,-p.y] as [number,number])],'EvenOdd');
 }else if(['heart','star','crescent','rounded-rectangle'].includes(s.preset)){
  const kind=s.preset==='rounded-rectangle'?'roundedBox':s.preset as 'heart'|'star'|'crescent';
  const m=meshForShape({id:'outline',name:'Outline',kind,color:'#000000',x:0,z:0,elevation:0,width:s.width,depth:s.height,height:1,size:s.width,rotation:0,cornerFillet:Math.min(s.width,s.height)*.1});
  const mesh=new r.Mesh({numProp:3,vertProperties:new Float32Array(m.vertices.flat()),triVerts:new Uint32Array(m.faces.flat())});mesh.merge();
  const body=new r.Manifold(mesh),up=body.rotate([90,0,0]);try{section=up.project();}finally{up.delete();body.delete();}
 }else{
  const points:[number,number][]=s.preset==='shield'?[[-50,45],[50,45],[48,-4],[35,-28],[0,-55],[-35,-28],[-48,-4]]:Array.from({length:96},(_,i)=>{const a=i*Math.PI/48,radius=50+(s.preset==='flower'?8*Math.cos(6*a):7*Math.cos(3*a)+4*Math.sin(5*a));return [radius*Math.cos(a),radius*Math.sin(a)];});
  section=new r.CrossSection([points],'EvenOdd');
 }
 const bounds=section.bounds(),w=bounds.max[0]-bounds.min[0],h=bounds.max[1]-bounds.min[1];
 const scaled=section.translate([-(bounds.min[0]+bounds.max[0])/2,-(bounds.min[1]+bounds.max[1])/2]);section.delete();
 const size=scaled.scale([s.width/w*(s.mirrorX?-1:1),s.height/h*(s.mirrorY?-1:1)]);scaled.delete();const result=size.rotate(s.rotation);size.delete();return result;
}
