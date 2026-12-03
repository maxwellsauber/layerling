export type OutlinePoint=[number,number];
/** Stable start at the uppermost rightmost vertex, travelling with the stored contour. */
export function perimeterSite(input:readonly (readonly number[])[],percent:number){
 if(input.length<3||!Number.isFinite(percent))throw Error('A perimeter position needs a closed outline and finite percentage.');
 let start=0;input.forEach((p,i)=>{if(p[1]>input[start][1]+1e-7||(Math.abs(p[1]-input[start][1])<1e-7&&p[0]>input[start][0]))start=i;});
 const points=[...input.slice(start),...input.slice(0,start)],lengths=points.map((p,i)=>Math.hypot(p[0]-points[(i+1)%points.length][0],p[1]-points[(i+1)%points.length][1]));
 let distance=((percent%100)+100)%100/100*lengths.reduce((a,b)=>a+b,0);
 for(let i=0;i<points.length;i++){const length=lengths[i];if(distance>length&&i<points.length-1){distance-=length;continue;}const a=points[i],b=points[(i+1)%points.length],t=length?distance/length:0;return {point:[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t] as OutlinePoint,outward:[(b[1]-a[1])/(length||1),-(b[0]-a[0])/(length||1)] as OutlinePoint};}
 throw Error('The perimeter has no usable length.');
}
