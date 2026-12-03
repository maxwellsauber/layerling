// @vitest-environment jsdom
import {beforeAll,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {defaultShadowbox,defaultShadowboxInsert} from '@/lib/shadowbox/model';
import {buildShadowbox} from '@/lib/shadowbox/geometry';
import {meshForShape} from '@/lib/editorMeshCore';
import type {WorkplaneShape} from '@/types/layerling';
let r:ManifoldToplevel;
beforeAll(async()=>{r=await manifoldModule();r.setup();});
const base=()=>({...defaultShadowbox(),preset:'rounded-rectangle' as const});
function solid(p:WorkplaneShape){const m=meshForShape(p),input=new r.Mesh({numProp:3,vertProperties:new Float32Array(m.vertices.flat()),triVerts:new Uint32Array(m.faces.flat())});input.merge();return new r.Manifold(input);}
function check(state:Parameters<typeof buildShadowbox>[0]){const made=buildShadowbox(state,'upgrade',r),parts=[...made.parts,...made.acrylic].map(solid);try{for(const p of parts){expect(p.status()).toBe('NoError');expect(p.volume()).toBeGreaterThan(0);}for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++){const overlap=parts[i].intersect(parts[j]);try{expect(overlap.volume(),`${made.parts[i]?.name}/${made.parts[j]?.name}`).toBeLessThan(.03);}finally{overlap.delete();}}}finally{parts.forEach(p=>p.delete());}return made;}
it('seats a thick-wall front flush with a seating rim',()=>{const made=check({...base(),wall:6,bezelThickness:6,topLip:1.2,depth:40});const front=solid(made.parts[1]);try{expect(front.boundingBox().max[1]).toBeCloseTo(40,3);}finally{front.delete();}});
it('moves native bumps and receiving dimples together',()=>{const state=base();const made=check({...state,front:{...state.front,positions:[10,35,60,85]}});expect(made.counts.front).toBe(4);});
it('moves the rear notch to different perimeter edges',()=>{for(const notchPosition of [10,40,70])check({...base(),handle:'notch',notchPosition});});
it('moves a blind keyhole without opening its display skin',()=>check({...base(),hanger:true,hangerPlacement:'manual',hangerX:10,hangerY:15}));
for(const mode of ['acrylic','pattern'] as const)it(`builds a retained rear ${mode} insert`,()=>{const made=check({...base(),linkedFits:false,rearInsert:{...defaultShadowboxInsert(),mode,acrylicBehind:mode==='pattern'}});expect(made.acrylic).toHaveLength(2);expect(made.parts.some(p=>p.name==='Rear insert snap retainer')).toBe(true);});
it('supports through-back mounting and offset bosses with native screws',()=>{for(const offset of [0,5])check({...base(),mounts:[{id:'one',x:0,y:0,offset,diameter:12,screwDiameter:6,pitch:1.5}]});});
it('reuses the folding easel with reinforced pins',()=>{const made=check({...base(),stand:true,standAngle:30});expect(made.parts.filter(p=>p.name.includes('hinge pin'))).toHaveLength(2);});
for(const pattern of ['honeycomb','circles','diamonds','triangles'] as const)it(`supports a heart-shaped ${pattern} back`,()=>check({...defaultShadowbox(),linkedFits:false,rearInsert:{...defaultShadowboxInsert(),mode:'pattern',pattern}}));
it('rejects mounts or a keyhole in the rear window',()=>{const s={...base(),linkedFits:false,rearInsert:{...defaultShadowboxInsert(),mode:'acrylic' as const}};expect(()=>buildShadowbox({...s,mounts:[{id:'bad',x:0,y:0,offset:0,diameter:12,screwDiameter:6,pitch:1.5}]},'bad',r)).toThrow(/solid backing/);expect(()=>buildShadowbox({...s,hanger:true,hangerPlacement:'manual',hangerX:0,hangerY:0},'bad',r)).toThrow(/solid backing/);});
it('keeps textured backing smooth beneath a mounting point',()=>check({...base(),rearTexture:{enabled:true,pattern:'grooves',spacing:6,depth:.3,width:.5,angle:0,seed:1,direction:'inward'},mounts:[{id:'textured',x:0,y:0,offset:4,diameter:12,screwDiameter:6,pitch:1.5}]}));
it('reuses unchanged textured surfaces when moving a blind hanger',()=>{
 const state={...base(),hanger:true,hangerPlacement:'manual' as const,hangerX:0,hangerY:15,wallTexture:{enabled:true,pattern:'knurl' as const,spacing:6,depth:.3,width:.5,angle:0,seed:7165,direction:'inward' as const}};
 const start=performance.now(),first=buildShadowbox(state,'cached',r),cold=performance.now()-start;
 const next=performance.now(),second=buildShadowbox({...state,hangerX:10},'cached',r),warm=performance.now()-next;
 expect(second.parts[0].importedMesh).toEqual(first.parts[0].importedMesh);expect(second.parts[2].importedMesh).not.toEqual(first.parts[2].importedMesh);
 console.info(`Shadowbox unchanged-wall regeneration: ${cold.toFixed(0)} ms initial, ${warm.toFixed(0)} ms cached.`);
},30_000);
it('exports rear insert retainers as printed parts and acrylic as separate cuts',async()=>{
 const {shadowboxArchive}=await import('@/lib/shadowbox/exports'),{unzipSync,strFromU8}=await import('fflate');
 const state={...base(),linkedFits:false,rearInsert:{...defaultShadowboxInsert(),mode:'pattern' as const,acrylicBehind:true}},made=buildShadowbox(state,'kit',r),files=unzipSync(await shadowboxArchive(state,made)),manifest=JSON.parse(strFromU8(files['manifest.json']));
 expect(manifest.acrylic.quantity).toBe(2);expect(files['acrylic-2.svg']).toBeDefined();expect(manifest.printed.map((p:{name:string})=>p.name)).toContain('Rear insert snap retainer');expect(manifest.printed.some((p:{name:string})=>p.name.includes('Acrylic'))).toBe(false);
 const project=unzipSync(files['Shadowbox-H2D.3mf']);expect(strFromU8(project['Metadata/model_settings.config'])).toContain('Patterned rear insert');expect(strFromU8(files['START-HERE.txt'])).toContain('flat face down');
},30_000);
for(const wall of [3,6])it(`seats an on-top rim against its body with ${wall} mm walls`,()=>{
 const state={...base(),frontSeating:'on-top' as const,wall,bezelThickness:wall+.6,depth:45},made=check(state),body=solid(made.parts[0]),front=solid(made.parts[1]);
 const zUp=front.rotate([90,0,0]),section=zUp.slice(state.depth+.01);
 try{expect(front.boundingBox().max[1]).toBeCloseTo(state.depth+state.bezelThickness,3);expect(section.bounds().max[0]-section.bounds().min[0]).toBeCloseTo(state.width,2);const original=front.volume(),probe=front.translate([0,-.3,0]),penetration=body.intersect(probe);try{expect(original).toBeGreaterThan(0);expect(penetration.volume()).toBeGreaterThan(1);}finally{probe.delete();penetration.delete();}}finally{section.delete();zUp.delete();body.delete();front.delete();}
});
it('keeps a decorated heart on-top rim seated without intersections',()=>check({...defaultShadowbox(),frontSeating:'on-top',style:'rounded'}),30_000);
it('applies shared mount attributes to every generated boss and screw',()=>{
 const state={...base(),mountSettings:{offset:5,diameter:14,screwDiameter:5,pitch:1.2},mounts:[{id:'left',x:-18,y:0,offset:0,diameter:12,screwDiameter:6,pitch:1.5},{id:'right',x:18,y:0,offset:2,diameter:15,screwDiameter:7,pitch:1.5}]},made=check(state);
 expect(made.shape.shadowbox!.mounts!.map(m=>[m.offset,m.diameter,m.screwDiameter,m.pitch])).toEqual([[5,14,5,1.2],[5,14,5,1.2]]);expect(made.shape.shadowbox!.mounts!.map(m=>m.x)).toEqual([-18,18]);
});

