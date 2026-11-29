import type {ManifoldToplevel,Manifold,CrossSection} from 'manifold-3d';
import type {Point,TerrainFrameSettings} from './model';
import type {FrameDimensions} from './frame';
import {validateCube,cubeJointInset} from './frameCube';
type Keep=<T extends {delete():void}>(value:T)=>T;
/** Exterior solid and panel recesses only. Connection mouths, catches and
 * alignment keys are installed by the shared corner interface code. */
export function cubeCornerBody(f:TerrainFrameSettings,d:FrameDimensions,runtime:ManifoldToplevel,origin:Point,angle:number,acrylic:boolean,tools:{keep:Keep;rect:(w:number,h:number,x?:number,y?:number)=>CrossSection;extrude:(r:CrossSection,h:number,base?:number)=>Manifold;placed:(r:CrossSection,a:number,p:Point)=>CrossSection}){
 const {keep,rect,extrude,placed}=tools,c=validateCube(f,d.height),g=(f.cornerBlock?.seamGap??.3)/2,end=f.profileWidth-g+(c.insideOverlap>0?c.insideOverlap+g:0);
 const radius=c.edge==='sharp'?0:c.edgeSize;
 let body=keep(runtime.Manifold.cube([c.width-2*radius,c.height-2*radius,c.depth-2*radius],true));
 if(radius)body=keep(body.minkowskiSum(keep(runtime.Manifold.sphere(radius,c.edge==='rounded'?32:4))));
 body=keep(keep(keep(body.translate([end-c.width/2,c.top-c.height/2,-end+c.depth/2])).rotate([0,angle,0])).translate([origin[0],0,-origin[1]]));
 // Rail ends slide into square, clearanced sockets. The original cube
 // dimensions stay fixed; overlap moves the whole body toward the opening.
 if(c.recessDepth>0||c.insideOverlap>0){
  const floor=f.profileWidth-cubeJointInset(f)-g;
  const span=Math.max(f.profileWidth,end)+.2-floor;
  for(const horizontal of [true,false]){
   const mouth=horizontal?rect(span,f.profileWidth+2*f.clearance,floor+span/2,f.profileWidth/2):rect(f.profileWidth+2*f.clearance,span,f.profileWidth/2,floor+span/2);
   body=keep(body.subtract(extrude(placed(mouth,angle,origin),d.height-3+2*f.clearance,3-f.clearance)));
  }
 }
 // Clear the opening-side interior below the front roof. Without this
 // continuous recess, the panel grooves would slice the inward corner
 // into isolated little posts between the grooves.
 if(c.insideOverlap>0){
  const start=f.profileWidth-f.clearance,span=end+.2-start;
  const opening=placed(rect(span,span,start+span/2,start+span/2),angle,origin);
  body=keep(body.subtract(extrude(opening,d.height+f.clearance-c.bottom+.1,c.bottom-.1)));
 }
 // A panel overlaps this solid only at its inner corner. These blind
 // square recesses are the same lower/upper groove elevations and depth.
 const start=f.profileWidth-d.grooveDepth,span=Math.max(f.profileWidth,end)+.2-start;
 const recess=placed(rect(span,span,start+span/2,start+span/2),angle,origin);
 for(const [bottom,top]of [[d.lowerGrooveBottom,d.lowerGrooveTop],...(acrylic?[[d.coverGrooveBottom,d.coverGrooveTop]]:[])])body=keep(body.subtract(extrude(recess,top-bottom+.02,bottom-.01)));
 return body;
}
