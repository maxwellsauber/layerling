import {cageColumns} from './cageColumns';
import {isFaceCam} from './camCartridge';
import {wavingArm,secondWavingArm} from './wavingArm';
import {carrierMotionPose} from './carrierDisplayModel';
import type {ManifoldToplevel} from 'manifold-3d';
import type {WorkplaneShape} from '@/types/layerling';
import {restoreGroupedChildren} from '@/lib/editorBooleans';
import {bundleAtDatums as bundle} from './placement';
import {addCarrierDisplay} from './carrierDisplay';
import {defaultCarrierGearbox} from './axialCartridgeModel';
import {carrierDisplayMeasures} from './carrierDisplayModel';
import {kitBody,kitMesh,kitPrimitive as p,kitBore,kitFastener} from './crankMount';
import {sideDriveMeasures,sideDriveStoryMeasures,type SideDriveState,type SideDriveArtwork} from './sideDriveModel';
export function withUpperStory(s:SideDriveState):SideDriveState{
 const source=s.artwork?.find(a=>a.target==='planet-1'||a.target==='all-planets');
 const additions:SideDriveArtwork[]=source?[
 {...source,id:'forest-upper-dancer',name:'Upper orbiting Sasquatch',target:'upper-output',x:-48,z:0,rotation:0,scale:source.scale,operation:'union',face:'front',offset:0,connector:{kind:'hex-screw',clearance:.25}},
 {...source,id:'forest-upper-follower',name:'Upper cam-driven Sasquatch',target:'upper-slider',x:0,z:0,rotation:0,scale:source.scale,operation:'union',face:'front',offset:0,connector:{kind:'hex-screw',clearance:.25}}
 ]:[];
 const rise=s.upperStory?.rise??80,deck=sideDriveStoryMeasures({...s,height:Math.max(10,s.height),diameter:Math.max(100,s.diameter),module:2,pinionTeeth:40,reach:20,upperStory:s.upperStory??{rise,motion:'cam'}}).deck;
 return {...s,display:{width:Math.min(220,Math.max(s.display?.width??0,s.diameter+100)),height:Math.min(160,Math.ceil(deck+36)),thickness:s.display?.thickness??4},generatedFor:undefined,height:Math.max(10,s.height),diameter:Math.max(100,s.diameter),module:2,pinionTeeth:40,reach:20,upperStory:s.upperStory??{rise:80,motion:'cam'},artwork:[...(s.artwork??[]),...additions.filter(a=>!s.artwork?.some(b=>b.id===a.id))]};
}
export function addSideDriveStory(parts:WorkplaneShape[],s:SideDriveState,r:ManifoldToplevel,id:string){
 if(!s.upperStory)return parts;
 const next=[...parts],mi=next.findIndex(p=>p.sideDriveRole==='mechanism'),bi=next.findIndex(p=>p.sideDriveRole==='base'),mechanism=next[mi],gears=restoreGroupedChildren(mechanism),story=sideDriveStoryMeasures(s),{R,deck,foot}=story;
 const cage=cageColumns(gears[story.index],R,story.count,foot-.4,deck,r,id,s.concentric&&!story.outer?24:0),feet=cage.feet;
 const lidBody=kitBody(r,[p('cylinder',2*(R+13),2*(R+13),5,0,0,deck-5)],feet.flatMap(f=>{const h=r.Manifold.cylinder(7,2.4,2.4,32),t=h.rotate([-90,0,0]),m=t.translate([f.x,deck-6,f.z]);h.delete();t.delete();const b=r.Manifold.cylinder(3.2,6.2,6.2,48),bt=b.rotate([-90,0,0]),bm=bt.translate([f.x,deck-2.6,f.z]);b.delete();bt.delete();return [m,bm];}));
 let lid:WorkplaneShape;try{lid=kitMesh(lidBody,`${id}-upper-deck`,'Removable keyed-by-screws upper stage','#39a1bb');}finally{lidBody.delete();}
 const deckBolts=feet.map((f,i)=>({...kitFastener(`${id}-deck-bolt-${i}`,4,10,10),x:f.x,z:f.z,elevation:deck-12.6,rotationX:180,sideDriveRole:'upper-deck-bolt' as const}));
 const ring=cage.ring;
 const artwork=s.artwork?.filter(a=>a.target==='upper-output'&&s.upperStory!.motion!=='slider-crank'&&!s.upperStory!.secondWave&&!(s.upperStory!.motion==='cam'&&isFaceCam(s.upperStory!.cam))||a.target==='upper-slider'&&s.upperStory!.motion!=='none'&&!(s.upperStory!.wave&&s.upperStory!.motion==='cam')).map(a=>({...a,target:a.target==='upper-output'?'output' as const:'slider' as const,removable:true}));
 const proxy={...defaultCarrierGearbox(),diameter:s.diameter,displayDeck:true,outputMotion:s.upperStory.motion,artwork};
 const frameR=s.concentric?s.outerDiameter/2:R,m={...carrierDisplayMeasures(proxy),R:frameR,deck,deckRadius:R+13,backZ:-(frameR+20)};
 const dummy={...p('cylinder',1,1,1),id:`${id}-unused-lip`,axialCartridgeRole:'lid' as const};
 const built=addCarrierDisplay([{...lid,axialCartridgeRole:'carrier'},{...next[bi],axialCartridgeRole:'housing'},dummy],proxy,0,r,`${id}-upper`,{skipTower:true,measures:m,cam:s.upperStory.motion==='cam'?s.upperStory.cam:undefined});
 const waveParts:WorkplaneShape[]=[];
 if(s.upperStory.wave&&s.upperStory.motion==='cam'){
  const gi=built.findIndex(p=>p.axialCartridgeRole==='guide'),si=built.findIndex(p=>p.axialCartridgeRole==='motion-slider');
  const wave=wavingArm(built[gi],built[si],deck,carrierMotionPose(0,'cam',s.upperStory.cam).slider,s.artwork?.find(a=>a.target==='upper-slider'),r,id,isFaceCam(s.upperStory.cam)?7:0);
  built[gi]={...wave.guide,axialCartridgeRole:'guide'};built[si]={...wave.slider,axialCartridgeRole:'motion-slider'};
  waveParts.push({...wave.arm,sideDriveRole:'upper-wave-arm'},{...wave.cap,sideDriveRole:'upper-wave-cap'});
  if(s.upperStory.secondWave){const twin=secondWavingArm(built[gi],built[si],deck,carrierMotionPose(0,'cam',s.upperStory.cam).slider,s.artwork?.find(a=>a.target==='upper-second')??s.artwork?.find(a=>a.target==='upper-slider'),s.upperStory.secondWave==='opposed',r,id,isFaceCam(s.upperStory.cam)?7:0);built[gi]={...twin.guide,axialCartridgeRole:'guide'};built[si]={...twin.slider,axialCartridgeRole:'motion-slider'};waveParts.push({...twin.arm,sideDriveRole:'upper-second-wave-arm'},{...twin.cap,sideDriveRole:'upper-second-wave-cap'});}
 }
 const art=built.filter(p=>p.axialCartridgeRole==='artwork'||p.axialCartridgeRole==='artwork-screw');
 const accessories=(target:string)=>art.filter(p=>s.artwork?.find(a=>a.id===p.sideDriveAttachmentKey)?.target===target).map(p=>({...p,sideDriveRole:p.axialCartridgeRole==='artwork'?'artwork' as const:'artwork-screw' as const,axialCartridgeRole:undefined}));
 const outputArt=accessories('upper-output'),sliderArt=accessories('upper-slider');
 const camParts=built.filter(p=>p.axialCartridgeRole==='cam-cartridge'||p.axialCartridgeRole==='cam-bolt').map(p=>({...p,axialCartridgeRole:undefined,sideDriveRole:p.axialCartridgeRole==='cam-cartridge'?'upper-cam' as const:'upper-cam-bolt' as const}));
 const mountedRing=built.find(p=>p.axialCartridgeRole==='carrier')!;
 const driveDeck={...mountedRing,axialCartridgeRole:undefined,sideDriveRole:'upper-deck' as const};
 gears[story.index]=s.layout==='assembled'?bundle([{...ring,id:`${ring.id}-cage-body`},driveDeck,...camParts,...outputArt,...deckBolts,...cage.columns,...cage.bolts,cage.flange,...cage.flangeBolts],ring.id,ring.name):ring;
 // The cage rebuild retains the driven ring's clicker contact identity.
 if(ring.sideDriveContactTrack)gears[story.index]={...gears[story.index],sideDriveContactTrack:true};
 const rebuilt=bundle(gears,mechanism.id,mechanism.name);next[mi]={...rebuilt,sideDriveRole:'mechanism',planetaryAxis:[-rebuilt.x,-rebuilt.z]};
 next[bi]={...built.find(p=>p.axialCartridgeRole==='housing')!,axialCartridgeRole:undefined,sideDriveRole:'base'};
 for(const part of built.filter(p=>!['carrier','housing','lid','artwork','artwork-screw','cam-cartridge','cam-bolt'].includes(p.axialCartridgeRole!))){
  const roles={'guide':'upper-guide','guide-bolt':'upper-bolt','motion-slider':'upper-slider','motion-rod':'upper-rod','motion-cap':'upper-cap'} as const;
  const role=roles[part.axialCartridgeRole as keyof typeof roles];
  const shape=role==='upper-slider'&&s.layout==='assembled'&&sliderArt.length?bundle([{...part,id:`${part.id}-body`},...sliderArt],part.id,part.name):part;
  next.push({...shape,axialCartridgeRole:undefined,sideDriveRole:role});
 }
 next.push(...waveParts);
 if(s.layout==='print')next.push(driveDeck,...camParts,...deckBolts,...cage.columns,...cage.bolts,cage.flange,...cage.flangeBolts,...outputArt,...sliderArt);
 return next;
}
