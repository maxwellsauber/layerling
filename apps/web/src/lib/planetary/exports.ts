import {sideDriveAssemblySteps} from './sideDriveAssembly';
import {carrierPrintBodies,CARRIER_ASSEMBLY_STEPS} from './carrierDisplayModel';
import {CARRIER_GEARBOX_INSTRUCTIONS} from './carrierGearbox';
import {exportMeshesToStl} from '@/lib/stlExport';
import {sideDriveKey,sideDriveMountCount} from './sideDriveModel';
import {sideDriveIsComplete} from './sideDriveIntegrity';
import {planetaryHasNativeScale} from './manufacturingScale';
import {zipSync,strToU8} from 'fflate';
import {sideDrivePartsList} from './sideDriveAnalysis';
import type {WorkplaneShape} from '@/types/layerling';
import {restoreGroupedChildren} from '@/lib/editorBooleans';
import {meshForShape} from '@/lib/editorMeshCore';
import {exportMeshesTo3mfAsync} from '@/lib/threemfExport';
import {planetaryKey,planetaryComponentCount} from './model';
/** A single registered assembly, with independent colored moving components. */
export async function planetaryProject(shape:WorkplaneShape){
 if(!shape.planetary||shape.planetary.generatedFor!==planetaryKey(shape.planetary)||shape.groupedShapes?.length!==planetaryComponentCount(shape.planetary))throw Error('Regenerate the planetary mechanism before exporting.');
 if(!planetaryHasNativeScale(shape))throw Error('Viewport scaling changes mechanical clearances. Restore generated size or resize through Design and regenerate before the dedicated print export.');
 return exportMeshesTo3mfAsync(shape.groupedShapes.map(part=>({...meshForShape(part),name:part.name,color:part.color})),{assembly:true});
}

/** Independent accessories plus one registered print-in-place mechanism. */
export async function sideDrivePrintProject(shape:WorkplaneShape){
 if(!shape.sideDrive||shape.sideDrive.layout!=='print')throw Error('Apply Separate print parts before exporting the complete kit.');
 if((shape.sideDrive.generatedFor!==undefined||shape.sideDrive.artwork?.length)&&shape.sideDrive.generatedFor!==sideDriveKey(shape.sideDrive))throw Error('Apply drive settings to rebuild changed or unresolved artwork before exporting.');
 if(!sideDriveIsComplete(shape))throw Error('The drive kit is incomplete. Apply drive settings to rebuild missing or detached parts before the complete-kit export.');
 if(!planetaryHasNativeScale(shape))throw Error('Viewport scaling changes shaft and gear clearances. Restore generated size or apply drive settings before exporting.');
 const meshes=restoreGroupedChildren(shape).flatMap(part=>{
  if(part.sideDriveRole==='mechanism')return restoreGroupedChildren(part).map(body=>({...meshForShape(body),name:body.name,color:body.color,assemblyGroup:'Planetary mechanism — keep together'}));
  return [{...meshForShape(part),name:part.name,color:part.color}];
 });
 return exportMeshesTo3mfAsync(meshes,{title:'Cranky hand or motor drive print kit'});
}

