import type {SideDriveArtwork,SideDriveState} from './sideDriveModel';
export type DanceFormation='parallel'|'circle'|'alternating';
/** Expand one repeated source into ordinary editable attachments; no parallel recipe/store. */
export function individualDancers(state:SideDriveState,id:string,formation:DanceFormation='circle',everyOther=false):SideDriveArtwork[]{
 const source=state.artwork?.find(a=>a.id===id);
 if(!source||!['all-planets','all-outer-planets'].includes(source.target))throw Error('Choose artwork repeated on all planets.');
 const outer=source.target==='all-outer-planets',count=outer?state.outerPlanets:state.planets,prefix=outer?'outer-planet-':'planet-';
 const dancers=Array.from({length:count},(_,i)=>i).filter(i=>!everyOther||i%2===0).map((i,slot)=>({...source,id:`${source.id}-dancer-${i+1}`,name:`${source.name} · dancer ${i+1}`,target:`${prefix}${i+1}` as SideDriveArtwork['target'],rotation:source.rotation+(formation==='circle'?i*360/count:formation==='alternating'?slot%2*180:0)}));
 const others=state.artwork!.filter(a=>a.id!==id);
 if(others.length+dancers.length>24)throw Error('Use at most 24 artwork attachments.');
 if(dancers.some(a=>others.some(b=>b.id===a.id||b.connector&&a.connector&&b.target===a.target)))throw Error('A dancer slot already has removable artwork. Remove that mount first.');
 return state.artwork!.flatMap(a=>a.id===id?dancers:[a]);
}
