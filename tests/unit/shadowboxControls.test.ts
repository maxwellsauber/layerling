// @vitest-environment jsdom
import {act,createElement,useState} from 'react';
import {createRoot,type Root} from 'react-dom/client';
import {afterEach,beforeAll,it,expect,vi} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {ShadowboxInspectorBody} from '@/components/workplane/ShadowboxControls';
import {makeShapeFromAsset,shadowboxAsset} from '@/lib/shapeCatalog';
import type {WorkplaneShape} from '@/types/layerling';
let runtime:ManifoldToplevel,root:Root,container:HTMLDivElement,latest:WorkplaneShape;
vi.mock('@/lib/editorMeshCore',async original=>({...await original<typeof import('@/lib/editorMeshCore')>(),getManifoldRuntime:()=>Promise.resolve(runtime)}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?:boolean}).IS_REACT_ACT_ENVIRONMENT=true;
beforeAll(async()=>{runtime=await manifoldModule();runtime.setup();});
afterEach(()=>{act(()=>root?.unmount());container?.remove();});
function mount(sketchSources:WorkplaneShape[]=[],patch:Partial<NonNullable<WorkplaneShape['shadowbox']>>={},saved:Partial<WorkplaneShape>={}){const initial={...makeShapeFromAsset(shadowboxAsset),...saved};initial.shadowbox={...initial.shadowbox!,...patch};initial.x=31;initial.z=-14;initial.rotation=22;
 function Wrapper(){const [value,set]=useState(initial);latest=value;return createElement(ShadowboxInspectorBody,{shape:value,disabled:false,sketchSources,onUpdate:patch=>set(old=>({...old,...patch}))});}
 container=document.createElement('div');document.body.append(container);root=createRoot(container);act(()=>root.render(createElement(Wrapper)));
}
async function settle(){await act(async()=>{await new Promise(resolve=>setTimeout(resolve,400));});}
const tab=(name:string)=>act(()=>container.querySelector<HTMLButtonElement>(`[role=tab][id$="-${name}"]`)!.click());
it('generates native parts automatically and preserves placement when changing preview',async()=>{
 mount();await settle();expect(latest.shadowbox?.generatedFor).toBeTruthy();expect(latest.groupedShapes).toHaveLength(4);expect(latest.x).toBe(31);expect(latest.rotation).toBe(22);expect(container.querySelector('[role=alert]')).toBeNull();
 const key=latest.shadowbox!.generatedFor;
 tab('Preview');const select=container.querySelector<HTMLSelectElement>('[aria-label=View]')!;
 act(()=>{select.value='exploded';select.dispatchEvent(new Event('change',{bubbles:true}));});await settle();
 expect(latest.shadowbox!.view).toBe('exploded');expect(latest.shadowbox!.generatedFor).toBe(key);expect(latest.x).toBe(31);expect(container.querySelector('[role=alert]')).toBeNull();
},30_000);
it('uses native tabs, compact help and persistent manufacturing actions',()=>{
 mount();expect(container.querySelectorAll('[role=tab]')).toHaveLength(5);expect(container.querySelectorAll('[role=tabpanel]')).toHaveLength(1);
 tab('Assembly');expect(container.querySelector('[aria-label="Help: Cut clearance per side (mm)"]')?.getAttribute('data-help')).toContain('0.4 mm smaller');
 expect(container.querySelector('footer.terrain-generation-footer button.primary')?.textContent).toBe('Export Bambu project');expect(container.querySelector('[aria-label="Export printer"]')).toBeNull();
});