/** Geometry plus explicit setup instructions; never masquerades as a slicer preset. */
export async function sideDrivePrintArchive(shape:WorkplaneShape){
 const model=await sideDrivePrintProject(shape);const {generatedFor,...s}=shape.sideDrive!;void generatedFor;
 const setup={units:'mm',support:{enabled:true,type:'tree',topZDistance:.30},topSurfacePattern:'monotonic',ironing:false,source:'Max requested crank-test setup; unverified physical result',embeddedSlicerProfile:false};
 const instructions=[
  'CRANKY PRINT TEST',
  'Geometry-only 3MF: printer, filament and process profiles are NOT embedded. Check your active slicer profile after import; inherited settings may include decorative surface patterns.',
  'SETUP: enable Tree supports; Top Z distance 0.30 mm. Select Monotonic top surfaces; disable ironing for this fit test. These are requested starting settings, not validated fits.',
  'ARRANGEMENT: accessories are independent build objects. Keep the planetary mechanism as one multipart object. Never auto-arrange its internal ring, sun and planets separately, or scale the kit to fit the bed. Preserve the modeled clearances. Support the raised crank beam and guard as needed; inspect the sliced preview.',
  'PARTS:',...sideDrivePartsList(s).map(v=>' - '+v),
  'ASSEMBLY:',...sideDriveAssemblySteps(s).flatMap((step,i)=>[`${i+1}. ${step.title}: ${step.text}`,`Hardware: ${step.hardware}`]),
  ...(s.crankArrangement==='under-base'?['UNDER-BASE DRIVE: Place the separate D-keyed wheel beneath the original upper base before lowering the side pinion shaft into its socket. Fit the radial cross screw against its matching seat. Install the three transfer idlers on their fixed journals, then their retaining caps. Lower the outboard input shaft into its lower journal, attach its separate upper support and two M4 screws, then fit the crank/nut/grip on that outboard key. Four equal meshes preserve input speed and direction. The complete chassis is 22 mm taller; do not mix old and new bases. Turn by hand and inspect all meshes before closing the upper cage.']:[]),
  ...(s.upperStory?.secondWave?[`TWIN DANCERS: Print the ${s.upperStory.secondWave} carriage and matching second rocker together. Fit each rocker onto its separate fixed shoulder journal with its native M3 cap. The second slot captures the carriage pin below the pivot for together timing, above for opposed timing. The upper orbiting badge is parked for clearance; its source is preserved. This is a physical two-position timing choice, not an independent continuously variable phase.`]:[]),
  '1. Remove supports and clear debris. Test printed screws and nuts gently before assembly. Stop if threads bind; do not force them.',
  '2. Fit the lower bushing or bearing into the base, then lower the pinion shaft into it. Fit the upper support and its bushing or bearing; secure its two printed screws.',
  '3. Seat the planetary sun on the keyed base post and fit its retaining screw. Check the external ring gear meshes with the side pinion.',
  s.motor?'4. Fit the keyed motor coupling over the input shaft. Tighten its lower radial clamp screw against the input shaft flat and its upper screw against the motor shaft flat. Attach the faceplate to its posts and use four purchased screws to mount the motor. Its shaft must engage the upper socket 4–10 mm. Turn by hand before powering. Electrical control is external to Layerling.':'4. Fit the keyed crank and retaining nut. Slide the grip sleeve onto its shoulder axle, then fit the shoulder cap. Tighten against the shoulder; the sleeve must remain free.',
  ...(s.motor&&s.motorPatternAdjustment?['SLOTTED MOTOR PLATE: Four radial slots accept the entered square mounting pattern ± the selected adjustment. Use suitable washers under motor screws, match screw engagement to the actual motor, center the shaft/pilot, and tighten all four screws. Slots do not make the pilot or coupling universally compatible.']:[]),
  ...(s.clicker?['CLICKER: Fit the flat-spring module onto the raised front dock with its two printed 4 mm × 9 mm screws. Slots allow 3 mm radial travel: inward engages the rounded tip with the existing external gear teeth, outward disengages it. Loosen both screws before sliding; tighten afterward. Start with light engagement. The spring flexes in its printed plane; force, fatigue, sound and lifetime are unverified. Preview geometry does not simulate elasticity. Quiet mode removes only clicker contact, not drivetrain friction.']:[]),
  ...(s.display?['DISPLAY BACKDROP: The rear panel, broad landing and lower ribs are integrated into the base. Its four 4.5 mm holes accept user-supplied mounting hardware for stationary scenery. Keep artwork and hardware clear of all moving parts; turn the crank through full cycles before use.']:[]),
  ...(sideDriveMountCount(s)?['REMOVABLE ARTWORK: Slide each 8 mm across-flats socket pedestal onto its matching keyed post, align the side receiver and gently install one native 4 mm cross screw (5.2 mm threaded length). The socket roof seats on the post; the screw retains the ornament. Do not force the thread. Keep a tool path to the side head. Remove the screw before lifting off the ornament. The .25 mm socket allowance is a starting fit, not a printed measurement.']:[]),
  ...(s.artwork?.some(a=>a.target==='centerpiece')?['STATIONARY CENTERPIECE: The keyed post is integrated into the sun retaining screw, not into a rotating planet. Fit and tighten that retainer first, then install its separate tree/socket and cross screw. Remove the tree before undoing the sun retainer. Inspect orientation/supports on this double-ended retainer in the slicer; its thread and keyed post must remain clean.']:[]),
  ...(s.upperStory?['UPPER STORY: Fit the lower gears and sun retainer/tree before closing the cage. Fit the separate mounting flange with its recessed M3 × 5.2 screws. Fit separate D-keyed columns to the flat ring flange with two top-access M4 × 7.6 screws per foot. Concentric cage gear clusters print inverted on their common flat top faces; install the separate M4 planet artwork posts afterward. Columns print inverted and separately. Fit the separate upper deck with its M4 screws; it rotates with the ring. The cam/crank pin is on that deck. Fit the follower/rod, slide the separate guide into position on the fixed rear dock, secure its two screws, and fit the journal cap(s) last. Upper artwork has separate rotating and guided mounts. The cage is not a fixed guard; keep fingers and clothing clear. Print the upper deck separately, not as a roof over the planetary print-in-place cluster. Reprint the complete revised kit.']:[]),
  ...(s.upperStory?.cam&&s.upperStory.motion==='cam'?['CAM CARTRIDGE: Initial upgrade requires the indexed deck, universal 28.6 mm-slot follower, keyed puck and two recessed M3 × 8 screws. Fit the puck to its 8 mm key, align either supported pair of the six receiver positions, then tighten both screws gently. Fit follower/guide and eccentric cap last. To swap, remove the eccentric cap, release the guide/follower for access and undo the two puck screws. All stroke variants share this interface; do not force unsupported phase angles.']:[]),
  ...(s.upperStory?.wave&&s.upperStory.motion==='cam'?['WAVING ARM: Fit the fixed guide/figure first, put the slider drive pin through the rocker slot and the rocker bore over its shoulder journal, then fit the M3 cap against the journal end. The arm must rock freely with nominal 0.25 mm face/radial allowances. Its fixed figure uses the guided artwork source; the removable guided badge is parked. The hand and cap export flat; inspect supports for the guide and slider pin. Do not force printed threads.']:[]),
  'TEST: first turn slowly by hand. Record release, gear binding through full rotations, bushing drag, grip freedom, keyed-joint slip, thread fit, axial/radial play and wear after several minutes. Do not interpret sampled interference checks as measured free play.',
  'This is prototype geometry. Motor torque, speed, bearing load, fatigue and durability are unverified. Partial guard does not cover every pinch point.',
  'Record actual observations in RESULTS.csv. Leave unmeasured quantities blank. recipe.json records this exact drive recipe; print-setup.json is a checklist, not an automatically applied slicer preset.'
 ].join('\n\n');
 const columns=['printer','material','nozzle_mm','layer_height_mm','slicer_version','supports_type','support_top_z_mm','top_surface_pattern','release','gear_binding','bushing_drag','grip_rotation','key_slip','thread_fit','axial_play_mm','radial_play_mm','minutes_played','wear','notes'];
 return zipSync({'Cranky-print-kit.3mf':model,'recipe.json':strToU8(JSON.stringify(s,null,2)),'print-setup.json':strToU8(JSON.stringify(setup,null,2)),'ASSEMBLY.txt':strToU8(instructions),'RESULTS.csv':strToU8(columns.join(',')+'\n'+columns.map(()=> '').join(',')+'\n')});
}

