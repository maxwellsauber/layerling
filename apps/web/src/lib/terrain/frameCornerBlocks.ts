import { cubeCornerBody } from './frameCubeGeometry';
import { cubeDimensions, cubeStaggered, cubePocketStagger, cubeJointInset } from './frameCube';
import { STRAIGHT_FRAME_INTERFACE } from './frameInterfaces';
import type { CrossSection, Manifold, ManifoldToplevel } from 'manifold-3d';
import type { Point, TerrainFrameSettings } from './model';
import type { FrameDimensions } from './frame';
import { frameAssembly } from './frameAssembly';
export type FrameRail={solid:Manifold;side:number;name:string};
export type FrameCorner=[number,number,Point,number,string];
type Tools={
 keep:<T extends {delete():void}>(value:T)=>T;
 cs:(points:Point[])=>CrossSection;
 rect:(w:number,h:number,x?:number,y?:number)=>CrossSection;
 extrude:(r:CrossSection,h:number,base?:number)=>Manifold;
 placed:(section:CrossSection,angle:number,center:Point)=>CrossSection;
};
/** Dedicated corners own only their footprint, decoration and interface
 * placement. Swept profiles, actual straight pockets, keys and clips come
 * from the shared rail generator, exactly as for intermediate splices. */
export function buildCornerBlocks({f,d,runtime,rails,fulls,footprints,corners,straight,straightPocket,install,tools,acrylic=true}: {
 f:TerrainFrameSettings;d:FrameDimensions;runtime:ManifoldToplevel;
 rails:FrameRail[];fulls:Manifold[];footprints:Point[][];corners:FrameCorner[];
 straight:CrossSection;straightPocket:CrossSection;
 install:(a:number,b:number,clip:CrossSection,pocket:CrossSection,center:Point,name:string,key:CrossSection,verticalOffset?:number)=>void;
 tools:Tools;acrylic?:boolean;
}){
 const {keep,cs,rect,extrude,placed}=tools,assembly=frameAssembly(f);
 const indices:number[]=[],poses:{origin:Point;angle:number}[]=[];
      const {block,cornerLength:L}=assembly,g=block.seamGap/2,iface=STRAIGHT_FRAME_INTERFACE;
      // Each block is cut from the very same swept profile as the rails.
      // Decorative cuts are confined to the outside vertex, away from both
      // end-loaded straight interfaces and the two panel grooves.
      for(const [a,b,origin,angle,name]of corners){
        const local=(p:Point):Point=>{const r=angle*Math.PI/180;return [origin[0]+p[0]*Math.cos(r)-p[1]*Math.sin(r),origin[1]+p[0]*Math.sin(r)+p[1]*Math.cos(r)];};
        const sideA=rails[a].side,sideB=rails[b].side;
        const footprint=placed(rect(L-g,L-g,(L-g)/2,(L-g)/2),angle,origin);
        let body=block.style==='cube'?cubeCornerBody(f,d,runtime,origin,angle,acrylic,tools):keep(keep(fulls[sideA].add(fulls[sideB])).intersect(extrude(footprint,d.height+1)));
        if(block.style==='rounded'||block.style==='chamfered'){
          const r=block.style==='rounded'?block.radius:block.chamfer;
          const outside=block.style==='rounded'?keep(rect(r,r,r/2,r/2).subtract(keep(keep(runtime.CrossSection.circle(r,64)).translate([r,r])))):cs([[0,0],[r,0],[0,r]]);
          body=keep(body.subtract(extrude(placed(outside,angle,origin),d.height+1)));
        }
        if(block.style==='raised'){
          // The shallow cap continues the complete block footprint. Rail and pocket
          // positions stay fixed when a different decorative style is used.
          const cap=keep(cs(footprints[sideA]).add(cs(footprints[sideB])));
          const capMask=footprint;
          body=keep(body.add(extrude(keep(cap.intersect(capMask)),block.raisedOffset+.1,d.height-.1)));
        }
        if(block.style==='cube'&&cubeDimensions(f,d.height).recessDepth>0){
          const r=cubeJointInset(f);
          const relief=placed(keep(rect(Math.SQRT2*(r+1),2*f.clearance,Math.SQRT2*(f.profileWidth-r/2),0).rotate(45)),angle,origin);
          const cut=extrude(relief,d.height+1);
          rails[a].solid=keep(rails[a].solid.subtract(cut));rails[b].solid=keep(rails[b].solid.subtract(cut));
        }
        const index=rails.length;indices.push(index);poses.push({origin,angle});
        rails.push({solid:body,side:0,name:`${name} block (${block.style})`});
        // All block ends have identical positive alignment keys. Their two
        // rails receive matching sockets. Decorative gap/chamfer never
        // changes either spring or its retaining pocket.
        for(const [rail,along]of [[a,true],[b,false]] as const){
          const railSide=rails[rail].side;
          // Choose which local axis points down this rail, independent of
          // corner numbering or the north/south export orientation.
          const xEnd=local([L,iface.centerFromOuter]),yEnd=local([iface.centerFromOuter,L]);
          const useX=railSide%2===0?Math.abs(xEnd[1])>Math.abs(yEnd[1]):Math.abs(xEnd[0])>Math.abs(yEnd[0]);
          const center=useX?xEnd:yEnd,keyCenter=local(useX?[L,iface.keyFromOuter]:[iface.keyFromOuter,L]);
          const dir=angle+(useX?0:90);
          install(index,rail,placed(straight,dir,center),placed(straightPocket,dir,center),center,`${name} ${along?'A':'B'} straight`,placed(keep(rect(4,4).rotate(45)),dir,keyCenter),block.style==='cube'&&cubeStaggered(f)&&!useX?cubePocketStagger(f):0);
          if(block.seamChamfer>0&&!(block.style==='cube'&&cubeDimensions(f,d.height).recessDepth>0)){
            // A small V at the display face makes the join intentional.
            // These cuts are above both registration levels and pockets.
            const c=block.seamChamfer,seamCenter=local(useX?[L,f.profileWidth/2]:[f.profileWidth/2,L]);
            const cutter=(top:number)=>{
              const profile=cs([[-g-c,top+.01],[g+c,top+.01],[g,top-c],[-g,top-c]]);
              const cut=keep(keep(keep(profile.extrude(f.profileWidth+2)).rotate([0,dir,0])).translate([seamCenter[0],0,-seamCenter[1]]));
              return keep(cut.translate([-(f.profileWidth/2+1)*Math.sin(dir*Math.PI/180),0,-(f.profileWidth/2+1)*Math.cos(dir*Math.PI/180)]));
            };
            rails[index].solid=keep(rails[index].solid.subtract(cutter(block.style==='cube'?cubeDimensions(f,d.height).top:d.height+(block.style==='raised'?block.raisedOffset:0))));
            rails[rail].solid=keep(rails[rail].solid.subtract(cutter(d.height)));
          }
        }
      }
 return {indices,poses};
}