it('copies a grown Silhouette layer through the native sketch chooser',async()=>{
 const source:WorkplaneShape={id:'silhouette-1',name:'Silhouette 1',kind:'mesh',color:'#ffffff',x:0,z:0,elevation:0,width:40,depth:20,height:2,size:40,rotation:0,sketchOperation:'extrude',sketchProfile:{
  points:[{id:'a',x:-20,z:-10},{id:'b',x:20,z:-10},{id:'c',x:20,z:10},{id:'d',x:-20,z:10}],
  segments:['a','b','c','d'].map((id,i,all)=>({id:'s'+i,startId:id,endId:all[(i+1)%4],kind:'line'})),stroke:{width:3,align:'grow',join:'round',cap:'flat'},silhouette:true}};
 const before=structuredClone(source);mount([source]);await settle();
 const select=container.querySelector<HTMLSelectElement>('[aria-label="Copy sketch outline"]')!;
 await act(async()=>{select.value=source.id;select.dispatchEvent(new Event('change',{bubbles:true}));await Promise.resolve();});await settle();
 expect(latest.shadowbox!.profile!.name).toBe('Silhouette 1');expect(latest.shadowbox!.profile!.points.length).toBeGreaterThan(4);expect(container.querySelector('[role=alert]')).toBeNull();expect(source).toEqual(before);
},30_000);

it('offers independent outside and rear textures in Extras and regenerates their settings',async()=>{
 mount();await settle();tab('Extras');
 for(const name of ['Texture outside walls','Texture facing acrylic']){
  const label=[...container.querySelectorAll('label')].find(p=>p.textContent===name)!;
  act(()=>label.querySelector<HTMLInputElement>('input')!.click());await settle();
  expect(container.querySelector('[role=alert]')).toBeNull();
 }
 expect(latest.shadowbox!.wallTexture!.enabled).toBe(true);expect(latest.shadowbox!.rearTexture!.enabled).toBe(true);
 expect(latest.shadowbox!.wallTexture!.pattern).toBe('knurl');expect(latest.shadowbox!.rearTexture!.pattern).toBe('knurl');
},60_000);

it('keeps the mesh while manual edits are pending and regenerates on request',async()=>{
 mount();await settle();const before=latest.groupedShapes,oldKey=latest.shadowbox!.generatedFor;
 const auto=[...container.querySelectorAll('label')].find(p=>p.textContent==='Update on change')!;
 act(()=>auto.querySelector<HTMLInputElement>('input')!.click());await settle();
 tab('Assembly');const seating=container.querySelector<HTMLSelectElement>('[aria-label="Front seating"]')!;
 act(()=>{seating.value='raised';seating.dispatchEvent(new Event('change',{bubbles:true}));});await settle();
 expect(latest.shadowbox!.frontSeating).toBe('raised');expect(latest.shadowbox!.generatedFor).toBe(oldKey);expect(latest.groupedShapes).toBe(before);expect(container.textContent).toContain('Changes pending');
 const regenerate=[...container.querySelectorAll('button')].find(p=>p.textContent==='Regenerate')!;
 act(()=>regenerate.click());await settle();
 expect(latest.shadowbox!.generatedFor).not.toBe(oldKey);expect(container.querySelector('[role=alert]')).toBeNull();expect(container.textContent).toContain('Up to date');
},30_000);
it('offers an on-top rim alongside flush and legacy raised seating',async()=>{
 mount();await settle();tab('Assembly');const seating=container.querySelector<HTMLSelectElement>('[aria-label="Front seating"]')!;
 expect([...seating.options].map(p=>p.value)).toEqual(['flush','on-top','raised']);
 act(()=>{seating.value='on-top';seating.dispatchEvent(new Event('change',{bubbles:true}));});await settle();
 expect(latest.shadowbox!.frontSeating).toBe('on-top');expect(container.querySelector('[role=alert]')).toBeNull();expect(container.querySelector('[aria-label="Help: Front seating"]')?.getAttribute('data-help')).toContain('supporting slope seated inside');
},30_000);
it('previews hanger sliders immediately without regenerating the box',async()=>{
 mount();await settle();const auto=[...container.querySelectorAll('label')].find(p=>p.textContent==='Update on change')!;act(()=>auto.querySelector<HTMLInputElement>('input')!.click());await settle();
 tab('Extras');const hanger=[...container.querySelectorAll('label')].find(p=>p.textContent?.startsWith('Rear keyhole'))!;act(()=>hanger.querySelector<HTMLInputElement>('input')!.click());await settle();
 const placement=container.querySelector<HTMLSelectElement>('[aria-label="Hanger placement"]')!;act(()=>{placement.value='manual';placement.dispatchEvent(new Event('change',{bubbles:true}));});await settle();
 const key=latest.shadowbox!.generatedFor,mesh=latest.groupedShapes,slider=container.querySelector<HTMLInputElement>('[aria-label="Hanger X (mm)"]')!;
 expect(slider.type).toBe('range');expect(container.querySelector('[aria-label="Hanger Y (mm)"]')?.getAttribute('type')).toBe('range');
 act(()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(slider,'12');slider.dispatchEvent(new Event('input',{bubbles:true}));});
 expect(container.querySelector('[aria-label="Live hanger placement preview"] [data-hanger-x]')?.getAttribute('data-hanger-x')).toBe('12');await settle();
 expect(latest.shadowbox!.hangerX).toBe(12);expect(latest.shadowbox!.generatedFor).toBe(key);expect(latest.groupedShapes).toBe(mesh);
 act(()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(slider,slider.max);slider.dispatchEvent(new Event('input',{bubbles:true}));});
 expect(container.textContent).toContain('Too close to the edge');
},30_000);