export async function axialCartridgePrintProject(shape:WorkplaneShape){
 const {axialCartridgeIsComplete,axialCartridgeKey}=await import('./axialCartridgeModel');
 if(shape.axialCartridge?.layout!=='print')throw Error('Apply Separate print parts before exporting the cartridge.');
 if(shape.axialCartridge.generatedFor!==axialCartridgeKey(shape.axialCartridge))throw Error('Apply cartridge settings before exporting changed parameters.');
 if(!axialCartridgeIsComplete(shape))throw Error('Cartridge parts are missing or detached. Rebuild the cartridge before complete-kit export.');
 if(!planetaryHasNativeScale(shape))throw Error('Viewport scaling changes the axial window and tooth clearances. Restore generated size or apply cartridge settings.');
 return exportMeshesTo3mfAsync(carrierPrintBodies(shape).map(p=>({...meshForShape(p),name:p.name,color:p.color})),{title:shape.axialCartridge.carrierOutput?'Planetary carrier gearbox print kit':'Independent axial-stop spur cartridge print kit'});
}

/** Vendor-neutral build package: STL alternative avoids treating geometry as a Bambu process project. */
export async function carrierBuildArchive(shape:WorkplaneShape){
 if(!shape.axialCartridge?.carrierOutput)throw Error('Choose a carrier gearbox.');
 const model=await axialCartridgePrintProject(shape),parts=carrierPrintBodies(shape),{generatedFor,...recipe}=shape.axialCartridge;void generatedFor;
 const files:Record<string,Uint8Array>={'Carrier-gearbox.3mf':model,'recipe.json':strToU8(JSON.stringify(recipe,null,2))};
 const escape=(v:string)=>'"'+v.replaceAll('"','""')+'"';
 files['PARTS.csv']=strToU8('part,name,quantity,colour\n'+parts.map((p,i)=>[i+1,escape(p.name),1,p.color].join(',')).join('\n')+'\n');
 for(const [i,p]of parts.entries())files[`STL/${String(i+1).padStart(3,'0')}-${p.name.replace(/[^a-zA-Z0-9_-]+/g,'-').slice(0,70)}.stl`]=new Uint8Array(exportMeshesToStl([meshForShape(p)]));
 files['ASSEMBLY.txt']=strToU8(CARRIER_GEARBOX_INSTRUCTIONS+'\n\n'+CARRIER_ASSEMBLY_STEPS.map((s,i)=>`${i+1}. ${s.title}: ${s.text}`).join('\n\n')+'\n\nTwo stages: the lower carrier tower key engages the underside of the upper sun. Three upper flange screws connect the stationary housings. Fit upper gears to the key before closing the upper lip.\nDISPLAY: Integral towers and decks turn with their carriers. The rear frame and follower guide remain fixed. For cam motion, fit the slotted yoke over the eccentric, slide the separate guide over it, and fasten the guide foot to its stationary dock with two M4 screws. Fit the cam cap last. For the link, fit both rod bores onto their respective journals, then fit caps. Turn slowly through full cycles and check every guide and attachment.\nSupports: Tree, 0.30 mm top Z starting distance. Monotonic top surfaces. No ironing on running faces. Remove all support debris. Parts are independent; arrange them without scaling. Large frames/decks can exceed a small print bed.\nBambu Studio may report invalid config because this is a geometry-only 3MF with no printer/process profile. It is not a Bambu project preset. For a profile-free import path, import the individual STL files as separate objects into a fresh plate using your selected printer/material/process. STL does not retain colours; use PARTS.csv to assign them. This is a workaround, not a claimed repair to Bambu Studio.\nUnprinted prototype: no measured torque, wear, load rating or guaranteed fit.');
 return zipSync(files);
}

