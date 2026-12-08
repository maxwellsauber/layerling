import {isFaceCam,validateCam,type CamSettings} from './camCartridge';
import {planetaryFingerprint} from './fingerprint';
import {defaultPlanetary,solvePlanetary,planetarySolutions,outerPlanetaryState,planetaryStageMotion,validatePlanetary,planetaryKey,type PlanetaryAttachment,type PlanetaryState} from './model';
export type SideDriveArtwork=Omit<PlanetaryAttachment,'target'> & {target:PlanetaryAttachment['target']|'base'|'backdrop'|'centerpiece'|'upper-output'|'upper-slider'|'upper-second';connector?:{kind:'hex-screw';clearance:number}};
/** Native gear options carried through an upgrade; artwork uses the existing side-drive source path. */
export const sideDriveGearFields=['rim','helix','firstLayerRelief','edgeRelief','axialAllowance','profile','pressureAngle','sunGap','ringGap','sunTeeth','planetTeeth','ringTeeth','lockedModule','ratio','grip','gripDepth','gripCount','pinchRise','preset','colors','manufacturing'] as const;
export type SideDriveGearSettings=Pick<PlanetaryState,typeof sideDriveGearFields[number]>&{outerRim?:number};
export type SideDriveState={version:1;crankArrangement?:'direct'|'under-base';upperStory?:{cam?:CamSettings;wave?:boolean;secondWave?:'together'|'opposed';ring?:'inner'|'outer';rise:number;motion:'none'|'cam'|'slider-crank'};reinforcedGrip?:boolean;upperToothRamp?:boolean;gearSettings?:SideDriveGearSettings;layout:'print'|'assembled';diameter:number;height:number;planets:number;normalGap:number;module:number;pinionTeeth:number;reach:number;gripHeight:number;clearance:number;support:'printed'|'608'|'625'|'695'|'623'|'custom';bearingBore:number;bearingDiameter:number;bearingWidth:number;motor:boolean;motorShaft:number;motorFlat:number;motorPattern:number;motorPatternAdjustment?:number;motorHole:number;motorBody:number;motorPilot:number;motorFaceGap:number;motorShaftLength:number;concentric:boolean;outerDiameter:number;outerPlanets:number;guard:boolean;clicker?:{mode:'click'|'free';engagement:number;wire:number};display?:{width:number;height:number;thickness:number};artwork?:SideDriveArtwork[];generatedFor?:string};
export const defaultSideDrive=():SideDriveState=>({version:1,reinforcedGrip:true,upperToothRamp:true,layout:'assembled',diameter:70,height:10,planets:6,normalGap:.15,gearSettings:{rim:3,helix:35,firstLayerRelief:.18,edgeRelief:.25,preset:'balanced',axialAllowance:0},module:1.2,pinionTeeth:20,reach:28,gripHeight:18,clearance:.25,support:'printed',bearingBore:8,bearingDiameter:22,bearingWidth:7,motor:false,motorShaft:5,motorFlat:4.5,motorPattern:31,motorHole:3.4,motorBody:42,motorPilot:22,motorFaceGap:12,motorShaftLength:20,concentric:false,outerDiameter:120,outerPlanets:6,guard:true});
export function sideDriveMechanism(s:SideDriveState):PlanetaryState{
 const {outerRim,...gearOptions}=s.gearSettings??{};
 const base:PlanetaryState={...defaultPlanetary(),...gearOptions,center:'solid',diameter:s.diameter,height:s.height,planets:s.planets,normalGap:s.normalGap,...(s.concentric?{outerStage:{diameter:s.outerDiameter,planets:s.outerPlanets,rim:outerRim??3}}:{})};
 const q=planetarySolutions(base,24).find(q=>q.module*(q.sun-2.5)/2>=10);if(!q)throw Error('Increase diameter or reduce planet count to leave room for the keyed sun mount.');
 return {...base,sunTeeth:q.sun,planetTeeth:q.planet,ringTeeth:q.ring};
}
export function sideDriveKey(s:SideDriveState){const {generatedFor,...state}=s;void generatedFor;if(state.upperStory)Object.assign(state,{upperStoryRevision:6});if(state.concentric&&state.upperToothRamp===undefined)state.upperToothRamp=true;if(!state.motor&&state.reinforcedGrip===undefined)state.reinforcedGrip=true;return planetaryFingerprint({...state,artwork:undefined,...(s.artwork?.some(a=>a.target.startsWith('upper-'))?{upperTargets:s.artwork.filter(a=>a.target.startsWith('upper-')).map(a=>[a.id,a.target])}:{}),...(s.artwork?.some(a=>a.target==='centerpiece')?{centerpieceRevision:3,centerpieceIds:s.artwork.filter(a=>a.target==='centerpiece').map(a=>a.id)}:{}),...(s.artwork?{artworkKey:planetaryKey({...defaultPlanetary(),attachments:s.artwork.map(a=>({...a,target:a.target==='base'||a.target==='backdrop'||a.target==='centerpiece'||a.target.startsWith('upper-')?'sun':a.target as import('./model').PlanetaryAttachment['target']}))})}:{})});}
export function sideDriveMotorPost(s:SideDriveState){
 const wheel=2*Math.ceil(((s.concentric?s.outerDiameter:s.diameter)+8)/(2*s.module)),inner=2*Math.ceil((s.diameter+8)/(2*s.module)),radius=Math.max(s.pinionTeeth*s.module/2,s.concentric?(wheel+s.pinionTeeth-inner)*s.module/2:0);
 return Math.max(s.motorBody/2+13,(radius+s.module+8)/Math.SQRT2+6);
}
export function validateSideDrive(s:SideDriveState,allowSourceDescriptors=false){
 if(!s||s.version!==1||!['print','assembled'].includes(s.layout)||!['printed','608','625','695','623','custom'].includes(s.support)||typeof s.motor!=='boolean'||typeof s.concentric!=='boolean'||typeof s.guard!=='boolean')throw Error('Invalid fixed side-drive recipe.');
 if(s.crankArrangement!==undefined&&!['direct','under-base'].includes(s.crankArrangement))throw Error('Invalid crank arrangement.');
 if(s.motor&&s.crankArrangement==='under-base')throw Error('Under-base transmission uses a hand crank.');
 if(s.upperStory&&(!Number.isFinite(s.upperStory.rise)||s.upperStory.rise<65||s.upperStory.rise>100||!['none','cam','slider-crank'].includes(s.upperStory.motion)))throw Error('Upper story: use 65–100 mm rise and a supported output motion.');
 if(s.upperStory){const axis=(2*Math.ceil(((s.concentric?s.outerDiameter:s.diameter)+8)/(2*s.module))+s.pinionTeeth)*s.module/2;if(axis+(s.crankArrangement==='under-base'?96:0)-s.reach-18<=(s.concentric&&s.upperStory.ring==='outer'?s.outerDiameter:s.diameter)/2+4)throw Error('Move the crank beyond the cage: use a larger input pinion/module or smaller crank radius.');}
 if(s.upperStory?.ring!==undefined&&!['inner','outer'].includes(s.upperStory.ring))throw Error('Choose inner or outer cage drive ring.');
 if(s.upperStory?.cam)validateCam(s.upperStory.cam);
 if(s.upperStory?.secondWave!==undefined&&(!['together','opposed'].includes(s.upperStory.secondWave)||!s.upperStory.wave||s.upperStory.motion!=='cam'))throw Error('The second dancer needs the cam-driven waving hand.');
 if(s.upperStory?.wave!==undefined&&typeof s.upperStory.wave!=='boolean')throw Error('Invalid waving arm setting.');
 if(s.upperStory&&s.height<10)throw Error('D-column mounting flanges need at least a 10 mm mechanism height.');
 if(s.upperStory&&s.diameter<100)throw Error('The upper cage needs at least a 100 mm ring for dancer clearance.');
 if(s.artwork?.some(a=>a.target.startsWith('upper-')&&!['upper-output','upper-slider','upper-second'].includes(a.target)))throw Error('Invalid upper artwork target.');
 if(s.artwork?.some(a=>a.target.startsWith('upper-')&&(!a.connector||a.operation!=='union'||a.face!=='front'||a.offset!==0)))throw Error('Upper artwork requires a removable front socket with zero axial offset.');
 if(s.reinforcedGrip!==undefined&&typeof s.reinforcedGrip!=='boolean')throw Error('Invalid reinforced grip setting.');
 if(s.upperToothRamp!==undefined&&typeof s.upperToothRamp!=='boolean')throw Error('Invalid upper gear underside ramp setting.');
 if(s.gearSettings&&(typeof s.gearSettings!=='object'||Array.isArray(s.gearSettings)||Object.keys(s.gearSettings).some(key=>key!=='outerRim'&&!(sideDriveGearFields as readonly string[]).includes(key))))throw Error('Invalid preserved planetary gear settings.');
 if(s.gearSettings?.outerRim!==undefined&&(!Number.isFinite(s.gearSettings.outerRim)||s.gearSettings.outerRim<2||s.gearSettings.outerRim>10))throw Error('Outer ring wall must be 2–10 mm.');
 const limits={diameter:[60,180],outerDiameter:[90,280],outerPlanets:[3,8],height:[8,20],planets:[3,8],normalGap:[.12,.3],module:[1,2],pinionTeeth:[18,40],reach:[20,45],gripHeight:[12,30],clearance:[.15,.4],bearingBore:[3,12],bearingDiameter:[10,32],bearingWidth:[4,12],motorShaft:[3,10],motorFlat:[2,10],motorPattern:[20,55],motorHole:[2.5,6],motorBody:[25,65],motorPilot:[10,36],motorFaceGap:[8,20],motorShaftLength:[12,40]} as const;
 for(const [k,[min,max]]of Object.entries(limits)){const v=s[k as keyof typeof limits];if(!Number.isFinite(v)||v<min||v>max)throw Error(`${k}: choose ${min}–${max}.`);}
 if(!Number.isInteger(s.outerPlanets)||!Number.isInteger(s.planets)||!Number.isInteger(s.pinionTeeth)||s.motorFlat>s.motorShaft||s.motorPilot+2*s.motorHole+4>s.motorPattern*Math.SQRT2)throw Error('Incompatible shaft, motor flange or tooth settings.');
 if(s.motorPatternAdjustment!==undefined&&(!Number.isFinite(s.motorPatternAdjustment)||s.motorPatternAdjustment<0||s.motorPatternAdjustment>6))throw Error('Motor hole-pattern adjustment must be 0–6 mm per square pattern dimension.');
 if(s.motor&&s.motorPilot+2*s.motorHole+4>(s.motorPattern-(s.motorPatternAdjustment??0))*Math.SQRT2)throw Error('Motor slots would leave too little material around the pilot opening. Reduce adjustment or pilot diameter.');
 if(s.motor&&(s.motorPatternAdjustment??0)>0){
  const post=sideDriveMotorPost(s),lo=(s.motorPattern-(s.motorPatternAdjustment??0))/2,hi=(s.motorPattern+(s.motorPatternAdjustment??0))/2,nearest=Math.max(lo,Math.min(hi,post));
  if(Math.SQRT2*Math.abs(post-nearest)<(s.motorHole+6.6)/2+2)throw Error('Motor adjustment slots approach the faceplate support screws. Reduce pattern adjustment or increase motor-body clearance.');
 }
 if(s.motor&&(s.motorShaftLength-s.motorFaceGap<4||s.motorShaftLength-s.motorFaceGap>10))throw Error('Motor shaft must engage the coupling 4–10 mm beyond the face gap.');
 if(s.concentric&&s.outerDiameter<s.diameter+30)throw Error('Concentric diameter must exceed the inner diameter by at least 30 mm.');
 if(s.clicker&&(!['click','free'].includes(s.clicker.mode)||!Number.isFinite(s.clicker.engagement)||s.clicker.engagement<.1||s.clicker.engagement>.4||!Number.isFinite(s.clicker.wire)||s.clicker.wire<1||s.clicker.wire>1.6))throw Error('Clicker: choose click/free mode, 0.10–0.40 mm engagement and 1.0–1.6 mm spring band width.');
 if(s.display&&(![s.display.width,s.display.height,s.display.thickness].every(Number.isFinite)||s.display.width<40||s.display.width>220||s.display.height<40||s.display.height>160||s.display.thickness<3||s.display.thickness>8))throw Error('Backdrop: choose 40–220 mm width, 40–160 mm height and 3–8 mm thickness.');
 if(s.artwork?.some(a=>a.connector&&(a.connector.kind!=='hex-screw'||!Number.isFinite(a.connector.clearance)||a.connector.clearance<.15||a.connector.clearance>.4||a.operation!=='union'||a.face!=='front'||a.offset!==0||a.target!=='base'&&a.target!=='centerpiece'&&!a.target.startsWith('upper-')&&!/^(all-(outer-)?planets|(outer-)?planet-[1-8])$/.test(a.target))))throw Error('Removable artwork requires a front-mounted planet, base or stationary centerpiece, Join operation, zero axial offset and 0.15–0.40 mm connector clearance.');
 if(s.artwork?.some(a=>a.target==='centerpiece'&&(!a.connector||a.x!==0||a.z!==0)))throw Error('The stationary centerpiece requires one centered removable socket (zero local X/Y).');
 if((s.artwork?.filter(a=>a.target==='centerpiece').length??0)>1)throw Error('Use one stationary centerpiece.');
 if(s.artwork){validatePlanetary({...defaultPlanetary(),attachments:s.artwork.map(a=>({...a,target:a.target==='base'||a.target==='backdrop'||a.target==='centerpiece'||a.target.startsWith('upper-')?'sun':a.target as import('./model').PlanetaryAttachment['target']}))},allowSourceDescriptors);if(!s.concentric&&s.artwork.some(a=>a.target.startsWith('outer-')||a.target==='all-outer-planets'))throw Error('Enable concentric stages before attaching outer-stage artwork.');}
 const b=sideDriveBearing(s);if(s.crankArrangement==='under-base'&&b.bore<8)throw Error('Under-base drive needs an 8 mm or larger input journal. Choose printed or 608 support.');if(b.od<b.bore+4)throw Error('Bearing must leave at least 2 mm radial wall.');
 const core=sideDriveMechanism(s);solvePlanetary(core);if(s.concentric)solvePlanetary(outerPlanetaryState(core));
}
export function sideDriveBearing(s:SideDriveState){const presets={608:[8,22,7],625:[5,16,5],695:[5,13,4],623:[3,10,4],printed:[8,22,7]} as const;const p=s.support==='custom'?[s.bearingBore,s.bearingDiameter,s.bearingWidth]:presets[s.support];return {bore:p[0],od:p[1],width:p[2],purchased:s.support!=='printed'};}
export function sideDriveMeasures(s:SideDriveState){
 validateSideDrive(s);const b=sideDriveBearing(s),R=(s.concentric?s.outerDiameter:s.diameter)/2;
 const wheelTeeth=2*Math.ceil(((s.concentric?s.outerDiameter:s.diameter)+8)/(2*s.module)),wheelPitch=wheelTeeth*s.module/2,pinionPitch=s.pinionTeeth*s.module/2,axis=wheelPitch+pinionPitch;
 const innerWheelTeeth=2*Math.ceil((s.diameter+8)/(2*s.module)),innerPinionTeeth=wheelTeeth+s.pinionTeeth-innerWheelTeeth;
 const upperRampRise=s.concentric&&s.upperToothRamp!==false?Math.max(0,s.module*(innerWheelTeeth+2)/2-s.diameter/2):0,upperGearBottom=s.height+1+upperRampRise;
 const lowerConcentric=Boolean(s.concentric&&s.upperStory),lowerDrop=lowerConcentric?upperGearBottom+6-s.height:0,bottom=6+b.width+5+lowerDrop,gearHeight=6,topSeat=bottom+Math.max(gearHeight,s.height+(s.concentric&&!lowerConcentric?7+upperRampRise:0))+4,armBase=topSeat+b.width+.25,armLevel=armBase+Math.max(4,b.width*.5);
 return {b,R,lowerConcentric,lowerDriveBottom:bottom+s.height-upperGearBottom-6,upperRampRise,upperGearBottom,motorPost:sideDriveMotorPost(s),innerWheelTeeth,innerPinionTeeth,wheelTeeth,wheelPitch,pinionPitch,axis,bottom,gearHeight,topSeat,armBase,armLevel,shaftDiameter:b.bore,threadDiameter:b.bore>=8?6:b.bore>=5?4:2};
}
export function sideDriveMotion(s:SideDriveState,input:number,d=sideDriveMeasures(s),q=solvePlanetary(sideDriveMechanism(s)),outerQ=s.concentric?solvePlanetary(outerPlanetaryState(sideDriveMechanism(s))):undefined){
 const external=-input*s.pinionTeeth/d.wheelTeeth,ring=s.concentric?-input*d.innerPinionTeeth/d.innerWheelTeeth:external,carrier=q.ring/(q.sun+q.ring)*ring;
 return {input,ring,carrier,planet:carrier*(1+q.sun/q.planet),outer:outerQ?planetaryStageMotion(outerQ,ring,external):undefined};
}

