import type {SideDriveState,SideDriveArtwork} from './sideDriveModel';
import {withUpperStory} from './sideDriveStory';
import {withForestScenery} from './forestScenery';
/** Configures the selected recipe in place; never inserts a duplicate design or source. */
export function withKineticShowcase(s:SideDriveState):SideDriveState{
 const source=s.artwork?.find(a=>a.target==='planet-1'||a.target==='all-planets'||a.target==='upper-slider');
 if(!source)throw Error('Add a Sasquatch or other artwork source to an inner planet first.');
 const staged=withUpperStory({...s,motor:false,diameter:100,concentric:true,outerDiameter:160,outerPlanets:6,crankArrangement:'under-base',upperStory:{rise:80,motion:'cam',ring:'outer',cam:{eccentric:4,phase:0,profile:'rise-dwell-fall'},wave:true,secondWave:'opposed'}});
 const additions:SideDriveArtwork[]=[{...source,id:'showcase-outer-dancers',target:'all-outer-planets',x:0,z:0,offset:0,operation:'union',face:'front',connector:{kind:'hex-screw',clearance:.25}}, {...source,id:'showcase-second-figure',target:'upper-second',x:0,z:0,offset:0,operation:'union',face:'front',connector:{kind:'hex-screw',clearance:.25}}];
 return withForestScenery({...staged,artwork:[...(staged.artwork??[]),...additions.filter(a=>!staged.artwork?.some(b=>b.id===a.id))],generatedFor:undefined});
}