/** Export just the selected interchangeable cam; do not make another full-kit print necessary. */
export async function sideDriveCamProject(shape:WorkplaneShape){
 if(!shape.sideDrive?.upperStory?.cam||shape.sideDrive.upperStory.motion!=='cam'||shape.sideDrive.layout!=='print'||shape.sideDrive.generatedFor!==sideDriveKey(shape.sideDrive)||!sideDriveIsComplete(shape))throw Error('Build a current print copy with an interchangeable cam first.');
 const part=restoreGroupedChildren(shape).find(p=>p.sideDriveRole==='upper-cam');if(!part)throw Error('Missing interchangeable cam cartridge.');
 const mesh=meshForShape(part),minY=mesh.vertices.reduce((n,v)=>Math.min(n,v[1]),Infinity),cx=part.x,cz=part.z;
 return exportMeshesTo3mfAsync([{...mesh,vertices:mesh.vertices.map(v=>[v[0]-cx,v[1]-minY,v[2]-cz] as [number,number,number]),name:part.name,color:part.color}],{title:'Interchangeable cam cartridge'});
}

export const SIDE_DRIVE_SPARES={columns:['upper-column','upper-column-bolt','upper-flange','upper-flange-bolt','upper-deck-bolt'],wave:['upper-wave-arm','upper-wave-cap','upper-second-wave-arm','upper-second-wave-cap'],grip:['grip','grip-cap'],artwork:['artwork','artwork-screw','artwork-post']} as const;
export type SideDriveSpareSet=keyof typeof SIDE_DRIVE_SPARES;
export async function sideDriveSpareProject(shape:WorkplaneShape,set:SideDriveSpareSet){
 if(shape.sideDrive?.layout!=='print'||shape.sideDrive.generatedFor!==sideDriveKey(shape.sideDrive)||!sideDriveIsComplete(shape)||!planetaryHasNativeScale(shape))throw Error('Build a current, complete print copy before exporting spares.');
 const roles=SIDE_DRIVE_SPARES[set];if(!roles)throw Error('Unknown spare set.');const parts=restoreGroupedChildren(shape).filter(p=>(roles as readonly string[]).includes(p.sideDriveRole??''));
 if(!parts.length)throw Error('This assembly does not contain that spare set.');
 return camLibraryProject(parts,`Cranky ${set} spares`);
}
export async function camLibraryProject(parts:WorkplaneShape[],title='Interchangeable face-cam collection · 8 mm stroke'){
 if(!parts.length)throw Error('No parts to export.');
 return exportMeshesTo3mfAsync(parts.map(p=>({...meshForShape(p),name:p.name,color:p.color})),{title});
}