export function sideDriveMountCount(s:SideDriveState){return (s.artwork??[]).filter(a=>a.connector&&(!a.target.startsWith('upper-')||s.upperStory&&a.target!=='upper-second'&&(a.target!=='upper-slider'||s.upperStory.motion!=='none'&&!(s.upperStory.wave&&s.upperStory.motion==='cam'))&&(a.target!=='upper-output'||s.upperStory.motion!=='slider-crank'&&!s.upperStory.secondWave&&!(s.upperStory.motion==='cam'&&isFaceCam(s.upperStory.cam))))).reduce((n,a)=>n+(a.target==='all-planets'?s.planets:a.target==='all-outer-planets'?s.outerPlanets:1),0);}

/** Grip strength revision, separate from shaft, tooth and running-fit allowances. */
export function sideDriveGrip(s:SideDriveState){return s.reinforcedGrip!==false?{journal:10,diameter:18,screw:6,length:8,head:14}:{journal:8,diameter:16,screw:4,length:6,head:12};}
/** A physical follow-up candidate, not a measured endplay calibration. */
export function tighterSideDriveFit(s:SideDriveState):SideDriveState{const q=solvePlanetary(sideDriveMechanism(s));return {...s,normalGap:.15,gearSettings:{...sideDriveGearOptions(s),sunTeeth:q.sun,planetTeeth:q.planet,ringTeeth:q.ring,helix:35,axialAllowance:0,sunGap:undefined,ringGap:undefined}};}

