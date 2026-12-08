import {it,expect} from 'vitest';
import {defaultSideDrive,sideDriveMeasures,sideDriveMotion} from '@/lib/planetary/sideDriveModel';
import {sideDriveRatioOptions,sideDriveRatioPresets} from '@/lib/planetary/sideDriveRatios';
it.each([false,true])('offers real coherent gear ratios with common-module shaft spacing: concentric %s',concentric=>{
 const s={...defaultSideDrive(),concentric},options=sideDriveRatioOptions(s,30),presets=sideDriveRatioPresets(options);
 expect(options).toHaveLength(23);expect(presets).toHaveLength(3);expect(presets[0].option.ringRPM).toBeLessThan(presets[2].option.ringRPM);
 for(const o of options){const state={...s,pinionTeeth:o.pinionTeeth},d=sideDriveMeasures(state),m=sideDriveMotion(state,1);
  expect(o.shaftSpacing).toBeCloseTo(d.axis);expect(o.inputTurnsPerRing).toBeCloseTo(1/Math.abs(m.ring));expect(o.ringRPM).toBeCloseTo(30*Math.abs(m.ring));expect(o.orbitRPM).toBeCloseTo(30*Math.abs(m.carrier));
  expect(d.axis).toBeCloseTo((d.wheelTeeth+state.pinionTeeth)*state.module/2);if(concentric)expect(d.axis).toBeCloseTo((d.innerWheelTeeth+d.innerPinionTeeth)*state.module/2);
 }
});
it('leaves the source recipe unchanged and returns no candidates for invalid geometry',()=>{
 const s=defaultSideDrive(),before=JSON.stringify(s);sideDriveRatioOptions(s);expect(JSON.stringify(s)).toBe(before);expect(sideDriveRatioOptions({...s,diameter:1})).toEqual([]);expect(sideDriveRatioPresets([])).toEqual([]);
});
