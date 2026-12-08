import {buildSideDrive} from './sideDrive';
import {restoreGroupedChildren} from '@/lib/editorBooleans';
import {mountObjectSolid} from '@/lib/shadowbox/mountObject';
import {positionsShape,bundle} from '@/lib/terrain/manufacturing';
import {loadTextFonts} from '@/lib/textFonts';
import type {WorkplaneShape} from '@/types/layerling';
import type {ManifoldToplevel} from 'manifold-3d';
import {buildPlanetary} from './geometry';
import {defaultPlanetary,type PlanetaryState} from './model';
import {meshForShape} from '@/lib/editorMeshCore';
import {exportMeshesTo3mfAsync} from '@/lib/threemfExport';
import {zipSync,strToU8} from 'fflate';
export type CalibrationParameter='normalGap'|'helix'|'firstLayerRelief'|'axialAllowance';
export function planetaryCoupons(base:PlanetaryState,parameter:CalibrationParameter,from:number,to:number,step:number,r?:ManifoldToplevel){
 if(!['normalGap','helix','firstLayerRelief','axialAllowance'].includes(parameter))throw Error('Unsupported calibration parameter.');
 if(!Number.isFinite(step)||step<=0||to<from||!Number.isFinite(from)||!Number.isFinite(to)||Math.floor((to-from)/step)+1>8)throw Error('Choose a positive step and at most eight coupons.');
 const coupons=[];
 for(let value=from;value<=to+1e-8;value+=step){
  const n=Number(value.toFixed(4)),state={...defaultPlanetary(),height:8,diameter:44,opening:0,center:'solid' as const,planets:3,rim:2,profile:base.profile,pressureAngle:base.pressureAngle,axialAllowance:base.axialAllowance,normalGap:base.normalGap,helix:base.helix,firstLayerRelief:base.firstLayerRelief,edgeRelief:base.edgeRelief,[parameter]:n};
  const shape=buildPlanetary(state,`coupon-${coupons.length+1}`,r);shape.name=`${parameter} ${n}`;
  if(r){
   const tag:WorkplaneShape={id:'coupon-tag',name:'Calibration tag',kind:'box',width:18,depth:6,height:1.2,size:18,x:0,z:23.3,elevation:0,rotation:0,color:'#8b68bd'};
   const label:WorkplaneShape={id:'coupon-value',name:'Value',kind:'text',text:`${parameter==='normalGap'?'G':parameter==='helix'?'H':parameter==='axialAllowance'?'A':'F'} ${n}`,font:'Sans',width:15,depth:2.5,height:.6,size:15,x:0,z:23.3,elevation:1.1,rotation:0,color:'#8b68bd'};
   const parts=shape.groupedShapes!,ring=mountObjectSolid(parts[1],r),tab=mountObjectSolid(tag,r),text=mountObjectSolid(label,r),base=ring.add(tab),joined=base.add(text);
   try{
    const mesh=joined.getMesh(),positions=Array.from(mesh.triVerts).flatMap(i=>Array.from(mesh.vertProperties.slice(i*mesh.numProp,i*mesh.numProp+3)));
    parts[1]=positionsShape(positions,parts[1].id,parts[1].name,parts[1].color);Object.assign(shape,bundle(parts,shape.id,shape.name));shape.planetaryAxis=[-shape.x,-shape.z];
   }finally{ring.delete();tab.delete();text.delete();base.delete();joined.delete();}
  }
  coupons.push({value:n,state,shape});
 }
 return coupons;
}
/** One assembly per coupon; components retain their calibration value in slicer names. */
export async function planetaryCalibrationArchive(base:PlanetaryState,parameter:CalibrationParameter,from:number,to:number,step:number,runtime?:ManifoldToplevel){
 const {getManifoldRuntime}=await import("@/lib/editorMeshCore");await loadTextFonts();
 const coupons=planetaryCoupons(base,parameter,from,to,step,runtime??await getManifoldRuntime()),files:Record<string,Uint8Array>={};
 const layout:Parameters<typeof exportMeshesTo3mfAsync>[0][number][]=[];
 for(const [i,c]of coupons.entries()){
  for(const part of c.shape.groupedShapes!){const mesh=meshForShape(part),x=(i%3)*60,z=Math.floor(i/3)*64;layout.push({...mesh,vertices:mesh.vertices.map(v=>[v[0]+x,v[1],v[2]+z]),name:`${i+1}: ${parameter}=${c.value}: ${part.name}`,color:part.color,assemblyGroup:`Coupon ${i+1}: ${parameter}=${c.value}`});}
  files[`${i+1}-${parameter}-${c.value}.3mf`]=await exportMeshesTo3mfAsync(c.shape.groupedShapes!.map(p=>({...meshForShape(p),name:`${parameter}=${c.value}: ${p.name}`,color:p.color})),{assembly:true});
 }
 files['Calibration-plate.3mf']=await exportMeshesTo3mfAsync(layout,{title:'Planetary calibration coupons'});
 files['settings.json']=strToU8(JSON.stringify(coupons.map(({value,state})=>({value,state})),null,2));
 files['RESULTS.csv']=strToU8('coupon,parameter,value,printer,material,nozzle,layer_height,release,starting_resistance,spin_seconds,noise,wobble,retention,axial_play_mm,notes\n'+coupons.map((c,i)=>`${i+1},${parameter},${c.value},,,,,,,,,,,,`).join('\n'));
 files['READ-ME.txt']=strToU8('Actual captive miniature planetary coupons, 44 mm diameter, 3 planets, solid sun. Print numbered files separately or use Calibration-plate.3mf. Each outer ring has an attached raised value tag away from its gear teeth. G = pair normal gap (mm), H = helix angle (degrees), F = first-layer radial relief (mm), A = added total axial design allowance (mm), implemented with helix-projected flank compensation. A also increases rotational backlash; it is not measured free play or an escape proof. Record physical results in RESULTS.csv. These are uncalibrated starting values, not spin-time predictions. All geometry is supplied in its printing pose.');
 return zipSync(files);
}