for(const mode of ['screws','recess','both'] as const)it(`mounts a copied object using ${mode}`,async()=>{
 const {copyMountObject}=await import('@/lib/shadowbox/mountObject');
 const source=copyMountObject({id:'bracelet',name:'Bracelet holder',kind:'box',color:'#aabbcc',x:20,z:30,elevation:0,width:40,depth:30,height:12,size:40,rotation:0});
 const state={...base(),mountObject:{source,x:5,y:7,rotation:15,mode,pocketDepth:.6,pocketClearance:.2,engagement:5},mounts:[{id:'a',x:-8,y:0,offset:0,diameter:12,screwDiameter:6,pitch:1.5},{id:'b',x:8,y:0,offset:0,diameter:12,screwDiameter:6,pitch:1.5}]};
 const made=check(state),object=made.parts.find(p=>p.name==='Bracelet holder')!;expect(object).toBeDefined();
 const screws=made.parts.filter(p=>p.name.startsWith('Printed screw'));expect(screws).toHaveLength(mode==='recess'?0:2);expect(screws.every(p=>(p.elevation??0)<-state.backThickness)).toBe(true);
 expect(made.printParts.some(p=>p.name==='Bracelet holder')).toBe(true);
});
it('rejects screw positions outside the object or with insufficient depth',async()=>{
 const {copyMountObject}=await import('@/lib/shadowbox/mountObject');const source=copyMountObject({id:'thin',name:'Thin object',kind:'box',color:'#aaa',x:0,z:0,width:30,depth:30,height:3,size:30,rotation:0});
 const state={...base(),mountObject:{source,x:0,y:0,rotation:0,mode:'screws' as const,pocketDepth:.6,pocketClearance:.2,engagement:5},mounts:[{id:'a',x:0,y:0,offset:0,diameter:12,screwDiameter:6,pitch:1.5}]};expect(()=>buildShadowbox(state,'thin',r)).toThrow(/inside the object/);
});
it('combines rear screws, locating recess, blind hanger and easel',async()=>{
 const {copyMountObject}=await import('@/lib/shadowbox/mountObject');const source=copyMountObject({id:'combined',name:'Holder',kind:'box',color:'#aabbcc',x:0,z:0,width:40,depth:40,height:12,size:40,rotation:0});
 const state={...base(),stand:true,standAngle:30,hanger:true,hangerPlacement:'manual' as const,hangerX:0,hangerY:12,mountObject:{source,x:0,y:0,rotation:0,mode:'both' as const,pocketDepth:.8,pocketClearance:.2,engagement:5},mounts:[{id:'one',x:0,y:-10,offset:0,diameter:12,screwDiameter:6,pitch:1.5}]};
 const made=check(state);expect(made.shape.shadowbox!.backThickness).toBeGreaterThanOrEqual(4.8);
});
it('constrains preview points to real outlines and away from internal holes',async()=>{
 const {mountPointFits,constrainMountPoint}=await import('@/lib/shadowbox/mountPlacement');const loops=[[[-20,-20],[20,-20],[20,20],[-20,20]],[[-4,-4],[-4,4],[4,4],[4,-4]]];expect(mountPointFits(loops,0,0,3)).toBe(false);expect(mountPointFits(loops,19,0,3)).toBe(false);const point=constrainMountPoint(loops,0,0,3)!;expect(point).not.toBeNull();expect(mountPointFits(loops,...point,3)).toBe(true);
});
it('exports the modified mounting object with its rear screws',async()=>{
 const {copyMountObject}=await import('@/lib/shadowbox/mountObject'),{shadowboxArchive}=await import('@/lib/shadowbox/exports'),{unzipSync,strFromU8}=await import('fflate');const source=copyMountObject({id:'kit',name:'Modified holder',kind:'box',color:'#aabbcc',x:0,z:0,width:30,depth:30,height:12,size:30,rotation:0});
 const state={...base(),mountObject:{source,x:0,y:0,rotation:0,mode:'screws' as const,pocketDepth:.6,pocketClearance:.2,engagement:5},mounts:[{id:'one',x:0,y:0,offset:0,diameter:12,screwDiameter:6,pitch:1.5}]},made=buildShadowbox(state,'object-kit',r),files=unzipSync(await shadowboxArchive(state,made));expect(Object.keys(files).some(p=>p.includes('Modified-holder.stl'))).toBe(true);expect(strFromU8(files['START-HERE.txt'])).toContain('Print that modified object');
});
it('cuts a true clearance hole through the backing for manual mounting',()=>{
 const state={...base(),mounts:[{id:'one',x:0,y:0,offset:0,diameter:12,screwDiameter:6,pitch:1.5}]},made=buildShadowbox(state,'through',r),rear=solid(made.parts[2]),cylinder=r.Manifold.cylinder(state.backThickness+1,3.1,3.1,32),up=cylinder.rotate([-90,0,0]),probe=up.translate([0,-state.backThickness-.5,0]),overlap=rear.intersect(probe);
 try{expect(overlap.volume()).toBeLessThan(.01);}finally{overlap.delete();probe.delete();up.delete();cylinder.delete();rear.delete();}
});
it('keeps object regeneration keys compact without embedding a second mesh copy',async()=>{
 const {copyMountObject}=await import('@/lib/shadowbox/mountObject'),{shadowboxKey}=await import('@/lib/shadowbox/model');const source=copyMountObject({id:'key',name:'Holder',kind:'box',color:'#aabbcc',x:0,z:0,width:30,depth:30,height:12,size:30,rotation:0}),state={...base(),mountObject:{source,x:0,y:0,rotation:0,mode:'recess' as const,pocketDepth:.6,pocketClearance:.2,engagement:5}};
 const key=shadowboxKey(state);expect(key).not.toContain('"positions"');expect(shadowboxKey({...state,mountObject:{...state.mountObject,x:1}})).not.toBe(key);
});
it('prints a flat backing and separate side-loading hinge brackets',()=>{
 const state={...base(),stand:true,standAngle:30},made=check(state),back=solid(made.parts[2]),brackets=made.parts.filter(p=>p.name.startsWith('Easel slide-in bracket'));
 expect(brackets).toHaveLength(2);expect(made.printParts.filter(p=>p.name.startsWith('Easel slide-in bracket'))).toHaveLength(2);
 try{expect(back.boundingBox().min[1]).toBeCloseTo(-made.shape.shadowbox!.backThickness,3);}finally{back.delete();}
});
it('opens outward and meets its mechanical stop after the selected angle',()=>{
 const state={...base(),stand:true,standAngle:30},closed=buildShadowbox(state,'stop',r),open=buildShadowbox({...state,standOpen:true},'stop',r),leg=solid(closed.parts.find(p=>p.name==='Folding easel leg')!),posed=solid(open.parts.find(p=>p.name==='Folding easel leg')!),brackets=closed.parts.filter(p=>p.name.startsWith('Easel slide-in bracket')).map(solid),back=closed.shape.shadowbox!.backThickness,axisY=-back-8.1,axisZ=-state.height*.28;
 try{expect(posed.boundingBox().min[1]).toBeLessThan(leg.boundingBox().min[1]-5);for(const angle of [0,15,30,32]){const moved=leg.translate([0,-axisY,-axisZ]),rotated=moved.rotate([angle,0,0]),placed=rotated.translate([0,axisY,axisZ]);let overlap=0;try{for(const bracket of brackets){const hit=bracket.intersect(placed);overlap+=hit.volume();hit.delete();}if(angle<=30)expect(overlap).toBeLessThan(.03);else expect(overlap).toBeGreaterThan(1);}finally{moved.delete();rotated.delete();placed.delete();}}}finally{leg.delete();posed.delete();brackets.forEach(p=>p.delete());}
});
it('drops brackets into local pockets, slides them inward and captures them after pinning',()=>{
 const state={...base(),stand:true,standAngle:30},made=buildShadowbox(state,'slide',r),board=solid(made.parts[2]),leg=solid(made.parts.find(p=>p.name==='Folding easel leg')!),brackets=made.parts.filter(p=>p.name.startsWith('Easel slide-in bracket')).map(solid);
 try{for(const [i,bracket]of brackets.entries()){
  const direction=i===0?-1:1;
  // Reverse of assembly: slide out 10 mm, then lift away from the backing.
  for(const distance of [0,2,5,8,10]){const moved=bracket.translate([direction*distance,0,0]),collision=board.intersect(moved);try{expect(collision.volume()).toBeLessThan(.03);}finally{collision.delete();moved.delete();}}
  for(const lift of [0,.5,1,2,4,10]){const moved=bracket.translate([direction*10,-lift,0]),collision=board.intersect(moved);try{expect(collision.volume()).toBeLessThan(.03);}finally{collision.delete();moved.delete();}}
  const inward=bracket.translate([-direction,0,0]),stop=board.intersect(inward),outward=bracket.translate([direction,0,0]),locked=leg.intersect(outward),lifted=bracket.translate([0,-1,0]),retained=board.intersect(lifted);
  try{expect(stop.volume()).toBeGreaterThan(1);expect(locked.volume()).toBeGreaterThan(1);expect(retained.volume()).toBeGreaterThan(1);}finally{inward.delete();stop.delete();outward.delete();locked.delete();lifted.delete();retained.delete();}
 }}finally{board.delete();leg.delete();brackets.forEach(p=>p.delete());}
});
it('keeps the drop-in pockets away from the backing perimeter',()=>{
 const state={...base(),stand:true,standAngle:30},made=buildShadowbox(state,'local',r),blank=buildShadowbox({...state,stand:false,backThickness:made.shape.shadowbox!.backThickness},'blank',r),board=solid(made.parts[2]),uncut=solid(blank.parts[2]),removed=uncut.subtract(board);
 try{const bounds=removed.boundingBox();expect(removed.volume()).toBeGreaterThan(100);expect(bounds.min[0]).toBeGreaterThan(-state.width/2+5);expect(bounds.max[0]).toBeLessThan(state.width/2-5);}finally{removed.delete();uncut.delete();board.delete();}
});
it('exports the smooth concave on-top rim as closed STL solids',async()=>{
 const {exportMeshesToStl}=await import('@/lib/stlExport'),{importedShapeFromStl}=await import('@/lib/stlImport');const made=buildShadowbox({...defaultShadowbox(),frontSeating:'on-top',style:'rounded'},'smooth-stl',r);
 for(const part of made.printParts.slice(0,2)){const buffer=exportMeshesToStl([meshForShape(part)]),read=importedShapeFromStl('smooth.stl',buffer),mesh=solid(read);try{expect(mesh.status()).toBe('NoError');expect(mesh.volume()).toBeGreaterThan(1);const pieces=mesh.decompose();expect(pieces).toHaveLength(1);pieces.forEach(p=>p.delete());}finally{mesh.delete();}}
},30_000);
it('keeps a broad bearing shoulder and bevels the acute tongue tips',()=>{
 const made=buildShadowbox({...base(),stand:true,standAngle:30},'bevel',r),back=made.shape.shadowbox!.backThickness;
 for(const part of made.parts.filter(p=>p.name.startsWith('Easel slide-in bracket'))){const bracket=solid(part),up=bracket.rotate([90,0,0]),shoulder=up.slice(-back-.5),face=up.slice(-back-.01),tongue=up.slice(-back+1),tip=up.slice(-back+1.99);try{const a=shoulder.bounds(),b=tongue.bounds();expect(shoulder.area()).toBeGreaterThan(10);expect(a.max[1]-a.min[1]).toBeCloseTo(11,2);const contact=face.bounds();expect(contact.max[1]-contact.min[1]).toBeCloseTo(11.98,2);expect(b.max[1]-b.min[1]).toBeCloseTo(6+4*1.2/2.2,2);const edge=tip.bounds();expect(edge.max[1]-edge.min[1]).toBeLessThan(9.5);expect(edge.max[1]-edge.min[1]).toBeGreaterThan(9.2);}finally{shoulder.delete();face.delete();tongue.delete();tip.delete();up.delete();bracket.delete();}}
});
for(const angle of [25,40])it(`keeps the chamfered bracket stop at ${angle} degrees`,()=>{
 const state={...base(),stand:true,standAngle:angle},made=buildShadowbox(state,'angle',r),leg=solid(made.parts.find(p=>p.name==='Folding easel leg')!),brackets=made.parts.filter(p=>p.name.startsWith('Easel slide-in bracket')).map(solid),axisY=-made.shape.shadowbox!.backThickness-8.1,axisZ=-state.height*.28;
 try{for(const turn of [angle,angle+2]){const origin=leg.translate([0,-axisY,-axisZ]),rotated=origin.rotate([turn,0,0]),posed=rotated.translate([0,axisY,axisZ]);let volume=0;try{for(const bracket of brackets){const hit=bracket.intersect(posed);volume+=hit.volume();hit.delete();}if(turn===angle)expect(volume).toBeLessThan(.03);else expect(volume).toBeGreaterThan(1);}finally{origin.delete();rotated.delete();posed.delete();}}}finally{leg.delete();brackets.forEach(p=>p.delete());}
});
