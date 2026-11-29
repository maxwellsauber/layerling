import {it,expect} from 'vitest';
import manifoldModule,{type Manifold} from 'manifold-3d';
import {outwardCornerPrototype} from '@/lib/terrain/frameCornerPrototype';
import {exportMeshesToStl} from '@/lib/stlExport';
import {exportMeshesTo3mfAsync} from '@/lib/threemfExport';
import {mkdirSync,writeFileSync} from 'node:fs';
import {zipSync,strToU8} from 'fflate';
it('validates the outward snap corner and optionally exports a manufacturing coupon',async()=>{
 const m=await manifoldModule();m.setup();const kit=outwardCornerPrototype(m);
 const all=[...kit.rails,...kit.clips,...kit.printRails,...kit.printClips,kit.gauge];
 try{
  for(const s of all){expect(s.status()).toBe('NoError');expect(s.volume()).toBeGreaterThan(0);const pieces=s.decompose();try{expect(pieces.map(p=>p.volume()),`part ${all.indexOf(s)}`).toHaveLength(1);}finally{pieces.forEach(p=>p.delete());}}
  for(const clip of kit.clips)for(const rail of kit.rails){const overlap=rail.intersect(clip);try{expect(overlap.volume()).toBeLessThan(1e-4);}finally{overlap.delete();}}
  const overlap=kit.rails[0].intersect(kit.rails[1]);try{expect(overlap.volume()).toBeLessThan(1e-4);}finally{overlap.delete();}
  for(const s of [...kit.printRails,...kit.printClips])expect(s.boundingBox().min[2]).toBeCloseTo(0,5);
  // The hooks must have positive engagement with the mouth during withdrawal,
  // while the assembled clips above have clearance in every pocket.
  for(const clip of kit.clips){const moving=clip.translate([0,0,-1]),railUnion=m.Manifold.union(kit.rails),caught=moving.intersect(railUnion);try{expect(caught.volume()).toBeGreaterThan(.1);}finally{moving.delete();railUnion.delete();caught.delete();}}
  const dir=process.env.FRAME_CORNER_OUTPUT;if(!dir)return;
  mkdirSync(dir,{recursive:true});
  const mesh=(s:Manifold,name:string,color='#966746')=>{const data=s.getMesh();const vertices:[number,number,number][]=[],faces:[number,number,number][]=[];for(let i=0;i<data.vertProperties.length;i+=data.numProp)vertices.push([data.vertProperties[i],data.vertProperties[i+2],-data.vertProperties[i+1]]);for(let i=0;i<data.triVerts.length;i+=3)faces.push([data.triVerts[i],data.triVerts[i+1],data.triVerts[i+2]]);return {vertices,faces,name,color};};
  const parts=[...kit.printRails.map((s,i)=>({s,name:`Rail-${i===0?'A':'B'}-front-face-down`,color:'#966746'})),...kit.printClips.map((s,i)=>({s,name:`Clip-${i+1}-${['easy','standard','firm'][i]}`,color:'#258fbd'})),{s:kit.gauge,name:'3mm-panel-fit-gauge',color:'#2eb48c'}];
  const files:Record<string,Uint8Array>={},plate=[];
  for(const [i,part] of parts.entries()){
   files[part.name+'.stl']=new Uint8Array(exportMeshesToStl([mesh(part.s,part.name)]));
   const position=i===0?[0,0,0]:i===1?[75,0,0]:i<5?[(i-2)*48,75,0]:[0,125,0];
   const placed=part.s.translate(position as [number,number,number]);try{plate.push(mesh(placed,part.name,part.color));}finally{placed.delete();}
  }
  files['PRINT-THIS-corner-test.3mf']=await exportMeshesTo3mfAsync(plate,{title:'Hidden outward snap frame corner test'});
  files['PRINT-THIS-corner-test.stl']=new Uint8Array(exportMeshesToStl(plate));
  const assembled=[...kit.rails.map((s,i)=>mesh(s,`Rail ${i+1}`)),mesh(kit.clips[1],'Standard clip','#258fbd')];
  files['ASSEMBLY-REFERENCE-do-not-print.3mf']=await exportMeshesTo3mfAsync(assembled,{title:'Corner assembly reference'});
  files['READ-ME.txt']=strToU8(`HIDDEN OUTWARD SNAP CORNER TEST\n\nOpen PRINT-THIS-corner-test.3mf. Six separate parts, already on the bed: two 65 mm rail sections, three clips, one 3 mm panel gauge. The STL plate is the same layout without names.\n\nRails: front face DOWN as supplied, 0.2 mm layers, 4 walls, normal top/bottom layers. Supports OFF initially. Grooves are 3.4 mm for a 3 mm map rim and acrylic. Rear connector pockets face up; only the 0.8 mm retaining shoulders require tiny bridges. Do not support-fill the pockets.\nClips: print flat as supplied, ideally PETG, 0.2 mm layers, 4 walls. For single-material trials PLA can establish fit, but PETG is preferred for repeated flexing. Separate clip STLs let you print them in another material.\n\nClip markings: 1 tally = easy (0.4 mm body clearance); 2 = standard (0.3 mm); 3 = firm (0.2 mm). Start with EASY. Do not force the firm clip. These are distinct test fits, not certified load ratings.\n\nAssembly: align the two mitred rails using the two rigid diamond keys. Insert the L-shaped connector from the rear, with the ramped hooks entering first and tally marks toward the front. Press its central roots evenly until all hooks seat behind their shoulders. The rails should sit flush. The clip remains behind the frame face and outer edges. Check the separate assembly-reference file if needed.\n\nRelease: through the rear opening, squeeze each pair of free arms inward to release its hooks, then lift that leg out; repeat for the other leg. Do not pry on the mitre. The broad open areas inside the arms clear the pocket floor and minor bridge scars. Remove only loose strings or blobs; do not file away the retaining shoulders.\n\nUse the 3 mm gauge in both panel grooves. Check joint pull-apart resistance, front/edge flushness, visible whitening, and repeated assembly. This is a physical prototype: print and evaluate before generating full frames or hanging a finished map. The installed generator is unchanged.\n`);
  for(const [name,bytes]of Object.entries(files))writeFileSync(dir+'/'+name,bytes);
  writeFileSync(dir+'/Hidden-Outward-Snap-Corner-Test.zip',zipSync(files));
 }finally{for(const s of all)s.delete();}
},15000);
