// @vitest-environment jsdom
import {beforeAll,afterEach,it,expect,vi} from 'vitest';
import manifoldModule,{type Manifold,type ManifoldToplevel} from 'manifold-3d';
import * as mounts from '@/lib/shadowbox/mountObject';
import * as display from '@/lib/planetary/carrierDisplay';
import {buildAxialCartridgeShape} from '@/lib/planetary/axialCartridge';
import {defaultCarrierGearbox} from '@/lib/planetary/axialCartridgeModel';
import type {WorkplaneShape} from '@/types/layerling';
let r:ManifoldToplevel;beforeAll(async()=>{r=await manifoldModule();r.setup();});
afterEach(()=>vi.restoreAllMocks());
const fixedRoles=new Set(['housing','lid','display-frame','guide','guide-bolt','input-knob','crank-grip','planet-cap']);
const movingRoles=new Set(['carrier','motion-slider','motion-rod','artwork','artwork-screw']);
const deleted=(body:Manifold)=>(body as Manifold&{isDeleted():boolean}).isDeleted();
it.each(['none','cam','slider-crank'] as const)('mounts each stationary body once and retains every exact pair: %s',mode=>{
 const mount=mounts.mountObjectSolid,add=display.addCarrierDisplay;
 const records:{source:WorkplaneShape;body:Manifold;overlaps:Manifold[]}[]=[];let checked:WorkplaneShape[]=[];
 vi.spyOn(mounts,'mountObjectSolid').mockImplementation((source,runtime)=>{
  const body=mount(source,runtime),record={source,body,overlaps:[] as Manifold[]},intersect=body.intersect.bind(body);records.push(record);
  body.intersect=(other:Manifold)=>{const overlap=intersect(other);record.overlaps.push(overlap);return overlap;};return body;
 });
 vi.spyOn(display,'addCarrierDisplay').mockImplementation((...args)=>{checked=add(...args);return checked;});
 buildAxialCartridgeShape({...defaultCarrierGearbox(),displayDeck:true,outputMotion:mode},r,'scoped-check');
 const moving=checked.filter(p=>movingRoles.has(p.axialCartridgeRole!)),fixed=checked.filter(p=>fixedRoles.has(p.axialCartridgeRole!));
 expect(moving.length).toBeGreaterThan(0);expect(fixed.length).toBeGreaterThan(0);
 for(const p of [...moving,...fixed]){const mounted=records.filter(v=>v.source===p);expect(mounted).toHaveLength(1);expect(deleted(mounted[0].body)).toBe(true);}
 for(const p of moving){const record=records.find(v=>v.source===p)!;expect(record.overlaps).toHaveLength(fixed.length);expect(record.overlaps.every(deleted)).toBe(true);}
},30000);
it.each(['mount','intersection'] as const)('releases retained bodies when a later %s fails',failure=>{
 const mount=mounts.mountObjectSolid,owned:Manifold[]=[],overlaps:Manifold[]=[];let validating=false,injected=false;
 vi.spyOn(mounts,'mountObjectSolid').mockImplementation((source,runtime)=>{
  // This is the first immutable final housing encountered by the pair loop,
  // after geometry construction. Fail on the next fixed mount or overlap.
  if(source.name==='Fixed housing, backdrop and motion guide')validating=true;
  if(validating&&failure==='mount'&&source.axialCartridgeRole==='lid'){injected=true;throw Error('Injected stationary mount failure');}
  const body=mount(source,runtime);if(validating)owned.push(body);
  if(source.name==='Carrier deck with eccentric cam'&&failure==='intersection'){
   owned.push(body);const intersect=body.intersect.bind(body);
   body.intersect=(other:Manifold)=>{const overlap=intersect(other);overlaps.push(overlap);overlap.volume=()=>{injected=true;throw Error('Injected exact query failure');};return overlap;};
  }
  return body;
 });
 expect(()=>buildAxialCartridgeShape({...defaultCarrierGearbox(),displayDeck:true,outputMotion:'cam'},r,'scoped-error')).toThrow(/Injected/);
 expect(injected).toBe(true);expect(owned.length).toBeGreaterThan(0);expect(owned.every(deleted)).toBe(true);expect(overlaps.every(deleted)).toBe(true);
},30000);
