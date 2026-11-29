// @vitest-environment jsdom
import { act, createElement, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import manifoldModule, { type ManifoldToplevel } from 'manifold-3d';
import { TerrainControls } from '@/components/workplane/TerrainControls';
import { makeShapeFromAsset, terrainAsset } from '@/lib/shapeCatalog';
import { manufacture } from '@/lib/terrain/manufacturing';
import { defaultTerrain, validateTerrain } from '@/lib/terrain/model';
import type { WorkplaneShape } from '@/types/layerling';
const mocks=vi.hoisted(()=>({search:vi.fn(),generate:vi.fn(),features:vi.fn(),elevation:vi.fn()}));
vi.mock('@/lib/terrain/acquisition',async importOriginal=>({...await importOriginal<typeof import('@/lib/terrain/acquisition')>(),searchPlaces:mocks.search,fetchElevation:mocks.elevation}));
vi.mock('@/lib/geometryWorker',()=>({terrainOffThread:mocks.generate}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?:boolean}).IS_REACT_ACT_ENVIRONMENT=true;
let root:Root|undefined,container:HTMLDivElement,runtime:ManifoldToplevel,latest:WorkplaneShape,updates:number;
beforeAll(async()=>{runtime=await manifoldModule();runtime.setup();});
afterEach(()=>{act(()=>root?.unmount());container?.remove();vi.clearAllMocks();localStorage.clear();});
function dem(){return {columns:3,rows:3,elevations:[100,120,110,130,190,140,110,130,120],area:{...defaultTerrain().settings.area},attribution:'Synthetic UI regression fixture only',acquired:'2026-11-24'};}
function mount(withDem=false){
 const shape=makeShapeFromAsset(terrainAsset);shape.x=17;shape.z=-12;shape.rotation=23;updates=0;
 if(withDem){shape.terrain=defaultTerrain();shape.terrain.settings.resolution=9;shape.terrain.source={dem:dem()};}
 function Wrapper(){const [current,setCurrent]=useState(shape);latest=current;return createElement(TerrainControls,{shape:current,disabled:false,onUpdate:patch=>{updates++;setCurrent(old=>({...old,...patch}));}});}
 container=document.createElement('div');document.body.append(container);root=createRoot(container);act(()=>root!.render(createElement(Wrapper)));
}
function button(name:string){return [...document.querySelectorAll('button')].find(b=>b.textContent?.trim()===name)!;}
function tab(name:string){act(()=>document.querySelector<HTMLButtonElement>(`[role=tab][id$="-${name}"]`)!.click());}
function type(label:string,value:string){const input=document.querySelector<HTMLInputElement>(`[aria-label="${label}"]`)!;act(()=>{input.focus();Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(input,value);input.dispatchEvent(new Event('input',{bubbles:true}));});return input;}
function choose(label:string,value:string){const select=document.querySelector<HTMLSelectElement>(`[aria-label="${label}"]`)!;act(()=>{select.value=value;select.dispatchEvent(new Event('change',{bubbles:true}));});}
async function file(label:string,name:string,data:unknown){const input=document.querySelector<HTMLInputElement>(`[aria-label="${label}"]`)!;Object.defineProperty(input,'files',{configurable:true,value:[{name,size:1000,text:async()=>JSON.stringify(data)}]});await act(async()=>input.dispatchEvent(new Event('change',{bubbles:true})));}
const geojson={type:'FeatureCollection',features:[{type:'Feature',id:'way/123',properties:{building:'yes',height:'9'},geometry:{type:'Polygon',coordinates:[[[-71.782,42.160],[-71.781,42.160],[-71.781,42.161],[-71.782,42.161],[-71.782,42.160]]]}}]};
describe('native tabbed terrain controls',()=>{
 it('has six tabs, only mounts one page, and keeps generation controls outside it',()=>{
  mount(true);expect(document.querySelectorAll('[role=tab]')).toHaveLength(6);
  const footer=container.querySelector('footer')!;const initial=latest.terrain;
  for(const name of ['Terrain','Features','Frame','Output','Advanced','Map']){tab(name);expect(document.querySelectorAll('[role=tabpanel]')).toHaveLength(1);expect(footer.contains(button('Regenerate terrain and features'))).toBe(true);}
  expect(latest.terrain).toBe(initial);expect(updates).toBe(0);expect(mocks.generate).not.toHaveBeenCalled();expect(mocks.elevation).not.toHaveBeenCalled();expect(mocks.features).not.toHaveBeenCalled();
 });
 it('edits the frame and acrylic using native fields without fetching or losing source data',()=>{
  mount(true);const source=latest.terrain!.source;tab('Frame');
  act(()=>container.querySelector<HTMLInputElement>('[aria-label="Enable display frame"]')!.click());
  expect(latest.terrain!.settings.frame.enabled).toBe(true);expect(container.textContent).toContain('Acrylic cover');
  const input=type('Acrylic thickness (mm)','4');act(()=>input.blur());
  expect(latest.terrain!.settings.frame.acrylicThickness).toBe(4);expect(latest.terrain!.source).toBe(source);
  act(()=>container.querySelector<HTMLInputElement>('[aria-label="Keyhole wall hanger"]')!.click());
  expect(latest.terrain!.settings.frame.wallHanger).toBe(true);expect(latest.terrain!.settings.frame.profileWidth).toBeGreaterThanOrEqual(20);
  act(()=>container.querySelector<HTMLInputElement>('[aria-label="Right (east) hanger"]')!.click());
  expect(latest.terrain!.settings.frame.hangerEdges).toEqual(['north','east']);
  act(()=>container.querySelector<HTMLInputElement>('[aria-label="Top (north) hanger"]')!.click());
  expect(latest.terrain!.settings.frame.hangerEdges).toEqual(['east']);
  const railInput=type('Maximum frame rail length (mm)','350');act(()=>railInput.blur());
  expect(latest.terrain!.settings.frame.maxRailLength).toBe(350);
  expect(container.textContent).toContain('four continuous sides with no mid-side seams');
  expect(mocks.elevation).not.toHaveBeenCalled();expect(mocks.generate).not.toHaveBeenCalled();
 });
 it('edits rounded print corners without refetching geographic data',()=>{
  mount(true);const source=latest.terrain!.source;tab('Output');
  const input=type('Corner radius (mm)','3');act(()=>input.blur());
  expect(latest.terrain!.settings.cornerRadius).toBe(3);expect(latest.terrain!.source).toBe(source);expect(mocks.elevation).not.toHaveBeenCalled();expect(mocks.generate).not.toHaveBeenCalled();
 });
 it('removes automatic Overpass controls and links the exact current crop',()=>{
  mount();expect(container.textContent).not.toContain('Fetch/update map features');expect(container.querySelector('[aria-label="Overpass endpoint"]')).toBeNull();
  expect(new URL(container.querySelector<HTMLAnchorElement>('a[href*="overpass-turbo"]')!.href).searchParams.get('Q')).toContain('way[highway]');
  expect(button('Import Map Data').disabled).toBe(false);expect(mocks.features).not.toHaveBeenCalled();
 });
 it('searches in the floating dialog and commits only with Apply',async()=>{
  mocks.search.mockResolvedValue([{name:'Singletary Lake Boat Ramp',latitude:42.1698512,longitude:-71.7808478}]);mount();const before=latest.terrain;
  act(()=>button('Edit Geographic Area').click());type('Terrain place search','Lake Singletary Massachusetts');await act(async()=>document.querySelector('form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
  expect(mocks.search).toHaveBeenCalledWith('Lake Singletary Massachusetts',expect.any(AbortSignal),'https://photon.komoot.io/api/');
  act(()=>button('Singletary Lake Boat Ramp').click());expect(latest.terrain).toBe(before);
  act(()=>button('Apply Selection').click());expect(latest.terrain!.settings.area.latitude).toBe(42.1698512);expect(document.querySelector('[role=dialog]')).toBeNull();
 });
 it('cancels draft crop edits and preview changes without history or source mutations',()=>{
  mount(true);const before=latest.terrain;act(()=>button('Edit Geographic Area').click());act(()=>button('Smaller crop').click());
  const shading=[...document.querySelectorAll('label')].find(l=>l.textContent==='Elevation')?.querySelector('input');act(()=>shading?.click());
  act(()=>button('Cancel').click());expect(latest.terrain).toBe(before);expect(updates).toBe(0);
 });
 it('applies a smaller crop while retaining downloaded coverage',()=>{
  mount(true);const source=latest.terrain!.source;act(()=>button('Edit Geographic Area').click());act(()=>button('Smaller crop').click());act(()=>button('Apply Selection').click());
  expect(latest.terrain!.settings.area.width).toBe(2000);expect(latest.terrain!.source).toBe(source);expect(latest.terrain!.settings.width/latest.terrain!.settings.depth).toBeCloseTo(2500/3200);
 });
 it('shows search failure in the dialog and permits retry',async()=>{
  mocks.search.mockRejectedValue(new Error('Service is temporarily unavailable'));mount();act(()=>button('Edit Geographic Area').click());await act(async()=>document.querySelector('form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
  expect(document.querySelector('[role=dialog] [role=alert]')?.textContent).toContain('Service is temporarily unavailable');expect(button('Search places').disabled).toBe(false);
 });
 it('regenerates through the worker without losing placement, source or active tab',async()=>{
  mocks.generate.mockImplementation(async(state,id)=>manufacture(state,id,runtime));mount(true);tab('Output');const source=latest.terrain!.source;
  await act(async()=>button('Regenerate terrain and features').click());expect(latest.groupedShapes?.map(s=>s.name)).toEqual(['3D Print','Laser Cut']);expect(latest.x).toBe(17);expect(latest.z).toBe(-12);expect(latest.rotation).toBe(23);expect(latest.terrain!.source).toBe(source);expect(document.querySelector('[role=tab][aria-selected=true]')?.textContent).toBe('Output');
 });
 it('preserves data when applying presets, with no downloads or generation',()=>{
  mount(true);const source=latest.terrain!.source;choose('Generation preset','Lake Map');expect(latest.terrain!.settings.features.water.enabled).toBe(true);expect(latest.terrain!.settings.features.buildings.enabled).toBe(false);expect(latest.terrain!.source).toBe(source);
  choose('Generation preset','Layered Laser Map');expect(latest.terrain!.settings.mode).toBe('laser');expect(latest.terrain!.settings.layers).toBe(8);expect(mocks.generate).not.toHaveBeenCalled();expect(mocks.elevation).not.toHaveBeenCalled();
 });
 it('only shows manufacturing controls for the current output mode',()=>{
  mount(true);tab('Output');choose('Output mode','laser');expect(document.querySelector('[aria-label="Base thickness (mm)"]')).toBeNull();expect(document.querySelector('[aria-label="Material thickness (mm)"]')).not.toBeNull();
  choose('Output mode','print');expect(document.querySelector('[aria-label="Material thickness (mm)"]')).toBeNull();expect(document.querySelector('[aria-label="Base thickness (mm)"]')).not.toBeNull();
 });
 it('imports and clears maps before elevation, validates and retains them when a DEM is added',async()=>{
  mount();await file('Import map features','map.geojson',geojson);expect(latest.terrain!.mapData!.features).toHaveLength(1);expect(()=>validateTerrain(latest.terrain)).not.toThrow();expect(button('Regenerate terrain and features').disabled).toBe(true);
  tab('Advanced');await file('Import terrain DEM','test-dem.json',dem());expect(latest.terrain!.source!.features).toHaveLength(1);expect(latest.terrain!.mapData).toBeUndefined();expect(button('Regenerate terrain and features').disabled).toBe(false);
  tab('Map');act(()=>button('Clear map data').click());expect(latest.terrain!.source!.features).toBeUndefined();expect(latest.terrain!.source!.dem).toBeDefined();
 });
 it('generates buildings and laser engraving from imported GeoJSON',async()=>{
  mount(true);const before=latest.terrain!.source!.dem;await file('Import map features','map.geojson',geojson);expect(latest.terrain!.source!.dem).toBe(before);
  mocks.generate.mockImplementation(async(state,id)=>manufacture(state,id,runtime));await act(async()=>button('Regenerate terrain and features').click());
  expect(latest.groupedShapes?.map(s=>s.name)).toEqual(['3D Print','Laser Cut']);expect(latest.groupedShapes![0].groupedShapes!.length).toBeGreaterThan(1);expect(latest.groupedShapes![1].groupedShapes!.some(s=>s.terrainVectors?.length)).toBe(true);
 });
 it('retains disabled feature values and provides bulk actions',()=>{
  mount(true);tab('Features');const height=latest.terrain!.settings.features.buildings.height;act(()=>button('Disable all').click());expect(latest.terrain!.settings.features.buildings.enabled).toBe(false);expect(latest.terrain!.settings.features.buildings.height).toBe(height);expect(document.querySelector('[aria-label="Building representation"]')).toBeNull();act(()=>button('Restore defaults').click());expect(latest.terrain!.settings.features.buildings.enabled).toBe(true);
 });
 it('unlocks generation after cancelling a worker that never returns',async()=>{
  mocks.generate.mockImplementation(()=>new Promise(()=>{}));mount(true);await act(async()=>button('Regenerate terrain and features').click());await act(async()=>button('Cancel request').click());expect(button('Regenerate terrain and features').disabled).toBe(false);
  mocks.generate.mockImplementation(async(state,id)=>manufacture(state,id,runtime));await act(async()=>button('Regenerate terrain and features').click());expect(latest.groupedShapes).toHaveLength(2);
 });
 it('shows a generation failure once in the persistent footer and keeps previous geometry',async()=>{
  mocks.generate.mockImplementation(async(state,id)=>manufacture(state,id,runtime));mount(true);await act(async()=>button('Regenerate terrain and features').click());const geometry=latest.groupedShapes;
  mocks.generate.mockRejectedValue(new Error('Test kernel failure'));await act(async()=>button('Regenerate terrain and features').click());expect(document.querySelectorAll('[role=alert]')).toHaveLength(1);expect(container.querySelector('footer [role=alert]')?.textContent).toContain('Test kernel failure');expect(latest.groupedShapes).toBe(geometry);
 });
});
