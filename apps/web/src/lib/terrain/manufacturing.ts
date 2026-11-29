import { buildTerrainFrame, type TerrainFrameKit } from './frame';
import { boundedCache, gridKey } from './cache';
import type { ManifoldToplevel, CrossSection, Manifold } from 'manifold-3d';
import type { WorkplaneShape } from '@/types/layerling';
import { textGlyphShapes } from '@/lib/textGeometry';
import { simplifyPolyline, joinedPaths, clipLineToRings, containsPoint, clipSegment, contourRings, exposedLayer, layerThresholds, meshPositions, preparedGrid, terrainMesh, type Mesh } from './geometry';
import { elevationRange, areaContains, buildingHeight, validateSettings, normalizeTerrain, generationKey, modelPoint, reliefAt, type GeoFeature, type Point, type TerrainState } from './model';
export type LaserPath={ points:Point[]; closed:boolean; operation:'cut'|'engrave'|'score'; featureId?:string };
export type LaserPart={ name:string; layer:number; paths:LaserPath[]; featureIds?:string[] };
export type TerrainResult={ patch:Partial<WorkplaneShape>; parts:LaserPart[]; warnings:string[]; printable?:WorkplaneShape; terrainOnly?:WorkplaneShape; frameKits?:TerrainFrameKit[] };
const projectedFeatures=boundedCache<Point[][]>(8_000_000);
const featureRegions=boundedCache<Point[][]>(8_000_000);
type PrintEffects={add?:Mesh;cut?:Mesh;waterLevel?:number;buildingFloor?:number;warnings:string[]};
const featureEffects=boundedCache<PrintEffects>(24_000_000);
type Vector=NonNullable<WorkplaneShape['terrainVectors']>[number];
function withVectors(shape:WorkplaneShape,vectors:Vector[]):WorkplaneShape {
  const colors=new Map<string,number[]>();
  for(const vector of vectors){const segments=colors.get(vector.color)??[];for(let i=0;i<vector.segments.length;i++)segments.push(vector.segments[i]-(i%3===0?shape.x:i%3===1?shape.elevation??0:shape.z));colors.set(vector.color,segments);}
  return {...shape,terrainVectors:[...colors].map(([color,segments])=>({color,segments}))};
}
const COLORS:Record<string,string>={buildings:'#c59d7e',roads:'#7e7e7e',water:'#308dca',trails:'#c9ad71',railroads:'#535353',parks:'#649760'};
export function meshShape(mesh:Mesh,id:string,name:string,color:string):WorkplaneShape {
  const positions=meshPositions(mesh);return positionsShape(positions,id,name,color);
}
export function positionsShape(positions:number[],id:string,name:string,color:string):WorkplaneShape {
  let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
  for(let i=0;i<positions.length;i+=3){minX=Math.min(minX,positions[i]);maxX=Math.max(maxX,positions[i]);minY=Math.min(minY,positions[i+1]);maxY=Math.max(maxY,positions[i+1]);minZ=Math.min(minZ,positions[i+2]);maxZ=Math.max(maxZ,positions[i+2]);}
  const x=(minX+maxX)/2,z=(minZ+maxZ)/2,width=Math.max(.001,maxX-minX),depth=Math.max(.001,maxZ-minZ),height=Math.max(.001,maxY-minY);
  return {id,name,kind:'mesh',color,x,z,elevation:minY,width,depth,height,size:Math.max(width,depth),rotation:0,rotationX:0,rotationZ:0,
    importedMesh:{positions:positions.map((v,i)=>v-(i%3===0?x:i%3===1?minY:z)),baseWidth:width,baseDepth:depth,baseHeight:height,triangleCount:positions.length/9,sourceFormat:'json'}};
}
export function bundle(children:WorkplaneShape[],id:string,name:string):WorkplaneShape {
  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity,height=0;
  for(const c of children){minX=Math.min(minX,c.x-(c.width??c.size)/2);maxX=Math.max(maxX,c.x+(c.width??c.size)/2);minZ=Math.min(minZ,c.z-(c.depth??c.size)/2);maxZ=Math.max(maxZ,c.z+(c.depth??c.size)/2);height=Math.max(height,(c.elevation??0)+c.height);}
  if(!children.length)throw new Error('No manufacturable geometry generated.');
  const x=(minX+maxX)/2,z=(minZ+maxZ)/2,width=maxX-minX,depth=maxZ-minZ;
  return {id,name,kind:'box',color:children[0].color,x,z,elevation:0,width,depth,height,size:Math.max(width,depth),rotation:0,groupedShapes:children.map(c=>({...c,x:c.x-x,z:c.z-z})),groupOperation:'bundle',groupedBaseWidth:width,groupedBaseDepth:depth,groupedBaseHeight:height};
}
/** Manufacturing uses the existing Manifold/Clipper kernel. Source data never depends on output mode. */
function manufactureMode(state:TerrainState,parentId:string,runtime:ManifoldToplevel):TerrainResult {
  state=normalizeTerrain(state);
  if(!state.source)throw new Error('Fetch or import elevation data first.');
  const s=state.settings,d=preparedGrid(state.source.dem,s),warnings:string[]=[],parts:LaserPart[]=[],created:{delete():void}[]=[];
  const owned=new Set<{delete():void}>();
  const keep=<T extends {delete():void}>(v:T):T=>{if(!owned.has(v)){owned.add(v);created.push(v);}return v;};
  // Manifold's JS polygon adapter dereferences contours[0], so empty inputs need its empty primitive.
  const section=(rings:Point[][])=>keep(rings.length?new runtime.CrossSection(rings,'EvenOdd'):runtime.CrossSection.square([0,0]));
  const solidShape=(input:Manifold,id:string,name:string,color:string)=>{const solid=keep(input.simplify(.0001));if(solid.status()!=='NoError')throw new Error(`Invalid solid: ${name} (${solid.status()}).`);const m=solid.getMesh(),positions:number[]=[];for(const i of m.triVerts)positions.push(m.vertProperties[i*m.numProp],m.vertProperties[i*m.numProp+1],m.vertProperties[i*m.numProp+2]);return positionsShape(positions,id,name,color);};
  const extrude=(r:CrossSection,h:number,base=0)=>keep(keep(keep(r.extrude(h)).rotate([-90,0,0])).translate([0,base,0]));
  const childId=(suffix:string)=>`${parentId}-terrain-${suffix}`;
  const rect:Point[][]=[[[-s.width/2,-s.depth/2],[s.width/2,-s.depth/2],[s.width/2,s.depth/2],[-s.width/2,s.depth/2]]];
  try {
    const boundary=section(rect),thresholds=layerThresholds(d,s.layers,s.mode==='print'&&!s.stepped?0:s.elevationInterval);
    const textRegion=(text:string,x:number,y:number,size=s.labelSize)=>{
      const shape:WorkplaneShape={id:'terrain-label-outline',kind:'text',name:text,text,font:s.labelFont,color:'#333333',x:0,z:0,elevation:0,width:Math.max(size,text.length*size*.6),depth:size,height:.4,size:Math.max(size,text.length*size*.6),rotation:0};
      const glyphs=textGlyphShapes(shape),rings:Point[][]=[];
      for(const {glyph,map}of glyphs?.glyphs??[]){const pts=glyph.extractPoints(glyphs!.curveSegments);for(const r of [pts.shape,...pts.holes])rings.push(r.map(p=>{const q=map(p);return [x+q.x,y-q.z] as Point;}));}
      return section(rings);
    };
    const laserBase:Point[][]=s.frame.enabled?[[[-s.width/2-s.frame.rimWidth,-s.depth/2-s.frame.rimWidth],[s.width/2+s.frame.rimWidth,-s.depth/2-s.frame.rimWidth],[s.width/2+s.frame.rimWidth,s.depth/2+s.frame.rimWidth],[-s.width/2-s.frame.rimWidth,s.depth/2+s.frame.rimWidth]]]:rect;
    const regions=thresholds.map((t,i)=>keep(section(i===0?(s.mode==='print'?rect:laserBase):contourRings(d,s,t)).simplify(s.contourTolerance)));
    if(s.holes&&s.mode!=='print'){
      if(s.holeDiameter<=0||s.holeInset<s.holeDiameter/2||s.holeInset>=Math.min(s.width,s.depth)/2)throw new Error('Alignment hole inset/diameter does not fit the model.');
      const holes=[-1,1].flatMap(x=>[-1,1].map(y=>keep(keep(runtime.CrossSection.circle(s.holeDiameter/2,32)).translate([x*(s.width/2-s.holeInset),y*(s.depth/2-s.holeInset)]))));
      const all=keep(runtime.CrossSection.union(holes));
      for(let i=0;i<regions.length;i++){const missing=keep(all.subtract(regions[i]));if(missing.area()>1e-5)throw new Error(`Alignment holes do not fit layer ${i+1}. Move holes or disable them.`);regions[i]=keep(regions[i].subtract(all));}
    }
    const raw=terrainMesh(d,{...s,stepped:false}),mesh=new runtime.Mesh({numProp:3,vertProperties:new Float32Array(raw.vertices.flat()),triVerts:new Uint32Array(raw.faces.flat())});mesh.merge();
    let terrain=keep(new runtime.Manifold(mesh));
    if(terrain.status()!=='NoError')throw new Error(`Terrain mesh failed solid validation: ${terrain.status()}`);
    if(s.stepped){const stepped=regions.map((r,i)=>extrude(r,i===0?s.base:s.relief*s.exaggeration/Math.max(1,s.layers-1),i===0?0:s.base+(i-1)*s.relief*s.exaggeration/Math.max(1,s.layers-1)));terrain=keep(runtime.Manifold.union(stepped));}
    const printVectors:Vector[]=[];
    const colorParts=new Map<string,Manifold[]>(),lakeFloors:Manifold[]=[],buildingFloors:Manifold[]=[];
    const surface=terrain,terrainAdds:Manifold[]=[],terrainCuts:Manifold[]=[],printSolids:Manifold[]=[],laserRegions=[...regions],printFeatures:WorkplaneShape[]=[],laserFeatures:WorkplaneShape[]=[];
    const maxHeight=s.base+s.relief*s.exaggeration;
    const surfaceKey=JSON.stringify([gridKey(d),s.width,s.depth,s.base,s.relief,s.exaggeration,s.colorDepth,s.stepped,s.stepped?[s.layers,s.elevationInterval,s.contourTolerance]:null]);
    const portable=(solid:Manifold|undefined):Mesh|undefined=>{
      if(!solid||solid.isEmpty())return undefined;const mesh=solid.getMesh(),vertices:Mesh['vertices']=[],faces:Mesh['faces']=[];
      for(let i=0;i<mesh.vertProperties.length;i+=mesh.numProp)vertices.push([mesh.vertProperties[i],mesh.vertProperties[i+1],mesh.vertProperties[i+2]]);
      for(let i=0;i<mesh.triVerts.length;i+=3)faces.push([mesh.triVerts[i],mesh.triVerts[i+1],mesh.triVerts[i+2]]);return {vertices,faces};
    };
    const fromPortable=(mesh:Mesh)=>keep(new runtime.Manifold(new runtime.Mesh({numProp:3,vertProperties:new Float32Array(mesh.vertices.flat()),triVerts:new Uint32Array(mesh.faces.flat())})));
    
    const stroke=(lines:Point[][],width:number)=>{
      const polygons:Point[][]=[];
      for(const line of lines)for(let i=1;i<line.length;i++){
        const clipped=clipSegment(line[i-1],line[i],s.width,s.depth);if(!clipped)continue;const [a,b]=clipped,dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);if(len<1e-8)continue;
        const nx=-dy/len*width/2,ny=dx/len*width/2;polygons.push([[a[0]+nx,a[1]+ny],[a[0]-nx,a[1]-ny],[b[0]-nx,b[1]-ny],[b[0]+nx,b[1]+ny]]);
        for(const p of [a,b])polygons.push(Array.from({length:12},(_,j)=>[p[0]+Math.cos(j*Math.PI/6)*width/2,p[1]+Math.sin(j*Math.PI/6)*width/2] as Point));
      }
      // Positive fill unions intersections and junctions rather than XORing overlapping strokes.
      return keep(keep(polygons.length?new runtime.CrossSection(polygons,'Positive'):runtime.CrossSection.square([0,0])).intersect(boundary));
    };
    const features=state.source.features??[],featureCategories=new Map(features.map(f=>[f.id,f.category]));
    if(state.source.featureArea&&!areaContains(state.source.featureArea,s.area))warnings.push('Map data covers only part of this crop. Fetch map features for the new area.');
    if(!state.source.features)warnings.push('Map data has not been fetched; terrain remains available.');
    const roadClassGroups={major:['motorway','trunk','primary','secondary','tertiary','motorway_link','trunk_link','primary_link','secondary_link','tertiary_link'],residential:['residential','living_street','unclassified'],service:['service','road','track']};
    const enabled=features.filter(f=>s.features[f.category].enabled&&(f.category!=='roads'||s.roadClasses==='all'||roadClassGroups[s.roadClasses].includes(f.tags.highway)));
    if(enabled.length>5000)throw new Error('More than 5,000 enabled features. Reduce crop or disable categories.');
    // Polygon water is a surface mask, not a view into the DEM underneath.
    // EvenOdd preserves mapped island holes. Do not infer islands from DEM noise.
    const waterAreas=s.mode==='laser'?[]:enabled.filter(f=>f.category==='water'&&f.polygon&&s.features.water.visible&&s.features.water.print!=='outline').map(f=>{
      const lines=f.geometry.map(r=>simplifyPolyline(r.map(([lon,lat])=>modelPoint(lon,lat,s)),s.featureTolerance));
      const area=keep(section(lines).intersect(boundary));return area.area()>=s.minimumFeature*s.minimumFeature?area:undefined;
    }).filter((area):area is CrossSection=>!!area);
    const waterMask=waterAreas.length?keep(runtime.CrossSection.union(waterAreas)):undefined;
    const exposed=regions.map((r,i)=>i+1<s.layers?keep(r.subtract(regions[i+1])):r);
    const exposedRings=exposed.map(r=>r.toPolygons());
    const overlays=new Map<string,{category:GeoFeature['category'];layer:number;regions:CrossSection[];ids:string[]}>();
    const engravings:LaserPath[][]=Array.from({length:s.layers},()=>[]),labelBoxes:{x:number;y:number;w:number;h:number}[]=[];
    for(const feature of enabled){
      const cfg=s.features[feature.category],projectionKey=JSON.stringify([feature.geometry,s.area,s.width,s.depth,s.featureTolerance]);
      const lines=projectedFeatures(projectionKey,()=>feature.geometry.map(r=>simplifyPolyline(r.map(([lon,lat])=>modelPoint(lon,lat,s)),s.featureTolerance)),rings=>rings.reduce((sum,r)=>sum+r.length*16,0));
      const label=feature.category==='labels';let labelAt:Point|undefined;
      if(label){
        if(!feature.tags.name||s.labelFilter&&!feature.tags.name.toLowerCase().includes(s.labelFilter.toLowerCase()))continue;
        const points=lines.flat();if(!points.length)continue;
        const x=points.reduce((v,p)=>v+p[0],0)/points.length,y=points.reduce((v,p)=>v+p[1],0)/points.length,w=feature.tags.name.length*s.labelSize*.6,h=s.labelSize;
        if(Math.abs(x)+w/2>s.width/2||Math.abs(y)+h/2>s.depth/2||labelBoxes.some(b=>Math.abs(b.x-x)<(b.w+w)/2+1&&Math.abs(b.y-y)<(b.h+h)/2+1))continue;
        labelAt=[x,y];labelBoxes.push({x,y,w,h});
      }
      const regionKey=JSON.stringify([feature.id,projectionKey,feature.polygon,label?feature.tags.name:null,cfg.width,s.minimumFeature,label?[s.labelFont,s.labelSize]:null]);
      const outline=featureRegions(regionKey,()=>{
        const region=label?keep(textRegion(feature.tags.name,...labelAt!).intersect(boundary)):feature.polygon?keep(section(lines).intersect(boundary)):stroke(lines,Math.max(s.minimumFeature,cfg.width));
        return region.area()<s.minimumFeature*s.minimumFeature?[]:region.toPolygons();
      },rings=>rings.reduce((sum,r)=>sum+r.length*16,0));
      if(!outline.length)continue;
      const region=section(outline);
      if(s.mode!=='print'){
        if(cfg.laser==='engrave') {
          // Clip the actual feature boundaries to exposed bands. Do not engrave artificial band closing edges.
          const paths=feature.polygon||label?outline:lines;
          for(let i=0;i<s.layers;i++){
            const segments:Point[][]=[];
            for(const line of paths){const count=feature.polygon||label?line.length:line.length-1;
              for(let j=0;j<count;j++)for(const points of clipLineToRings(line[j],line[(j+1)%line.length],exposedRings[i]))segments.push(points);
            }
            if(feature.category==='parks'&&s.hatchParks){
              const fill=keep(region.intersect(exposed[i])).toPolygons();
              for(let y=-s.depth/2;y<=s.depth/2;y+=s.hatchSpacing)for(const points of clipLineToRings([-s.width/2,y],[s.width/2,y],fill))segments.push(points);
            }
            engravings[i].push(...joinedPaths(segments).map(p=>({...p,operation:'engrave' as const,featureId:feature.id})));
          }
        } else {
          for(let i=0;i<s.layers;i++){
            const visiblePiece=keep(region.intersect(exposed[i]));if(visiblePiece.area()<s.minimumFeature*s.minimumFeature)continue;
            if(cfg.laser==='cut'||cfg.laser==='insert'){const cut=s.insertClearance>0?keep(visiblePiece.offset(s.insertClearance/2,'Round',2,32)):visiblePiece;laserRegions[i]=keep(laserRegions[i].subtract(cut));}
            if(cfg.laser==='overlay'||cfg.laser==='insert'){
              const key=`${feature.category}/${i}`,batch=overlays.get(key)??{category:feature.category,layer:i,regions:[],ids:[]};
              batch.regions.push(visiblePiece);batch.ids.push(feature.id);overlays.set(key,batch);
            }
          }
        }
      }
      if(s.mode==='laser'||!cfg.visible)continue;
      if(cfg.print==='outline'&&feature.category!=='buildings'){
        const segments:number[]=[],paths=feature.polygon||label?outline:lines,step=Math.min(s.width/(d.columns-1),s.depth/(d.rows-1))/2;
        for(const path of paths){const count=feature.polygon||label?path.length:path.length-1;
          for(let i=0;i<count;i++){const clipped=clipSegment(path[i],path[(i+1)%path.length],s.width,s.depth);if(!clipped)continue;const [a,b]=clipped,n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/step));
            for(let k=0;k<n;k++)for(const t of [k/n,(k+1)/n]){const x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;segments.push(x,reliefAt(d,s,x,y),-y);}
          }
        }
        if(segments.length)printVectors.push({color:COLORS[feature.category]??'#555555',segments});
        warnings.push(`${feature.category}: visual outlines are preview-only and are excluded from STL/3MF solids.`);continue;
      }
      // Ordinary land features must not restore their DEM foundations through a
      // lake. Explicitly mapped bridges can cross it; island holes remain land.
      const bridge=feature.tags.bridge&&feature.tags.bridge!=='no';
      const printRegion=waterMask&&feature.category!=='water'&&!bridge?keep(region.subtract(waterMask)):region;
      if(printRegion.isEmpty())continue;
      const printOutline=printRegion.toPolygons();
      const isBuilding=feature.category==='buildings';
      const effectKey=JSON.stringify([surfaceKey,regionKey,printOutline,cfg.print,cfg.height,isBuilding?[feature.tags.height,feature.tags['building:levels'],s.buildingMode,s.buildingDefault,s.floorHeight,s.buildingScale,s.buildingCap]:null,feature.category==='water'?[s.waterStyle,feature.tags.ele]:null]);
      const effect=featureEffects(effectKey,()=>{
        const ownedStart=created.length;
        try{
        const notices:string[]=[],points=printOutline.flat();let low=Infinity,high=-Infinity;
        for(const [x,y]of points){const z=reliefAt(d,s,x,y);low=Math.min(low,z);high=Math.max(high,z);}
        if(isBuilding){
          const minX=Math.min(...points.map(p=>p[0])),maxX=Math.max(...points.map(p=>p[0])),minY=Math.min(...points.map(p=>p[1])),maxY=Math.max(...points.map(p=>p[1]));
          const x0=Math.max(0,Math.ceil((minX/s.width+.5)*(d.columns-1))),x1=Math.min(d.columns-1,Math.floor((maxX/s.width+.5)*(d.columns-1)));
          const y0=Math.max(0,Math.ceil((minY/s.depth+.5)*(d.rows-1))),y1=Math.min(d.rows-1,Math.floor((maxY/s.depth+.5)*(d.rows-1)));
          for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const x=(i/(d.columns-1)-.5)*s.width,y=(j/(d.rows-1)-.5)*s.depth;if(containsPoint(printOutline,[x,y])){const h=reliefAt(d,s,x,y);low=Math.min(low,h);high=Math.max(high,h);}}
        }
        let added:Manifold|undefined,cut:Manifold|undefined,waterLevel:number|undefined,buildingFloor:number|undefined;
        const embed=Math.min(s.colorDepth,s.base*.4);
        const recess=Math.min(cfg.height,s.base*.4);
        if(embed<s.colorDepth)notices.push('Color embed depth was limited to preserve the terrain base.');
        if(!isBuilding&&cfg.print==='recessed'&&recess<cfg.height)notices.push('Feature recess depth was limited to preserve the terrain base.');
        if(feature.category==='water'&&feature.polygon){
          const [minimum,maximum]=elevationRange(d),mapped=feature.tags.ele&&/^[+-]?\d+(\.\d+)?$/.test(feature.tags.ele)?Number(feature.tags.ele):undefined;
          const shore=points.map(([x,y])=>reliefAt(d,s,x,y)).sort((a,b)=>a-b);
          const shorelineLevel=shore.length%2?shore[Math.floor(shore.length/2)]:(shore[shore.length/2-1]+shore[shore.length/2])/2;
          const sampledLevel=mapped===undefined?shorelineLevel:maximum===minimum?s.base:s.base+Math.max(0,Math.min(1,(mapped-minimum)/(maximum-minimum)))*s.relief*s.exaggeration;
          const depth=recess,level=Math.max(embed+s.base*.2,sampledLevel+(cfg.print==='raised'?cfg.height:0));
          waterLevel=level;cut=extrude(printRegion,maxHeight+depth+2,level);added=extrude(printRegion,level,0);
          if(depth<cfg.height)notices.push('Flat-water thickness was limited to preserve the terrain base.');
          if(mapped===undefined)notices.push('Lake/pond levels use the median sampled shoreline where mapped elevation is missing; no bathymetry is inferred.');
        }else if(isBuilding){
          const h=buildingHeight(feature,s),height=s.buildingMode==='footprint'?cfg.height:Math.max(cfg.height,h.meters*s.width/s.area.width);
          if(s.buildingMode!=='footprint'&&h.meters*s.width/s.area.width<cfg.height)notices.push('Small buildings were enlarged to the configured minimum printable height.');
          if(h.estimated)notices.push('Some building heights are estimated from levels or the configured default.');
          // A level footing keeps buildings from becoming triangulated downward
          // spikes. Terrain material fills up to its supporting pad.
          buildingFloor=high-embed;added=extrude(printRegion,high+height,0);
        }else if(cfg.print==='outline'){
          notices.push(`${feature.category}: visual-only 3D outlines are not generated; laser vectors are available.`);
        }else{
          const shifted=keep(surface.translate([0,cfg.print==='recessed'?-recess:cfg.height,0])),prism=extrude(printRegion,maxHeight+cfg.height+1,0);
          added=keep(shifted.intersect(prism));
          if(cfg.print!=='recessed')added=keep(added.add(extrude(printRegion,cfg.height,0)));
          if(cfg.print==='recessed')cut=keep(keep(surface.subtract(shifted)).intersect(prism));
        }
        return {add:portable(added),cut:portable(cut),waterLevel,buildingFloor,warnings:notices};
        }finally{for(const object of created.splice(ownedStart).reverse()){owned.delete(object);object.delete();}}
      },effect=>[effect.add,effect.cut].reduce((sum,m)=>sum+(m?m.vertices.length*24+m.faces.length*12:0),0));
      warnings.push(...effect.warnings);
      if(effect.cut)terrainCuts.push(fromPortable(effect.cut));
      if(effect.waterLevel!==undefined){
        // Extend the floor just beyond the shoreline so coincident vertical
        // coast faces cannot leave a full-depth numerical sliver.
        const extended=keep(printRegion.offset(.001,'Miter'));
        lakeFloors.push(extrude(extended,effect.waterLevel-Math.min(s.colorDepth,s.base*.4),0));
      }
      if(effect.buildingFloor!==undefined){const extended=keep(printRegion.offset(.001,'Miter'));buildingFloors.push(extrude(extended,effect.buildingFloor,0));}
      if(!effect.add)continue;
      const added=fromPortable(effect.add);
      const category=isBuilding&&s.mergeBuildings?'merged-buildings':feature.category;
      const batch=colorParts.get(category)??[];batch.push(added);colorParts.set(category,batch);
    }
    // Join overlay roads at intersections and combine coincident pieces before compensating for fit/kerf.
    const placedOverlays:{layer:number;category:string;insert:boolean;region:CrossSection}[]=[];
    for(const batch of overlays.values()){
      const cfg=s.features[batch.category],joined=keep(runtime.CrossSection.union(batch.regions));
      const piece=s.insertClearance>0?keep(joined.offset(-s.insertClearance/2,'Round',2,32)):joined;
      if(piece.area()<s.minimumFeature*s.minimumFeature){warnings.push(`${batch.category}: overlay is too small after insert clearance.`);continue;}
      const insert=cfg.laser==='insert';
      for(const other of placedOverlays)if(other.layer===batch.layer&&other.insert===insert&&keep(piece.intersect(other.region)).area()>s.minimumFeature*s.minimumFeature)warnings.push(`${batch.category} and ${other.category} overlays overlap on layer ${batch.layer+1}; disable one overlay treatment or edit the pieces before assembly.`);
      placedOverlays.push({layer:batch.layer,category:batch.category,insert,region:piece});
      const manufactured=s.kerf>0?keep(piece.offset(s.kerf/2,'Round',2,32)):piece,name=`${batch.category} overlays layer ${batch.layer+1}`;
      parts.push({name,layer:batch.layer,featureIds:batch.ids,paths:manufactured.toPolygons().map(points=>({points,closed:true,operation:'cut'}))});
      const solid=extrude(piece,s.thickness,(batch.layer+(insert?0:1))*s.thickness);
      laserFeatures.push({...solidShape(solid,childId(`overlay-${batch.category}-${batch.layer}`),name,COLORS[batch.category]??'#555555'),hidden:!cfg.visible});
    }
    // Resolve feature treatments in batches instead of a deep chain of lazy terrain booleans.
    if(terrainCuts.length)terrain=keep(terrain.subtract(keep(runtime.Manifold.union(terrainCuts))));
    // Resolve overlaps by category, with buildings above water and transport features.
    // Temporary full columns establish a supported, disjoint partition. Their
    // lower cores become terrain material; exported color parts are shallow inlays.
    let occupied:Manifold|undefined;const restoredCores:Manifold[]=[];
    for(const category of ['buildings','merged-buildings','water','roads','railroads','trails','parks','labels']){
      const batch=colorParts.get(category);if(!batch?.length)continue;
      const joined=keep(runtime.Manifold.union(batch));
      let solid=occupied?keep(joined.subtract(occupied)):joined;
      occupied=occupied?keep(occupied.add(joined)):joined;
      if(solid.isEmpty())continue;
      if(category==='merged-buildings')terrainAdds.push(solid);
      else {
        // One floor for a whole category avoids nearly coincident per-feature
        // boolean seams. Water's combined top surface supplies its own floor,
        // preserving both level lakes and terrain-following streams.
        const cfg=s.features[category as keyof typeof s.features],embed=Math.min(s.colorDepth,s.base*.4);
        const recess=category!=='buildings'&&cfg.print==='recessed'?Math.min(cfg.height,s.base*.4):0;
        let floor=keep(surface.translate([0,-embed-recess,0]));
        if(category==='buildings'&&buildingFloors.length)floor=keep(runtime.Manifold.union(buildingFloors));
        if(category==='water'&&waterMask&&lakeFloors.length){
          floor=keep(floor.subtract(extrude(waterMask,maxHeight+1,0)));
          floor=keep(runtime.Manifold.union([floor,...lakeFloors]));
        }
        restoredCores.push(keep(solid.intersect(floor)));solid=keep(solid.subtract(floor));
        if(solid.isEmpty())continue;
        printSolids.push(solid);printFeatures.push(solidShape(solid,childId(category),category[0].toUpperCase()+category.slice(1),COLORS[category]??'#555555'));}
    }
    if(restoredCores.length)terrainAdds.push(...restoredCores);
    if(terrainAdds.length)terrain=keep(terrain.add(keep(runtime.Manifold.union(terrainAdds))));
    // Cut only the finished shallow parts out of the host. Never punch full
    // columns through the terrain and try to fill them again: that creates
    // needless internal seams down to the underside of an otherwise shallow pad.
    if(printSolids.length)terrain=keep(terrain.subtract(keep(runtime.Manifold.union(printSolids))));
    let mountingRim:Manifold|undefined;
    if(s.frame.enabled&&s.mode!=='laser'){
      const outer=section(laserBase),inside=keep(runtime.CrossSection.square([s.width-.4,s.depth-.4],true));
      mountingRim=extrude(keep(outer.subtract(inside)),s.frame.rimThickness);
      terrain=keep(terrain.add(mountingRim));
    }
    let cornerClip:Manifold|undefined;
    if(s.mode!=='laser'&&s.cornerRadius>0){
      const rim=s.frame.enabled?s.frame.rimWidth:0,r=s.cornerRadius;
      const footprint=keep(keep(runtime.CrossSection.square([s.width+2*rim-2*r,s.depth+2*rim-2*r],true)).offset(r,'Round',2,64));
      const top=Math.max(terrain.boundingBox().max[1],...printSolids.map(part=>part.boundingBox().max[1]));
      cornerClip=extrude(footprint,top+1);
      terrain=keep(terrain.intersect(cornerClip));
      // Apply the identical physical boundary to every colour part, so the
      // workspace, combined mesh and separately exported solids agree.
      for(let i=printSolids.length-1;i>=0;i--){
        const clipped=keep(printSolids[i].intersect(cornerClip));
        if(clipped.isEmpty()){printSolids.splice(i,1);printFeatures.splice(i,1);continue;}
        printSolids[i]=clipped;const old=printFeatures[i];printFeatures[i]=solidShape(clipped,old.id,old.name??'Map feature',old.color);
      }
      const rings=footprint.toPolygons();
      for(const vector of printVectors){
        const clipped:number[]=[];
        for(let i=0;i<vector.segments.length;i+=6){
          const [x,y,z,ex,ey,ez]=vector.segments.slice(i,i+6),dx=ex-x,dz=ez-z,length=dx*dx+dz*dz;
          for(const path of clipLineToRings([x,-z],[ex,-ez],rings))for(let j=1;j<path.length;j++)for(const p of [path[j-1],path[j]]){
            const t=length?((p[0]-x)*dx+(-p[1]-z)*dz)/length:0;clipped.push(p[0],y+(ey-y)*t,-p[1]);
          }
        }
        vector.segments=clipped;
      }
    }
    const groups:WorkplaneShape[]=[];
    if(s.mode!=='laser')groups.push(bundle([withVectors(solidShape(terrain,childId('solid'),'Continuous terrain','#b39a78'),printVectors),...printFeatures],childId('print'),'3D Print'));
    if(s.mode!=='print'){
      const layers:WorkplaneShape[]=[];
      for(let i=0;i<s.layers;i++){
        const r=laserRegions[i],name=`Layer ${String(i+1).padStart(2,'0')} (bottom to top)`;
        if(r.isEmpty()){warnings.push(`Layer ${i+1} has no material after feature cutouts.`);continue;}
        if(s.layerNumbers){
          const exposed=i+1<s.layers?keep(r.subtract(regions[i+1])):r;
          let placed=false;
          for(let y=-s.depth/2+4;y<s.depth/2-4&&!placed;y+=5)for(let x=-s.width/2+4;x<s.width/2-4&&!placed;x+=5){const number=textRegion(String(i+1),x,y,2.5),clipped=keep(number.intersect(exposed));if(number.area()>0&&Math.abs(number.area()-clipped.area())<1e-6){engravings[i].push(...clipped.toPolygons().map(points=>({points,closed:true,operation:'engrave' as const})));placed=true;}}
          if(!placed)warnings.push(`No exposed area large enough for layer ${i+1} number.`);
        }
        const materialRings=r.toPolygons(),finalEngravings:LaserPath[]=[];
        for(const path of engravings[i]){
          const segments:Point[][]=[];for(let j=0;j<(path.closed?path.points.length:path.points.length-1);j++)segments.push(...clipLineToRings(path.points[j],path.points[(j+1)%path.points.length],materialRings));
          finalEngravings.push(...joinedPaths(segments).map(p=>({...p,operation:path.operation,featureId:path.featureId})));
        }
        const manufactured=s.kerf===0?r:keep(r.offset(s.kerf/2,'Round',2,32));
        parts.unshift({name,layer:i,paths:[...manufactured.toPolygons().map(points=>({points,closed:true,operation:'cut' as const})),...finalEngravings]});
        const shape=solidShape(extrude(r,s.thickness,i*(s.thickness+(s.exploded?5:0))),childId(`layer-${i}`),name,i%2?'#c2a277':'#d1b68f');
        const vectors:Vector[]=[];
        for(const path of finalEngravings){const category=path.featureId?featureCategories.get(path.featureId):undefined;if(category&&!s.features[category].visible)continue;const segments:number[]=[];for(let j=0;j<(path.closed?path.points.length:path.points.length-1);j++)for(const p of [path.points[j],path.points[(j+1)%path.points.length]])segments.push(p[0],(shape.elevation??0)+s.thickness,-p[1]);if(segments.length)vectors.push({color:category?COLORS[category]??'#333333':'#333333',segments});}
        layers.push(withVectors(shape,vectors));
      }
      const group=bundle([...layers,...laserFeatures],childId('laser'),'Laser Cut');
      // Both representations remain at the same scale; compare them side by side in the shared workspace.
      if(s.mode==='both')group.x+=s.width+10;
      groups.push(group);
    }
    const parent=bundle(groups,parentId,'Topographic Terrain');
    const printable=s.mode==='laser'?undefined:solidShape(keep(runtime.Manifold.union([terrain,...printSolids])),childId('printable-export'),'Terrain with features','#b39a78');
    return {patch:{...parent,terrain:{...state,generatedFor:generationKey(state)}},parts:parts.sort((a,b)=>a.layer-b.layer),warnings:[...new Set(warnings)],printable,terrainOnly:s.mode==='laser'?undefined:solidShape(cornerClip?keep((mountingRim?keep(surface.add(mountingRim)):surface).intersect(cornerClip)):(mountingRim?keep(surface.add(mountingRim)):surface),childId('terrain-only'),'Terrain only','#b39a78')};
  }finally {for(let i=created.length-1;i>=0;i--)created[i].delete();}
}