export function sideDriveGearOptions(s:SideDriveState):SideDriveGearSettings{const d=defaultPlanetary();return {rim:d.rim,helix:d.helix,firstLayerRelief:d.firstLayerRelief,edgeRelief:d.edgeRelief,preset:d.preset,...s.gearSettings};}

/** Upper cage bolts to exactly one real ring; all other stages retain their own motion. */
export function sideDriveStoryMeasures(s:SideDriveState){const d=sideDriveMeasures(s),outer=Boolean(s.concentric&&s.upperStory?.ring==='outer');return {outer,index:outer?s.planets+2:1,R:(outer?s.outerDiameter:s.diameter)/2,count:outer?s.outerPlanets:s.planets,foot:d.bottom+s.height+.4,deck:d.bottom+Math.max(s.height,s.concentric&&!d.lowerConcentric?d.upperGearBottom+6:0)+(s.upperStory?.rise??80)};}
export function upperStoryAngle(s:SideDriveState,m:ReturnType<typeof sideDriveMotion>){return s.concentric&&s.upperStory?.ring==='outer'?m.outer!.ring:m.ring;}

export function sideDrivePostCount(s:SideDriveState){return s.concentric&&s.upperStory?(s.artwork??[]).filter(a=>a.connector&&/^(all-(outer-)?planets|(outer-)?planet-[1-8])$/.test(a.target)).reduce((n,a)=>n+(a.target==='all-planets'?s.planets:a.target==='all-outer-planets'?s.outerPlanets:1),0):0;}
