import { boundedCache, gridKey } from './cache';
import { elevationRange, preparedGrid, sample, type Heightfield, type TerrainSettings, type Point } from './model';
export type Mesh = { vertices: [number,number,number][]; faces: [number,number,number][] };
/** Local CAD frame: X east, Y up, Z south. This preserves north-up exports and Layerling's display axes. */
export function terrainMesh(d:Heightfield,s:TerrainSettings):Mesh {
  const {columns:w,rows:h}=d,[lo,hi]=elevationRange(d),vertices:Mesh['vertices']=[],faces:Mesh['faces']=[];
  for(let j=0;j<h;j++)for(let i=0;i<w;i++) {
    let t=hi===lo?0:(d.elevations[j*w+i]-lo)/(hi-lo);
    if(s.stepped)t=Math.min(s.layers-1,Math.floor(t*s.layers))/Math.max(1,s.layers-1);
    vertices.push([(i/(w-1)-.5)*s.width,s.base+t*s.relief*s.exaggeration,(.5-j/(h-1))*s.depth]);
  }
  for(let j=0;j<h-1;j++)for(let i=0;i<w-1;i++){const a=j*w+i,b=a+1,c=a+w,e=c+1;faces.push([a,b,e],[a,e,c]);}
  // A counter-clockwise boundary as seen from above, with a matching bottom ring.
  const ring:number[]=[];for(let i=0;i<w;i++)ring.push(i);for(let j=1;j<h;j++)ring.push(j*w+w-1);for(let i=w-2;i>=0;i--)ring.push((h-1)*w+i);for(let j=h-2;j>0;j--)ring.push(j*w);
  const offset=vertices.length;for(const i of ring){const [x,,z]=vertices[i];vertices.push([x,0,z]);}
  const center=vertices.length;vertices.push([0,0,0]);
  for(let i=0;i<ring.length;i++){const k=(i+1)%ring.length,a=ring[i],b=ring[k],c=offset+i,e=offset+k;faces.push([a,c,e],[a,e,b],[center,e,c]);}
  return {vertices,faces};
}
export function meshPositions(mesh:Mesh):number[] {const out:number[]=[];for(const face of mesh.faces)for(const i of face)out.push(...mesh.vertices[i]);return out;}
export function area(r:Point[]) {return r.reduce((sum,p,i)=>{const q=r[(i+1)%r.length];return sum+p[0]*q[1]-q[0]*p[1];},0)/2;}
/** Clip each terrain triangle at an elevation, cancel shared edges, then trace closed material boundaries.
 * Unlike a contour-line-only algorithm, the crop perimeter participates and holes/islands are retained.
 */