/** Native specimens inserted through the same project/history path as examples. */
export async function planetaryCalibrationProject(base:PlanetaryState,parameter:CalibrationParameter,from:number,to:number,step:number,runtime?:ManifoldToplevel){
 const {getManifoldRuntime}=await import('@/lib/editorMeshCore');await loadTextFonts();
 const coupons=planetaryCoupons(base,parameter,from,to,step,runtime??await getManifoldRuntime());
 const shapes=coupons.map(({shape},i)=>({...shape,x:shape.x+(i%3)*60,z:shape.z+Math.floor(i/3)*64}));
 const {exportLylProject}=await import('@/lib/lylProject'),{editorHistoryEntry}=await import('@/lib/editorHistory'),{DEFAULT_WORKPLANE_WORKSPACE,DEFAULT_SNAP_GRID}=await import('@/lib/workplaneSettings');
 return exportLylProject({projectId:'planetary-calibration',projectName:'Planetary calibration specimens',description:'Native labeled calibration coupons. Each coupon stays bundled to preserve tooth clearance. Raised tags are manufacturing geometry; regenerating a coupon from its recipe replaces the tag. Record physical results separately; sampled interference is not measured free play.',createdAt:Date.now(),modifiedAt:Date.now(),shapes,history:[editorHistoryEntry(shapes,shapes.map(s=>s.id),[])],historyIndex:0,assets:[],workspace:DEFAULT_WORKPLANE_WORKSPACE,snapGrid:DEFAULT_SNAP_GRID,placementElevation:0});
}

/** Actual manual input parts, with no full base or planetary reprint. */
export function sideDriveFitCoupons(state:import('./sideDriveModel').SideDriveState,r:ManifoldToplevel){
 if(state.motor||state.support!=='printed')throw Error('Input fit coupons currently require a hand crank with printed bushings.');
 const keep=new Set(['shaft','lower-bushing','arm','arm-nut','grip','grip-cap']);
 return [.15,.25,.35].map((clearance,i)=>{
  const source=buildSideDrive({...state,layout:'print',clearance},r,`input-fit-${i}`);
  const selected=restoreGroupedChildren(source).filter(p=>keep.has(p.sideDriveRole??''));
  let x=0,z=0,row=0;
  const parts=selected.map(p=>{
   if(x&&x+p.width>110){x=0;z+=row+5;row=0;}
   const next={...p,x:x+p.width/2,z:z+(p.depth??p.size)/2,name:`C${clearance.toFixed(2)}: ${p.name}`};
   x+=p.width+5;row=Math.max(row,p.depth??p.size);return next;
  });
  parts.push({id:`input-fit-label-${i}`,kind:'text',name:`Radial clearance ${clearance.toFixed(2)} mm`,text:`C ${clearance.toFixed(2)}`,font:'Sans',width:30,depth:5,height:1.2,size:30,x:15,z:z+row+8,elevation:0,rotation:0,color:'#8b68bd'});
  const specimen=bundle(parts,`input-fit-set-${i}`,`Input fit C${clearance.toFixed(2)} mm radial`);
  return {...specimen,x:specimen.x+(i%2)*125,z:specimen.z+Math.floor(i/2)*145};
 });
}
