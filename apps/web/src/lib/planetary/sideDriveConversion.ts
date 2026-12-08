import type {WorkplaneShape} from '@/types/layerling';
import {planetaryHasNativeScale} from './manufacturingScale';
import {planetaryKey,solvePlanetary} from './model';
import {defaultSideDrive,sideDriveGearFields,validateSideDrive,type SideDriveGearSettings,type SideDriveState} from './sideDriveModel';
import {placedSideDrive} from './placement';
import {retainSideDriveIds} from './sideDriveArtwork';

/** Upgrade an applied native gear recipe; never import an example or clamp its dimensions. */
export function sideDriveFromPlanetary(shape:WorkplaneShape,motor=false):SideDriveState{
 const source=shape.planetary;
 if(!source||shape.sideDrive)throw Error('Select a native planetary gear system to add a side drive.');
 if(source.generatedFor!==planetaryKey(source))throw Error('Update the gears before adding a side drive.');
 if(!planetaryHasNativeScale(shape))throw Error('Restore generated size before adding a side drive.');
 if(source.crank?.kit)throw Error('This rotor belongs to a separate crank kit. Its accessories must be handled together; use a standalone planetary gear system.');
 if(Object.keys(shape.parameterBindings??{}).length)throw Error('This gear system has variable bindings. Side-drive conversion cannot yet preserve their parameter mapping; remove those bindings before converting.');
 const gearSettings=Object.fromEntries(sideDriveGearFields.flatMap(key=>source[key]===undefined?[]:[[key,structuredClone(source[key])]])) as SideDriveGearSettings;
 const solution=solvePlanetary(source);
 // Keep the actual tooth counts, including automatically selected ones, rather than solve a different train for a solid sun.
 Object.assign(gearSettings,{sunTeeth:solution.sun,planetTeeth:solution.planet,ringTeeth:solution.ring});
 if(source.outerStage)gearSettings.outerRim=source.outerStage.rim;
 if(gearSettings.manufacturing)gearSettings.manufacturing={...gearSettings.manufacturing,tested:false};
 const next:SideDriveState={...defaultSideDrive(),motor,diameter:source.diameter,height:source.height,planets:source.planets,normalGap:source.normalGap,concentric:Boolean(source.outerStage),outerDiameter:source.outerStage?.diameter??120,outerPlanets:source.outerStage?.planets??6,gearSettings,...(source.attachments?.length?{artwork:source.attachments.map(a=>({...a}))}:{})};
 validateSideDrive(next);
 return next;
}

/** Keep the selected root and logical gears; add drive parts around its existing mechanical axis. */
export function placedSideDriveUpgrade(old:WorkplaneShape,next:WorkplaneShape):WorkplaneShape{
 const mechanism=next.groupedShapes?.find(p=>p.sideDriveRole==='mechanism');
 if(!mechanism)throw Error('The generated drive has no planetary mechanism.');
 const identities={...old,groupedShapes:[{...old,id:mechanism.id,sideDriveRole:'mechanism' as const}]};
 return {...placedSideDrive({...old,sideDriveAxis:old.planetaryAxis},retainSideDriveIds(next,identities)),id:old.id,planetary:undefined,planetaryAxis:undefined};
}
