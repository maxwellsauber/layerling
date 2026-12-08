import type {PlanetaryState} from './model';
/** Outside-only radial relief; preserve 1.6 mm wall including both edge-relief faces. */
export function planetaryGripInset(s:PlanetaryState,radius:number,angle:number,y:number){
 const style=s.grip??'smooth',count=s.gripCount??24,capacity=Math.max(0,s.rim-1.6-2*Math.max(s.firstLayerRelief,s.edgeRelief));
 if(style==='smooth')return 0;
 if(style==='faceted'){
  const half=Math.PI/count,depth=radius*(1-Math.cos(half));
  if(depth>capacity+1e-6)throw Error('Polygon grip needs more facets or a thicker rim to preserve a 1.6 mm wall.');
  const span=2*half,local=((angle+half)%span+span)%span-half;
  return radius-radius*Math.cos(half)/Math.cos(local);
 }
 const phase=angle*count+(style==='spiral'?2*Math.PI*y/s.height:0),wave=.5*(1+Math.cos(phase));
 return Math.min(s.gripDepth??.6,capacity)*(style==='scalloped'?wave*wave:wave);
}