it('shows hanger positioning before the first manual generation',async()=>{
 mount([],{autoUpdate:false,hanger:true,hangerPlacement:'manual'});await settle();tab('Extras');
 expect(latest.shadowbox!.generatedFor).toBeUndefined();expect(container.querySelector('[aria-label="Live hanger placement preview"]')).not.toBeNull();expect(container.querySelector('[aria-label="Hanger X (mm)"]')?.getAttribute('type')).toBe('range');
},30_000);
it('previews individual mount positions with one shared set of dimensions',async()=>{
 const attributes={offset:0,diameter:12,screwDiameter:6,pitch:1.5};mount([],{autoUpdate:false,mounts:[{id:'left',x:-15,y:0,...attributes},{id:'right',x:15,y:0,...attributes}]});await settle();tab('Extras');
 expect(container.querySelectorAll('[aria-label="Boss diameter (mm)"]')).toHaveLength(1);expect(container.querySelector('[aria-label="Live mounting point placement preview"]')).not.toBeNull();
 const slider=container.querySelector<HTMLInputElement>('[aria-label="Mount X (mm)"]')!;expect(slider.type).toBe('range');
 act(()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(slider,'-20');slider.dispatchEvent(new Event('input',{bubbles:true}));});
 expect(container.querySelector('[data-mount-id="left"]')?.getAttribute('data-mount-x')).toBe('-20');await settle();expect(latest.shadowbox!.mounts!.map(m=>m.x)).toEqual([-20,15]);expect(latest.shadowbox!.generatedFor).toBeUndefined();
 const diameter=container.querySelector<HTMLInputElement>('[aria-label="Boss diameter (mm)"]')!;
 act(()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(diameter,'16');diameter.dispatchEvent(new Event('input',{bubbles:true}));});act(()=>diameter.dispatchEvent(new FocusEvent('focusout',{bubbles:true})));await settle();
 expect(latest.shadowbox!.mounts!.map(m=>m.diameter)).toEqual([16,16]);expect(latest.shadowbox!.mounts!.map(m=>m.x)).toEqual([-20,15]);
 const add=[...container.querySelectorAll('button')].find(b=>b.textContent==='Add mounting point')!;act(()=>add.click());await settle();expect(latest.shadowbox!.mounts).toHaveLength(3);expect(latest.shadowbox!.mounts![2].diameter).toBe(16);
},30_000);
it('copies an object, constrains its mounts and moves its placement without generation',async()=>{
 const source:WorkplaneShape={id:'holder',name:'Bracelet holder',kind:'box',color:'#aabbcc',x:50,z:20,elevation:0,width:40,depth:30,height:12,size:40,rotation:0},before=structuredClone(source);
 mount([source],{autoUpdate:false});await settle();tab('Extras');const chooser=container.querySelector<HTMLSelectElement>('[aria-label="Object to mount"]')!;
 act(()=>{chooser.value='holder';chooser.dispatchEvent(new Event('change',{bubbles:true}));});await settle();
 expect(latest.shadowbox!.mountObject!.source.name).toBe('Bracelet holder');expect(container.querySelector('[aria-label="Live object placement preview"]')).not.toBeNull();
 act(()=>[...container.querySelectorAll('button')].find(p=>p.textContent==='Add mounting point')!.click());await settle();
 const mountX=container.querySelector<HTMLInputElement>('[aria-label="Mount X (mm)"]')!;act(()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(mountX,'20');mountX.dispatchEvent(new Event('input',{bubbles:true}));});await settle();
 expect(latest.shadowbox!.mounts![0].x).toBeLessThan(15);const localX=latest.shadowbox!.mounts![0].x;
 const objectX=container.querySelector<HTMLInputElement>('[aria-label="Object X (mm)"]')!;act(()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(objectX,'10');objectX.dispatchEvent(new Event('input',{bubbles:true}));});await settle();
 expect(latest.shadowbox!.mountObject!.x).toBe(10);expect(latest.shadowbox!.mounts![0].x).toBe(localX);expect(source).toEqual(before);
 const attachment=container.querySelector<HTMLSelectElement>('[aria-label="Attachment"]')!;act(()=>{attachment.value='both';attachment.dispatchEvent(new Event('change',{bubbles:true}));});await settle();expect(latest.shadowbox!.mountObject!.mode).toBe('both');expect(container.querySelector('[aria-label="Locating recess depth (mm)"]')).not.toBeNull();
},30_000);
it('adds a Patties internal layer and copies native pattern settings without changing the source',async()=>{
 const source:WorkplaneShape={id:'patties-source',name:'My warp grid',kind:'patties',color:'#aabbcc',x:0,z:0,elevation:0,width:80,depth:80,height:2,size:80,rotation:0,patties:{pattern:'warp',count:7,gap:1.6,bulge:65}},before=structuredClone(source);
 mount([source],{autoUpdate:false});await settle();tab('Extras');act(()=>[...container.querySelectorAll('button')].find(b=>b.textContent==='Add internal layer')!.click());await settle();
 const material=container.querySelector<HTMLSelectElement>('[aria-label="Layer 1 material"]')!;act(()=>{material.value='patties';material.dispatchEvent(new Event('change',{bubbles:true}));});await settle();
 expect(latest.shadowbox!.layerOptions![0]!.mode).toBe('patties');const patterns=container.querySelector<HTMLSelectElement>('[aria-label="Insert pattern"]')!;expect(patterns.options).toHaveLength(14);
 const copy=container.querySelector<HTMLSelectElement>('[aria-label="Copy Patties settings"]')!;act(()=>{copy.value=source.id;copy.dispatchEvent(new Event('change',{bubbles:true}));});await settle();
 expect(latest.shadowbox!.layerOptions![0]!.patties).toMatchObject({pattern:'warp',count:7,gap:1.6,bulge:65,mode:'stencil',outline:'rectangle'});expect(source).toEqual(before);
 act(()=>{patterns.value='motif';patterns.dispatchEvent(new Event('change',{bubbles:true}));});await settle();expect(container.querySelector('[data-testid="patties-motif-load"]')).not.toBeNull();
 act(()=>[...container.querySelectorAll('button')].find(b=>b.textContent==='Add internal layer')!.click());await settle();expect(latest.shadowbox!.layerOptions).toHaveLength(2);
 act(()=>[...container.querySelectorAll('button')].find(b=>b.textContent==='Remove layer 1')!.click());await settle();expect(latest.shadowbox!.layers).toHaveLength(1);expect(latest.shadowbox!.layerOptions).toEqual([null]);
},30_000);

it('does not rebuild an up-to-date saved box merely when reopening its inspector',async()=>{
 const worker=await import('@/lib/geometryWorker'),build=vi.spyOn(worker,'shadowboxOffThread');
 try{mount();await settle();const saved=latest;expect(build).toHaveBeenCalledTimes(1);
 act(()=>root.unmount());container.remove();build.mockClear();mount([],{},saved);await settle();
 expect(build).not.toHaveBeenCalled();expect(latest.groupedShapes).toBe(saved.groupedShapes);expect(container.textContent).toContain('Up to date');
 }finally{build.mockRestore();}
},30_000);
