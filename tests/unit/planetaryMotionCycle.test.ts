import {it,expect} from 'vitest';
import {planetaryMotionCycle,motionSampleTurns} from '@/lib/planetary/motionCycle';
import {defaultPlanetary,solvePlanetary,planetaryStageMotion,outerPlanetaryState} from '@/lib/planetary/model';
it.each(['ring','sun'] as const)('returns the complete rigid-orientation repeat for %s input',drive=>{
 const state=defaultPlanetary(),turns=planetaryMotionCycle(state,drive);expect(turns).toBe(204);
 const m=planetaryStageMotion(solvePlanetary(state),drive==='sun'?turns:0,drive==='ring'?turns:0);
 for(const value of Object.values(m))expect(value).toBeCloseTo(Math.round(value),9);
});
it.each(['ring','sun','outer-ring'] as const)('includes the outer stage orientation in the %s repeat',drive=>{
 const state={...defaultPlanetary(),outerStage:{diameter:120,planets:6,rim:3}},turns=planetaryMotionCycle(state,drive);
 const inner=planetaryStageMotion(solvePlanetary(state),drive==='sun'?turns:0,drive==='ring'?turns:0),outer=planetaryStageMotion(solvePlanetary(outerPlanetaryState(state)),inner.ring,drive==='outer-ring'?turns:0);
 expect(Number.isSafeInteger(turns)).toBe(true);for(const value of [...Object.values(inner),...Object.values(outer)])expect(value).toBeCloseTo(Math.round(value),7);
});
it('avoids whole-turn sample lock and rejects unsupported inputs',()=>{
 const phases=Array.from({length:97},(_,i)=>motionSampleTurns(i,97,97)%1);
 expect(new Set(phases.map(v=>v.toFixed(6))).size).toBeGreaterThan(90);
 expect(()=>planetaryMotionCycle(defaultPlanetary(),'outer-ring')).toThrow('concentric');
});