const contours=boundedCache<Point[][]>();
export function contourRings(d:Heightfield,s:TerrainSettings,threshold:number):Point[][] {
  return contours(JSON.stringify([gridKey(d),s.width,s.depth,threshold]),()=>contourRingsUncached(d,s,threshold),rings=>rings.reduce((sum,r)=>sum+r.length*16,0));
}
function contourRingsUncached(d:Heightfield,s:TerrainSettings,threshold:number):Point[][] {
  type V={p:Point;z:number};const {columns:w,rows:h}=d;
  const key=(p:Point)=>`${Math.round(p[0]*1e7)},${Math.round(p[1]*1e7)}`;
  const edges=new Map<string,{a:Point;b:Point;ak:string;bk:string}>();
  const vertex=(i:number):V=>({p:[((i%w)/(w-1)-.5)*s.width,(Math.floor(i/w)/(h-1)-.5)*s.depth],z:d.elevations[i]});
  const add=(a:Point,b:Point)=>{const ak=key(a),bk=key(b);if(ak===bk)return;const reverse=`${bk}/${ak}`;if(edges.has(reverse))edges.delete(reverse);else edges.set(`${ak}/${bk}`,{a,b,ak,bk});};
  const triangle=(vs:V[])=>{
    const out:V[]=[];for(let i=0;i<3;i++){const a=vs[i],b=vs[(i+1)%3],ai=a.z>=threshold,bi=b.z>=threshold;if(ai)out.push(a);if(ai!==bi){const t=(threshold-a.z)/(b.z-a.z);out.push({z:threshold,p:[a.p[0]+t*(b.p[0]-a.p[0]),a.p[1]+t*(b.p[1]-a.p[1])]});}}
    for(let i=0;i<out.length;i++)add(out[i].p,out[(i+1)%out.length].p);
  };
  for(let j=0;j<h-1;j++)for(let i=0;i<w-1;i++){const a=j*w+i;triangle([vertex(a),vertex(a+1),vertex(a+w+1)]);triangle([vertex(a),vertex(a+w+1),vertex(a+w)]);}
  const starts=new Map<string,string[]>();for(const [id,e]of edges){const list=starts.get(e.ak)??[];list.push(id);starts.set(e.ak,list);}
  const result:Point[][]=[];
  while(edges.size){const [first,edge]=edges.entries().next().value!;let id=first,current=edge;const ring:Point[]=[];let closed=false;
    for(let count=0;count<=w*h*12;count++){ring.push(current.a);edges.delete(id);if(current.bk===edge.ak){closed=true;break;}const next=starts.get(current.bk)?.find(k=>edges.has(k));if(!next)break;id=next;current=edges.get(id)!;}
    if(!closed)throw new Error('Open contour encountered; change resolution or smoothing.');
    if(ring.length>=3&&Math.abs(area(ring))>1e-8)result.push(ring);
  }return result;
}
export function layerThresholds(d:Heightfield,count:number,interval=0) {
  const [lo,hi]=elevationRange(d);
  if(interval>0&&(hi===lo||lo+(count-1)*interval>=hi))throw new Error('Elevation interval is too large for the requested number of layers. Use automatic distribution or a smaller interval.');
  return Array.from({length:count},(_,i)=>i===0?-Infinity:lo+(interval>0?interval*i:(hi-lo)*i/count));
}
/** Liang–Barsky rectangular clipping, including lines that cross the crop with both endpoints outside. */
export function clipSegment(a:Point,b:Point,width:number,depth:number):[Point,Point]|null {
  const dx=b[0]-a[0],dy=b[1]-a[1];let lo=0,hi=1;
  for(const [p,q]of [[-dx,a[0]+width/2],[dx,width/2-a[0]],[-dy,a[1]+depth/2],[dy,depth/2-a[1]]]){if(p===0){if(q<0)return null;}else{const r=q/p;if(p<0)lo=Math.max(lo,r);else hi=Math.min(hi,r);if(lo>hi)return null;}}
  return [[a[0]+lo*dx,a[1]+lo*dy],[a[0]+hi*dx,a[1]+hi*dy]];
}
export function exposedLayer(d:Heightfield,s:TerrainSettings,p:Point) {const [lo,hi]=elevationRange(d);return hi===lo?s.layers-1:Math.min(s.layers-1,Math.max(0,Math.floor((sample(d,p[0]/s.width+.5,p[1]/s.depth+.5)-lo)/(hi-lo)*s.layers)));}
export { preparedGrid };
/** Even/odd containment for multi-polygons with nested holes. Boundary points count as material. */
export function containsPoint(rings:Point[][],point:Point):boolean {
  let inside=false;
  for(const ring of rings)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[j],b=ring[i],dx=b[0]-a[0],dy=b[1]-a[1],px=point[0]-a[0],py=point[1]-a[1];
    if(dx*dx+dy*dy<1e-20)continue;
    if(Math.abs(dx*py-dy*px)<1e-8&&px*dx+py*dy>=0&&px*dx+py*dy<=dx*dx+dy*dy)return true;
    if((a[1]>point[1])!==(b[1]>point[1])&&point[0]<(b[0]-a[0])*(point[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }return inside;
}
/** Exact line-to-material clipping. Segments stop at contour boundaries, including holes. */
export function clipLineToRings(a:Point,b:Point,rings:Point[][]):Point[][] {
  const dx=b[0]-a[0],dy=b[1]-a[1],parameters=[0,1];
  if(dx*dx+dy*dy<1e-20)return [];
  for(const ring of rings)for(let i=0;i<ring.length;i++){
    const c=ring[i],e=ring[(i+1)%ring.length],sx=e[0]-c[0],sy=e[1]-c[1],det=dx*sy-dy*sx;
    if(Math.abs(det)<1e-12)continue;
    const cx=c[0]-a[0],cy=c[1]-a[1],t=(cx*sy-cy*sx)/det,u=(cx*dy-cy*dx)/det;
    if(t>1e-9&&t<1-1e-9&&u>=-1e-9&&u<=1+1e-9)parameters.push(t);
  }
  const sorted=[...new Set(parameters.map(t=>Math.round(t*1e10)/1e10))].sort((x,y)=>x-y),out:Point[][]=[];
  const at=(t:number):Point=>[a[0]+dx*t,a[1]+dy*t];
  for(let i=1;i<sorted.length;i++)if(containsPoint(rings,at((sorted[i-1]+sorted[i])/2)))out.push([at(sorted[i-1]),at(sorted[i])]);
  return out;
}
/** Rejoin clipped feature segments, preserving closed building/shoreline outlines where they remain complete. */
export function joinedPaths(segments:Point[][]):{points:Point[];closed:boolean}[] {
  const same=(a:Point,b:Point)=>Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6;
  const pending=segments.map(p=>[...p]),out:{points:Point[];closed:boolean}[]=[];
  while(pending.length){const points=pending.shift()!;let changed=true;
    while(changed&&!same(points[0],points[points.length-1])){changed=false;for(let i=0;i<pending.length;i++){
      let line=pending[i];if(same(points[points.length-1],line[line.length-1]))line=[...line].reverse();
      if(same(points[points.length-1],line[0])){points.push(...line.slice(1));pending.splice(i,1);changed=true;break;}
    }}
    const closed=points.length>2&&same(points[0],points[points.length-1]);if(closed)points.pop();out.push({points,closed});
  }return out;
}
/** Douglas–Peucker simplification in model millimeters. Source coordinates remain untouched. */
export function simplifyPolyline(points:Point[],tolerance:number):Point[] {
  if(points.length<3||tolerance<=0)return points;
  const keep=new Set([0,points.length-1]),pending:[[number,number]]|[number,number][]=[[0,points.length-1]],limit=tolerance*tolerance;
  while(pending.length){const [start,end]=pending.pop()!,a=points[start],b=points[end],dx=b[0]-a[0],dy=b[1]-a[1],length=dx*dx+dy*dy;let max=limit,index=-1;
    for(let i=start+1;i<end;i++){const p=points[i],t=length?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/length)):0,distance=(p[0]-a[0]-t*dx)**2+(p[1]-a[1]-t*dy)**2;if(distance>max){max=distance;index=i;}}
    if(index>=0){keep.add(index);pending.push([start,index],[index,end]);}
  }
  return [...keep].sort((a,b)=>a-b).map(i=>points[i]);
}
