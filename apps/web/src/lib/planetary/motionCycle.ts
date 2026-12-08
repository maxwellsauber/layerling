import {solvePlanetary,outerPlanetaryState,type PlanetaryState,type PlanetarySolution} from './model';
export type PlanetaryDrive='ring'|'sun'|'outer-ring';
type Fraction=readonly[number,number];
const gcd=(a:number,b:number):number=>b?gcd(b,a%b):a;
const f=(n:number,d=1):Fraction=>{if(!Number.isSafeInteger(n)||!Number.isSafeInteger(d)||d<=0)throw Error('Motion cycle exceeds exact integer range.');const g=gcd(Math.abs(n),d);return [n/g,d/g];};
const mul=(a:Fraction,n:number,d=1)=>f(a[0]*n,a[1]*d);
const add=(a:Fraction,b:Fraction)=>f(a[0]*b[1]+b[0]*a[1],a[1]*b[1]);
function stage(q:PlanetarySolution,sun:Fraction,ring:Fraction){
 const carrier=mul(add(mul(sun,q.sun),mul(ring,q.ring)),1,q.sun+q.ring);
 const planet=add(mul(carrier,q.sun+q.planet,q.planet),mul(sun,-q.sun,q.planet));
 return {sun,ring,carrier,planet};
}
/** Rigid component orientations/individual planet positions repeat, not just interchangeable tooth shapes. */
export function planetaryMotionCycle(state:PlanetaryState,drive:PlanetaryDrive='ring'){
 if(!['ring','sun','outer-ring'].includes(drive))throw Error('Unsupported inspection input.');
 if(drive==='outer-ring'&&!state.outerStage)throw Error('Outer-ring inspection requires a concentric stage.');
 const inner=stage(solvePlanetary(state),f(drive==='sun'?1:0),f(drive==='ring'?1:0));
 const ratios=Object.values(inner);
 if(state.outerStage)ratios.push(...Object.values(stage(solvePlanetary(outerPlanetaryState(state)),inner.ring,f(drive==='outer-ring'?1:0))));
 return ratios.reduce((period,ratio)=>{const next=period/gcd(period,ratio[1])*ratio[1];if(!Number.isSafeInteger(next))throw Error('Motion cycle exceeds exact integer range.');return next;},1);
}
/** Distributed deterministic samples avoid locking all poses onto the same whole-turn phase. */
export function motionSampleTurns(index:number,count:number,turns:number){
 return turns===1?index/count:(index===0?0:(index*((Math.sqrt(5)-1)/2)%1)*turns);
}
