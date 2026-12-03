/** Planar preview constraints; production additionally checks the full socket volume. */
export function mountPointFits(loops:number[][][],x:number,y:number,radius:number){
 let inside=false;
 for(const poly of loops){let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const a=poly[i],b=poly[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit;
  const dx=b[0]-a[0],dy=b[1]-a[1],length=dx*dx+dy*dy,t=length?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/length)):0;
  if(Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)<radius)return false;
 }if(hit)inside=!inside;}return inside;
}
export function constrainMountPoint(loops:number[][][],x:number,y:number,radius:number):[number,number]|null{
 if(mountPointFits(loops,x,y,radius))return [x,y];const points=loops.flat();if(!points.length)return null;
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),minX=Math.min(...xs),minY=Math.min(...ys),w=Math.max(...xs)-minX,h=Math.max(...ys)-minY;
 let best:[number,number]|null=null,distance=Infinity;
 for(let i=0;i<=48;i++)for(let j=0;j<=48;j++){const px=minX+w*i/48,py=minY+h*j/48,d=(px-x)**2+(py-y)**2;if(d<distance&&mountPointFits(loops,px,py,radius)){best=[Math.round(px*100)/100,Math.round(py*100)/100];distance=d;}}
 return best;
}
