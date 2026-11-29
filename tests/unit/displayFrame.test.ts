import {beforeAll,describe,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import { defaultDisplayFrame, displayFrameForSelection } from '@/lib/displayFrame/model';
import { buildDisplayFrame } from '@/lib/displayFrame/geometry';
import { displayFrameArchive } from '@/lib/displayFrame/exports';
import { meshForShape,setManifoldAssetBase } from '@/lib/editorMeshCore';
import {makeShapeFromAsset,displayFrameAsset} from '@/lib/shapeCatalog';
import type {WorkplaneShape} from '@/types/layerling';
import {exportLylProject,importLylProject} from '@/lib/lylProject';
import {DEFAULT_WORKPLANE_WORKSPACE} from '@/lib/workplaneSettings';
import {workplaneShapesEqual,cloneWorkplaneShapeTreeWithFreshIds} from '@/lib/workplaneShapes';
import {unzipSync,strFromU8} from 'fflate';
let runtime:ManifoldToplevel;
beforeAll(async()=>{runtime=await manifoldModule();runtime.setup();setManifoldAssetBase(new URL('../../node_modules/manifold-3d/',import.meta.url).href);});
function solid(p:WorkplaneShape){const m=meshForShape(p),input=new runtime.Mesh({numProp:3,vertProperties:new Float32Array(m.vertices.flat()),triVerts:new Uint32Array(m.faces.flat())});input.merge();return new runtime.Manifold(input);}
describe('standalone native Display Frame',()=>{
 it('is a library shape and sizes the backing from selected native content',()=>{
  const original:WorkplaneShape={id:'artwork',name:'Artwork',kind:'box',color:'#f00',x:20,z:30,elevation:8,width:80,depth:100,height:12,size:100,rotation:0};
  const state=displayFrameForSelection([original],{min:{x:-20,y:8,z:-20},max:{x:60,y:20,z:80}}),r=buildDisplayFrame(state,'selected-frame',runtime);
  expect(makeShapeFromAsset(displayFrameAsset).displayFrame).toBeDefined();expect(state.width).toBe(96);expect(state.depth).toBe(116);
  expect(original.elevation).toBe(8);expect(r.backing.width).toBeCloseTo(104.6);
  const copy=cloneWorkplaneShapeTreeWithFreshIds(r.shape,'copy');expect(copy.displayFrame!.content[0].id).not.toBe(original.id);
  const art=r.shape.groupedShapes!.find(s=>s.id==='artwork')!;expect(art.elevation).toBeCloseTo(r.backing.elevation!+3);expect(art.kind).toBe('box');
 });
 it('makes manifold rails, backing, forks and printed easel components',()=>{
  const state=defaultDisplayFrame();state.stand=true;const r=buildDisplayFrame(state,'easel',runtime);
  expect(r.standParts).toHaveLength(3);expect(r.shape.displayFrame?.generatedFor).toBeDefined();
  for(const p of [r.backing,...r.printParts,...r.standParts]){const m=solid(p);const pieces=m.decompose();try{expect(m.status()).toBe('NoError');expect(pieces,p.name).toHaveLength(1);expect(m.volume()).toBeGreaterThan(1);}finally{pieces.forEach(c=>c.delete());m.delete();}}
  expect(r.kit.clips.every(c=>Math.abs(c.height-5.6)<.001)).toBe(true);
 });
 it('uses geometric housings, thicker leg and 5 mm pins with clear matching bores',()=>{
  const state=defaultDisplayFrame();state.stand=true;const r=buildDisplayFrame(state,'geometric-hinge',runtime),board=solid(r.backing),leg=solid(r.standParts[0]),axisZ=-state.depth*.28,centers=[-24,24];
  try{for(const [i,x]of centers.entries()){
   const pin=solid(r.standParts[i+1]),cylinder=runtime.Manifold.cylinder(6,2.4,2.4,48),turned=cylinder.rotate([0,90,0]),probe=turned.translate([x-3,-2,axisZ]),shaft=pin.intersect(probe),boardCollision=pin.intersect(board),legCollision=pin.intersect(leg);
   try{expect(shaft.volume()).toBeCloseTo(probe.volume(),4);expect(boardCollision.volume()).toBeLessThan(.001);expect(legCollision.volume()).toBeLessThan(.001);}finally{[pin,cylinder,turned,probe,shaft,boardCollision,legCollision].forEach(p=>p.delete());}
   const base=runtime.Manifold.cube([1,.2,.08],true),flatProbe=base.translate([x-8.5,-.8,axisZ-4.4]),flat=board.intersect(flatProbe);
   try{expect(flat.volume()).toBeCloseTo(flatProbe.volume(),4);}finally{[base,flatProbe,flat].forEach(p=>p.delete());}
  }
   const cube=runtime.Manifold.cube([1,.2,1],true),neckProbe=cube.translate([0,2.4,axisZ+20]),thick=leg.intersect(neckProbe);try{expect(thick.volume()).toBeCloseTo(.2,4);}finally{[cube,neckProbe,thick].forEach(p=>p.delete());}
  }finally{board.delete();leg.delete();}
 });
 it('uses a continuous wraparound stop collar and keeps the leg plate on its print face',()=>{
  const state=defaultDisplayFrame();state.stand=true;
  const r=buildDisplayFrame(state,'reinforced-collar',runtime),leg=solid(r.standParts[0]),axisZ=-state.depth*.28,x=-Math.min(70,state.width*.65)/2+11;
  try{for(const degrees of [60,90,120,150,175]){
   const angle=degrees*Math.PI/180,y=-2-4.5*Math.sin(angle),z=axisZ+4.5*Math.cos(angle);
   const probe=runtime.Manifold.cube([1,.4,.4]).translate([x-.5,y-.2,z-.2]),overlap=leg.intersect(probe);
   try{expect(overlap.volume(),`Continuous collar at ${degrees} degrees`).toBeGreaterThan(.159);}finally{probe.delete();overlap.delete();}
  }}finally{leg.delete();}
  const printed=r.printParts.find(p=>p.name==='Folding easel leg')!,mesh=meshForShape(printed);
  let contactArea=0;
  for(const [i,j,k]of mesh.faces){const [a,b,c]=[mesh.vertices[i],mesh.vertices[j],mesh.vertices[k]];if([a,b,c].every(p=>Math.abs(p[1])<1e-5))contactArea+=Math.abs((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]))/2;}
  const length=(r.kit.dimensions.outerDepth/2-axisZ)*.94;
  expect(contactArea).toBeGreaterThan(Math.min(70,state.width*.65)*(length-6)*.95);
 });
 it('joins the plate to each barrel with a full-thickness neck and seats both stop faces',()=>{
  for(const [width,angle]of [[70,25],[120,30],[180,40]]){
   const state=defaultDisplayFrame();state.width=width;state.stand=true;state.standAngle=angle;
   const r=buildDisplayFrame(state,`joined-${width}-${angle}`,runtime),leg=solid(r.standParts[0]),board=solid(r.backing),axisZ=-state.depth*.28,legWidth=Math.min(70,width*.65);
   try{for(const x of [-legWidth/2+11,legWidth/2-11]){
    const neck=runtime.Manifold.cube([1,2.2,5]).translate([x-.5,-2+.3,axisZ+3]),joined=leg.intersect(neck);
    try{expect(joined.volume()).toBeGreaterThan(10.99);}finally{neck.delete();joined.delete();}
    // Isolate the central stop collar, excluding the side barrels and the
    // forward plate: contact here must be the intended stop face.
    const crop=runtime.Manifold.cube([10.8,16,8]).translate([x-5.4,-10,axisZ-8]),fixed=board.intersect(crop);
    const turn=(degrees:number)=>{const a=leg.translate([0,2,-axisZ]),b=a.rotate([degrees,0,0]),c=b.translate([0,-2,axisZ]);a.delete();b.delete();return c;};
    const before=turn(angle-2),seated=turn(angle),past=turn(angle+2),blocked=fixed.intersect(past);
    try{expect(fixed.minGap(before,1)).toBeGreaterThan(.03);expect(fixed.minGap(seated,1)).toBeLessThan(.001);expect(blocked.volume()).toBeGreaterThan(.5);}finally{[crop,fixed,before,seated,past,blocked].forEach(m=>m.delete());}
   }
   for(let degrees=0;degrees<=angle;degrees+=2){const a=leg.translate([0,2,-axisZ]),b=a.rotate([degrees,0,0]),m=b.translate([0,-2,axisZ]),collision=board.intersect(m);try{expect(collision.volume()).toBeLessThan(.001);}finally{[a,b,m,collision].forEach(s=>s.delete());}}
   }finally{leg.delete();board.delete();}
  }
 });
 it('keeps the folded leg clear and stops it at its specified opening angle',()=>{
  const state=defaultDisplayFrame();state.stand=true;
  const r=buildDisplayFrame(state,'stop-test',runtime),board=solid(r.backing),leg=solid(r.standParts[0]);
  const axisY=-2,axisZ=-state.depth*.28;
  const rotated=(angle:number)=>{const origin=leg.translate([0,-axisY,-axisZ]),turned=origin.rotate([angle,0,0]),result=turned.translate([0,axisY,axisZ]);origin.delete();turned.delete();return result;};
  try{for(const angle of [0,state.standAngle-1,state.standAngle]){const moved=rotated(angle),overlap=board.intersect(moved);try{expect(overlap.volume()).toBeLessThan(.001);}finally{moved.delete();overlap.delete();}}
   const moved=rotated(state.standAngle+2),overlap=board.intersect(moved);try{expect(overlap.volume()).toBeGreaterThan(1);}finally{moved.delete();overlap.delete();}
  }finally{board.delete();leg.delete();}
 });
 it('keeps the 25 and 40 degree stop limits functional and previews the opened leg',()=>{
  for(const angle of [25,40]){
   const state=defaultDisplayFrame();state.stand=true;state.standAngle=angle;
   const r=buildDisplayFrame(state,`stop-${angle}`,runtime),board=solid(r.backing),leg=solid(r.standParts[0]),axisZ=-state.depth*.28;
   const opened=(degrees:number)=>{const a=leg.translate([0,2,-axisZ]),b=a.rotate([degrees,0,0]),c=b.translate([0,-2,axisZ]);a.delete();b.delete();return c;};
   const at=opened(angle),beyond=opened(angle+2),clear=board.intersect(at),blocked=board.intersect(beyond);
   try{expect(clear.volume()).toBeLessThan(.001);expect(blocked.volume()).toBeGreaterThan(1);}finally{[board,leg,at,beyond,clear,blocked].forEach(m=>m.delete());}
   state.standOpen=true;const preview=buildDisplayFrame(state,`open-${angle}`,runtime);expect(preview.standParts[0].depth).toBeLessThan(r.standParts[0].depth);
  }
 });
 it('omits the acrylic object and groove when the cover is disabled',()=>{const state=defaultDisplayFrame(),withCover=buildDisplayFrame(state,'with-cover',runtime);state.acrylic=false;const plain=buildDisplayFrame(state,'no-cover',runtime);expect(plain.acrylic).toBeUndefined();expect(plain.shape.groupedShapes!.some(c=>c.name.startsWith('Acrylic'))).toBe(false);expect(plain.kit.dimensions.height).toBeLessThan(withCover.kit.dimensions.height);});
 it('serializes native contents and exports print plates and registered cut files',async()=>{
  const state=defaultDisplayFrame(),r=buildDisplayFrame(state,'export-frame',runtime);
  const archive=await exportLylProject({projectId:'display-test',projectName:'Display Frame test',createdAt:1,modifiedAt:2,shapes:[r.shape],history:[],historyIndex:0,assets:[],snapGrid:1,placementElevation:0,workspace:DEFAULT_WORKPLANE_WORKSPACE} as Parameters<typeof exportLylProject>[0]);
  const restored=(await importLylProject(archive)).shapes[0];expect(restored.displayFrame).toEqual(r.shape.displayFrame);expect(restored.groupedShapes).toHaveLength(r.shape.groupedShapes!.length);
  expect(workplaneShapesEqual(r.shape,{...r.shape,displayFrame:{...state,stand:true}})).toBe(false);
  const files=unzipSync(await displayFrameArchive(state,r));expect(files['frame-plate-1.3mf']).toBeDefined();expect(files['corner-fit-test.3mf']).toBeDefined();expect(strFromU8(files['acrylic-cover.svg'])).toContain('width="128mm"');expect(strFromU8(files['backing-board.dxf'])).toContain('$INSUNITS');
 });
});