// Retain a high-detail map while frame-profile edits rebuild only its small accessories.
const representations=boundedCache<TerrainResult>(128_000_000);
function resultBytes(result:TerrainResult):number {
  const size=(shape:Partial<WorkplaneShape>):number=>(shape.importedMesh?.positions.length??0)*8+(shape.groupedShapes??[]).reduce((sum,c)=>sum+size(c),0);
  return size(result.patch)+(result.printable?size(result.printable):0)+(result.terrainOnly?size(result.terrainOnly):0)+result.parts.reduce((sum,p)=>sum+p.paths.reduce((sum,path)=>sum+path.points.length*16,0),0);
}
/** Only changed manufacturing representations rebuild; both share the same cached geographic grid/contours. */
export function manufacture(input:TerrainState,parentId:string,runtime:ManifoldToplevel):TerrainResult {
  const state=normalizeTerrain(input),settings=state.settings;validateSettings(settings);
  const get=(mode:'print'|'laser')=>{
    const keySettings:Record<string,unknown>={...settings,mode};
    keySettings.frame={enabled:settings.frame.enabled,rimWidth:settings.frame.rimWidth,...(mode==='print'?{rimThickness:settings.frame.rimThickness}:{})};
    if(mode==='print'){
      for(const key of ['thickness','kerf','minimumFeature','holes','holeDiameter','holeInset','sheetWidth','sheetDepth','spacing','insertClearance','exploded','layerNumbers','hatchParks','hatchSpacing'])delete keySettings[key];
      if(!settings.stepped){delete keySettings.layers;delete keySettings.elevationInterval;}
      // Width still participates for narrow printable features; laser treatments never affect a print.
      keySettings.minimumFeature=settings.minimumFeature;
      keySettings.features=Object.fromEntries(Object.entries(settings.features).map(([category,cfg])=>[category,{...cfg,laser:undefined}]));
    }else{
      for(const key of ['cornerRadius','colorDepth','base','relief','exaggeration','stepped','buildingMode','buildingDefault','floorHeight','buildingScale','buildingCap','mergeBuildings','waterStyle'])delete keySettings[key];
      keySettings.features=Object.fromEntries(Object.entries(settings.features).map(([category,cfg])=>[category,{...cfg,print:undefined,height:undefined}]));
    }
    const key=JSON.stringify([parentId,keySettings,state.source]);
    return representations(key,()=>manufactureMode({...state,settings:{...settings,mode}},parentId,runtime),resultBytes);
  };
  const print=settings.mode==='laser'?undefined:get('print'),laser=settings.mode==='print'?undefined:get('laser');
  const children:WorkplaneShape[]=[],frameKits:TerrainFrameKit[]=[];
  const solidShape=(solid:Manifold,id:string,name:string,color:string)=>{
    const mesh=solid.getMesh(),positions:number[]=[];for(const i of mesh.triVerts)positions.push(mesh.vertProperties[i*mesh.numProp],mesh.vertProperties[i*mesh.numProp+1],mesh.vertProperties[i*mesh.numProp+2]);
    return positionsShape(positions,id,name,color);
  };
  const gap=settings.frame.enabled?settings.width+2*settings.frame.clearance+2*settings.frame.profileWidth+10:settings.width+10;
  let previousFrameWidth=0;
  for(const [mode,result]of [['print',print],['laser',laser]] as const){
    if(!result)continue;
    const group={...result.patch.groupedShapes![0]};let offset=settings.mode==='both'&&mode==='laser'?gap:0;
    group.x+=offset;children.push(group);
    if(settings.frame.enabled){
      const kit=buildTerrainFrame(settings,mode==='print'?result.printable!.height:group.height,mode,`${parentId}-terrain-${mode}-frame`,runtime,solidShape);
      if(previousFrameWidth&&settings.mode==='both'){
        const actualOffset=(previousFrameWidth+kit.dimensions.outerWidth)/2+10;
        group.x+=actualOffset-offset;offset=actualOffset;
      }
      previousFrameWidth=kit.dimensions.outerWidth;
      frameKits.push(kit);group.elevation=kit.dimensions.mapElevation;
      const hardware=bundle([...kit.rails,...kit.clips],`${parentId}-terrain-${mode}-frame`,`Display frame (${mode==='print'?'3D Print':'Laser Cut'})`);hardware.x+=offset;
      children.push(hardware,{...kit.acrylic,x:kit.acrylic.x+offset});
    }
  }
  const parent=bundle(children,parentId,'Topographic Terrain');
  return {patch:{...parent,terrain:{...state,generatedFor:generationKey(state)}},parts:laser?.parts??[],printable:print?.printable,terrainOnly:print?.terrainOnly,frameKits:frameKits.length?frameKits:undefined,warnings:[...new Set([...(print?.warnings??[]),...(laser?.warnings??[]),...(frameKits.length?['Frame connectors need a physical fit test. Print the included corner coupon first; PETG is recommended for the replaceable spring clips.']:[])])]};
}
