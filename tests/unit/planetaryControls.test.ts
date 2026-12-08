// @vitest-environment jsdom
import {act,createElement,useState} from 'react';
import {createRoot,type Root} from 'react-dom/client';
import {afterEach,beforeAll,describe,it,expect,vi} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {PlanetaryInspectorBody} from '@/components/workplane/PlanetaryControls';
import {defaultPlanetary,planetaryKey} from '@/lib/planetary/model';
import {buildPlanetary} from '@/lib/planetary/geometry';
import {getMotionPreview,setMotionPreview,clearMotionPreview} from '@/lib/planetary/motionPreview';
import {defaultPlanetaryPrint,profileFromPlanetary,applyPlanetaryPrint,readPlanetaryPrintProfiles,savePlanetaryPrintProfile,planetaryPrintWarnings} from '@/lib/planetary/manufacturing';
import type {WorkplaneShape} from '@/types/layerling';
const downloaded=vi.hoisted(()=>vi.fn());
vi.mock('@/lib/backupDownload',()=>({downloadBackup:downloaded}));
const generated=vi.hoisted(()=>vi.fn());
const exampleProject=vi.hoisted(()=>vi.fn());
const insertExample=vi.hoisted(()=>vi.fn());
const generatedCartridge=vi.hoisted(()=>vi.fn());
const generatedDrive=vi.hoisted(()=>vi.fn());
const calibrationProject=vi.hoisted(()=>vi.fn());
const motionCheck=vi.hoisted(()=>vi.fn());
const axialCheck=vi.hoisted(()=>vi.fn());
vi.mock('@/lib/geometryWorker',()=>({planetaryOffThread:generated,sideDriveOffThread:generatedDrive,axialCartridgeOffThread:generatedCartridge,planetaryAxialCheckOffThread:axialCheck,planetaryCheckOffThread:motionCheck,planetaryCalibrationOffThread:calibrationProject,planetaryExampleOffThread:exampleProject}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?:boolean}).IS_REACT_ACT_ENVIRONMENT=true;
let r:ManifoldToplevel,root:Root|undefined,container:HTMLDivElement|undefined,latest:WorkplaneShape,replaceShape:(shape:WorkplaneShape)=>void;
beforeAll(async()=>{r=await manifoldModule();r.setup();generated.mockImplementation(async(state,id)=>buildPlanetary(state,id,r));});
afterEach(()=>{act(()=>root?.unmount());container?.remove();localStorage.clear();downloaded.mockClear();generated.mockClear();exampleProject.mockReset();calibrationProject.mockReset();generatedDrive.mockReset();generatedCartridge.mockReset();motionCheck.mockReset();insertExample.mockReset();clearMotionPreview('ui');});
function mount(initial=buildPlanetary(defaultPlanetary(),'ui'),sources:WorkplaneShape[]=[]){
 function Wrapper(){const [shape,set]=useState(initial);latest=shape;replaceShape=next=>set(next);return createElement(PlanetaryInspectorBody,{shape,disabled:false,sources,onInsertExample:insertExample,onUpdate:patch=>set(old=>({...old,...patch}))});}
 container=document.createElement('div');document.body.append(container);root=createRoot(container);act(()=>root!.render(createElement(Wrapper)));
}
const tab=(name:string)=>act(()=>Array.from(container!.querySelectorAll<HTMLButtonElement>('[role=tab]')).find(p=>p.textContent===name)!.click());
describe('focused planetary inspector',()=>{
 it('inserts generated examples through the editor callback without downloading',async()=>{
  const bytes=new Uint8Array([1,2,3]);exampleProject.mockResolvedValue(bytes);insertExample.mockResolvedValue(undefined);
  mount();tab('Print');
  await act(async()=>{Array.from(container!.querySelectorAll('button')).find(p=>p.textContent==='Insert hand crank')!.click();});
  expect(exampleProject).toHaveBeenCalledWith('hand-crank');expect(insertExample).toHaveBeenCalledWith(bytes);
 });
 it('inserts a complete kit copy with explicit running clearances without changing the current rotor',async()=>{
  const bytes=new Uint8Array([4,5,6]);exampleProject.mockResolvedValue(bytes);insertExample.mockResolvedValue(undefined);
  mount();const before=JSON.stringify(latest);tab('Motion');
  await act(async()=>{Array.from(container!.querySelectorAll('button')).find(p=>p.textContent==='Insert printable full crank kit')!.click();});
  expect(exampleProject).toHaveBeenCalledWith('full-crank-kit',expect.objectContaining({center:'solid',crank:expect.objectContaining({kit:{radialClearance:.25,axialClearance:.4}})}));
  expect(insertExample).toHaveBeenCalledWith(bytes);expect(JSON.stringify(latest)).toBe(before);
 });
 it('does not insert an example after its inspector has been closed',async()=>{
  let finish!:(bytes:Uint8Array)=>void;exampleProject.mockReturnValue(new Promise<Uint8Array>(resolve=>{finish=resolve;}));
  mount();tab('Print');act(()=>Array.from(container!.querySelectorAll('button')).find(p=>p.textContent==='Insert classic')!.click());
  act(()=>root!.unmount());root=undefined;
  await act(async()=>{finish(new Uint8Array([1]));await Promise.resolve();});
  expect(insertExample).not.toHaveBeenCalled();
 });
 it('runs axial probes from Make and labels the sampled result',async()=>{
  axialCheck.mockResolvedValue({planets:[{id:'planet-1',name:'Planet 1',directions:[{direction:-1,firstBlocked:.5},{direction:1,firstBlocked:null}]}],distances:[0,.1,.25,.5,1,2],scope:'Manufacturing pose only; not measured free play.'});
  mount();tab('Print');
  await act(async()=>{Array.from(container!.querySelectorAll('button')).find(p=>p.textContent==='Check axial interference')!.click();});
  expect(axialCheck).toHaveBeenCalledWith(latest);
  expect(container!.textContent).toContain('0.5 mm');expect(container!.textContent).toContain('None through 2 mm');
  expect(container!.textContent).toContain('not measured free play');expect(generated).not.toHaveBeenCalled();
 });
 it('generates a real hand crank through the existing worker and previews its ring',async()=>{
  mount();tab('Motion');
  act(()=>container!.querySelector<HTMLInputElement>('[aria-label="Add hand crank"]')!.click());
  await act(async()=>{Array.from(container!.querySelectorAll('button')).find(p=>p.textContent==='Update gears')!.click();});
  expect(generated).toHaveBeenCalled();expect(latest.planetary!.crank?.reach).toBe(20);
  expect(latest.groupedShapes![1].name).toContain('hand crank');
  act(()=>Array.from(container!.querySelectorAll('button')).find(p=>p.textContent==='Preview crank drive')!.click());
  expect(getMotionPreview('ui').drive).toBe('ring');expect(getMotionPreview('ui').playing).toBe(true);
 });
 it('uses five native tabs with one relevant panel and retained manufacturing export',()=>{
  mount();expect(container!.querySelectorAll('[role=tab]')).toHaveLength(5);expect(container!.querySelectorAll('[role=tabpanel]')).toHaveLength(1);
  expect(container!.querySelector('[aria-label="Outside diameter (mm)"]')).toBeTruthy();expect(container!.querySelector('footer button.primary')!.textContent).toBe('Update gears');
  tab('Artwork');expect(container!.querySelector('[aria-label="Source object"]')).toBeTruthy();expect(container!.querySelector('[aria-label="Outside diameter (mm)"]')).toBeNull();
 });
 it('plays, resets and exposes a keyboard spin dial without generating CAD',async()=>{
  mount();tab('Motion');const before=JSON.stringify(latest);
  act(()=>Array.from(container!.querySelectorAll('button')).find(p=>p.textContent==='Play')!.click());expect(getMotionPreview('ui').playing).toBe(true);
  const dial=container!.querySelector('[aria-label="Spin dial"]')!;act(()=>dial.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true})));expect(getMotionPreview('ui').angle).toBeCloseTo(Math.PI/12);
  act(()=>Array.from(container!.querySelectorAll('button')).find(p=>p.textContent==='Reset position')!.click());expect(getMotionPreview('ui').angle).toBe(0);
  await act(async()=>{await new Promise(resolve=>setTimeout(resolve,300));});expect(generated).not.toHaveBeenCalled();expect(JSON.stringify(latest)).toBe(before);
 });
 it('changes component color without regeneration and keeps the manufacturing marker',async()=>{
  mount();const before=latest.groupedShapes![0].importedMesh,key=planetaryKey(latest.planetary!);
  act(()=>Array.from(container!.querySelectorAll('summary')).find(p=>p.textContent==='Component colors')!.click());
  const input=container!.querySelector<HTMLInputElement>('[aria-label="Sun color"]')!;
  act(()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(input,'#ff0000');input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));});
  await act(async()=>{await new Promise(resolve=>setTimeout(resolve,300));});expect(latest.groupedShapes![0].color).toBe('#ff0000');expect(latest.groupedShapes![0].importedMesh).toBe(before);expect(planetaryKey(latest.planetary!)).toBe(key);expect(generated).not.toHaveBeenCalled();
 });
 it('saves a bounded fit profile and reapplies absolute clearances to a larger mechanism',()=>{
  const base=defaultPlanetary(),profile=profileFromPlanetary(base,{...defaultPlanetaryPrint(),name:'A1 matte purple',tested:true,notes:'User reported good release'});
  savePlanetaryPrintProfile(localStorage,profile);expect(readPlanetaryPrintProfiles(localStorage)).toHaveLength(1);
  const large=applyPlanetaryPrint({...base,diameter:120},profile);expect(large.diameter).toBe(120);expect(large.normalGap).toBe(base.normalGap);expect(large.manufacturing!.tested).toBe(true);expect(profile.testedOn).toMatchObject({diameter:70,height:10});expect(planetaryPrintWarnings(large,profile).join(' ')).toContain('different recipe');expect(planetaryPrintWarnings(base,profile).join(' ')).not.toContain('different recipe');
 });
});

it('inserts calibration specimens through the existing native project callback',async()=>{
 const bytes=new Uint8Array([7,8,9]);calibrationProject.mockResolvedValue(bytes);insertExample.mockResolvedValue(undefined);
 mount();const before=JSON.stringify(latest);tab('Print');
 await act(async()=>{Array.from(container!.querySelectorAll('button')).find(p=>p.textContent==='Insert calibration coupons into design')!.click();});
 expect(calibrationProject.mock.calls[0][5]).toBe('project');expect(insertExample).toHaveBeenCalledWith(bytes);expect(JSON.stringify(latest)).toBe(before);
});

it('applies a drive edit directly through its native worker while retaining component identities and axis',async()=>{
 const {buildSideDrive}=await import('@/lib/planetary/sideDrive'),{defaultSideDrive}=await import('@/lib/planetary/sideDriveModel');
 const initial=buildSideDrive(defaultSideDrive(),r,'ui');initial.x+=30;initial.z+=20;
 generatedDrive.mockImplementation(async(state,id)=>buildSideDrive(state,r,id));mount(initial);
 const axis=[initial.x+initial.sideDriveAxis![0],initial.z+initial.sideDriveAxis![1]],ids=initial.groupedShapes!.map(p=>p.id);
 const input=container!.querySelector<HTMLInputElement>('[aria-label="Mechanism height (mm)"]')!;
 act(()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(input,'12');input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));input.dispatchEvent(new FocusEvent('focusout',{bubbles:true}));});
 await act(async()=>{Array.from(container!.querySelectorAll('button')).find(p=>p.textContent==='Update assembly')!.click();});
 expect(generatedDrive).toHaveBeenCalled();expect(exampleProject).not.toHaveBeenCalled();expect(latest.sideDrive!.height).toBe(12);
 expect(latest.groupedShapes!.map(p=>p.id)).toEqual(ids);expect(latest.x+latest.sideDriveAxis![0]).toBeCloseTo(axis[0]);expect(latest.z+latest.sideDriveAxis![1]).toBeCloseTo(axis[1]);
},30_000);

it('inspects the selected Motion input over its repeat interval',async()=>{
 motionCheck.mockResolvedValue({samples:97,ringTurns:0,inputTurns:204,repeatInputTurns:204,drive:'sun',collisions:[],scope:'Inner ring fixed'});
 mount();act(()=>setMotionPreview('ui',{drive:'sun'}));tab('Print');
 await act(async()=>{Array.from(container!.querySelectorAll('button')).find(p=>p.textContent==='Check selected-drive sampled motion')!.click();});
 expect(motionCheck).toHaveBeenCalledWith(latest,{drive:'sun',cycle:'repeat',samples:97});expect(container!.textContent).toContain('Inner ring fixed');
 act(()=>setMotionPreview('ui',{drive:'ring'}));expect(container!.textContent).not.toContain('No intersections in sampled poses.');
});

it('offers a non-destructive recovery from viewport scaling before dedicated export',async()=>{
 const original=buildPlanetary(defaultPlanetary(),'ui'),scaled={...original,width:original.width*2};mount(scaled);
 tab('Print');const button=Array.from(container!.querySelectorAll<HTMLButtonElement>('button')).find(p=>p.textContent==='Export print-in-place 3MF')!;expect(button.disabled).toBe(true);
 await act(async()=>{Array.from(container!.querySelectorAll('button')).find(p=>p.textContent==='Restore generated size')!.click();});
 expect(latest.width).toBeCloseTo(original.width,4);expect(latest.groupedShapes).toBe(original.groupedShapes);expect(generated).not.toHaveBeenCalled();expect(button.disabled).toBe(false);
});

it('follows selected-shape and undo profile metadata without discarding unsaved edits on an equivalent snapshot',()=>{
 const a=buildPlanetary({...defaultPlanetary(),manufacturing:{...defaultPlanetaryPrint(),notes:'First printer notes'}},'ui');
 const b=buildPlanetary({...defaultPlanetary(),manufacturing:{...defaultPlanetaryPrint(),notes:'Second printer notes'}},'other');
 mount(a);tab('Fit');expect(container!.querySelector<HTMLTextAreaElement>('[aria-label="Physical calibration notes"]')!.value).toBe('First printer notes');
 act(()=>replaceShape(b));const field=container!.querySelector<HTMLTextAreaElement>('[aria-label="Physical calibration notes"]')!;expect(field.value).toBe('Second printer notes');
 act(()=>{Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value')!.set!.call(field,'Unsaved local notes');field.dispatchEvent(new Event('input',{bubbles:true}));field.dispatchEvent(new Event('change',{bubbles:true}));});
 act(()=>replaceShape({...latest,planetary:{...latest.planetary!,manufacturing:{...latest.planetary!.manufacturing!}}}));expect(field.value).toBe('Unsaved local notes');
 act(()=>replaceShape({...latest,planetary:{...latest.planetary!,manufacturing:{...latest.planetary!.manufacturing!,notes:'Undo restored metadata'}}}));expect(field.value).toBe('Undo restored metadata');
});

it('inserts the independent axial-stop print kit through native project history',async()=>{
 const bytes=new Uint8Array([10,11,12]);exampleProject.mockResolvedValue(bytes);insertExample.mockResolvedValue(undefined);
 mount();const before=JSON.stringify(latest);tab('Print');
 await act(async()=>{Array.from(container!.querySelectorAll('button')).find(p=>p.textContent==='Insert axial-stop print kit')!.click();});
 expect(exampleProject).toHaveBeenCalledWith('axial-cartridge',latest.planetary,undefined,.3);expect(insertExample).toHaveBeenCalledWith(bytes);expect(JSON.stringify(latest)).toBe(before);
});

it('edits the native axial window without replacing component identities or shifting its mechanical axis',async()=>{
 const {buildAxialCartridgeShape}=await import('@/lib/planetary/axialCartridge'),{defaultAxialCartridge}=await import('@/lib/planetary/axialCartridgeModel');
 const initial=buildAxialCartridgeShape(defaultAxialCartridge(),r,'ui');initial.x+=20;initial.z+=30;
 generatedCartridge.mockImplementation(async(state,id)=>buildAxialCartridgeShape(state,r,id));mount(initial);
 const ids=initial.groupedShapes!.map(p=>p.id),axis=[initial.x+initial.planetaryAxis![0],initial.z+initial.planetaryAxis![1]],input=container!.querySelector<HTMLInputElement>('[aria-label="Total axial design window (mm)"]')!;
 act(()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(input,'.5');input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));input.dispatchEvent(new FocusEvent('focusout',{bubbles:true}));});
 expect(container!.querySelector('[aria-label="Pending axial window comparison"]')!.textContent).toContain('lid stop rises 0.20 mm');expect(latest.axialCartridge!.totalAxialGap).toBe(.3);
 await act(async()=>{Array.from(container!.querySelectorAll('button')).find(p=>p.textContent==='Update cartridge')!.click();});
 expect(generatedCartridge).toHaveBeenCalled();expect(latest.axialCartridge!.totalAxialGap).toBe(.5);expect(container!.querySelector('[aria-label="Pending axial window comparison"]')).toBeNull();expect(container!.textContent).toContain('Applied axial window: 0.50 mm total');
 const inspect=Array.from(container!.querySelectorAll('label')).find(p=>p.textContent?.includes('See through housing'))!.querySelector('input')!;const before=JSON.stringify(latest);act(()=>inspect.click());expect(getMotionPreview('ui').inspectHousing).toBe(true);expect(JSON.stringify(latest)).toBe(before);expect(latest.groupedShapes!.map(p=>p.id)).toEqual(ids);
 expect(latest.x+latest.planetaryAxis![0]).toBeCloseTo(axis[0]);expect(latest.z+latest.planetaryAxis![1]).toBeCloseTo(axis[1]);
});

it('switches cartridge inspection views without regenerating or editing the design',async()=>{
 const {buildAxialCartridgeShape}=await import('@/lib/planetary/axialCartridge'),{defaultAxialCartridge}=await import('@/lib/planetary/axialCartridgeModel');
 mount(buildAxialCartridgeShape(defaultAxialCartridge(),r,'ui'));const before=JSON.stringify(latest),calls=generatedCartridge.mock.calls.length;
 const click=(name:string)=>act(()=>Array.from(container!.querySelectorAll('button')).find(b=>b.textContent===name)!.click());
 act(()=>setMotionPreview('ui',{angle:1.2,playing:true,explode:4}));click('See inside');
 expect(getMotionPreview('ui')).toMatchObject({angle:1.2,playing:false,inspectHousing:true,explode:0});
 expect(Array.from(container!.querySelectorAll('button')).find(b=>b.textContent==='See inside')!.getAttribute('aria-pressed')).toBe('true');
 click('Exploded parts');expect(getMotionPreview('ui')).toMatchObject({angle:1.2,inspectHousing:false,explode:10});
 click('Solid assembly');expect(getMotionPreview('ui')).toMatchObject({angle:1.2,inspectHousing:false,explode:0});
 expect(JSON.stringify(latest)).toBe(before);expect(generatedCartridge.mock.calls.length).toBe(calls);
});

it('runs and reverses the actual crank with motion arrows without changing source geometry',async()=>{
 const {buildSideDrive}=await import('@/lib/planetary/sideDrive'),{defaultSideDrive}=await import('@/lib/planetary/sideDriveModel');
 mount(buildSideDrive(defaultSideDrive(),r,'ui'));const before=JSON.stringify(latest),calls=generatedDrive.mock.calls.length;
 const click=(name:string)=>act(()=>Array.from(container!.querySelectorAll('button')).find(b=>b.textContent===name)!.click());
 click('Run crank');expect(container!.querySelector('[aria-label="Cranky preview speeds"]')!.textContent).toContain('+12.00');expect(getMotionPreview('ui')).toMatchObject({playing:true,driveGuides:true,explode:0});
 click('Reverse crank');expect(container!.querySelector('[aria-label="Cranky preview speeds"]')!.textContent).toContain('-12.00');expect(getMotionPreview('ui')).toMatchObject({playing:true,reverse:true,driveGuides:true});
 click('Pause drive');expect(getMotionPreview('ui').playing).toBe(false);
 click('Reset drive');expect(getMotionPreview('ui')).toMatchObject({playing:false,angle:0,driveGuides:false});
 expect(JSON.stringify(latest)).toBe(before);expect(generatedDrive.mock.calls.length).toBe(calls);
});

it('adds existing source artwork to Cranky and retains it across drive edits',async()=>{
 const {buildSideDrive}=await import('@/lib/planetary/sideDrive'),{defaultSideDrive}=await import('@/lib/planetary/sideDriveModel'),{kitPrimitive}=await import('@/lib/planetary/crankMount');
 const source={...kitPrimitive('cylinder',3,3,2),id:'tiny-art',name:'Tiny figure'},before=JSON.stringify(source);
 generatedDrive.mockImplementation(async(state,id)=>buildSideDrive(state,r,id));mount(buildSideDrive(defaultSideDrive(),r,'ui'),[source]);
 const select=container!.querySelector<HTMLSelectElement>('[aria-label="Cranky artwork source"]')!;
 act(()=>{select.value=source.id;select.dispatchEvent(new Event('change',{bubbles:true}));});
 act(()=>Array.from(container!.querySelectorAll('button')).find(b=>b.textContent==='Add artwork to drive')!.click());
 expect(latest.sideDrive!.artwork).toBeUndefined();
 await act(async()=>Array.from(container!.querySelectorAll('button')).find(b=>b.textContent==='Update assembly')!.click());
 expect(latest.sideDrive!.artwork![0].target).toBe('all-planets');expect(latest.sideDrive!.artwork![0].sourceId).toBe(source.id);expect(JSON.stringify(source)).toBe(before);
 const ids=latest.groupedShapes!.map(p=>p.id),selectLayout=container!.querySelector<HTMLSelectElement>('[aria-label="Side drive layout"]')!;
 act(()=>{selectLayout.value='print';selectLayout.dispatchEvent(new Event('change',{bubbles:true}));});
 await act(async()=>Array.from(container!.querySelectorAll('button')).find(b=>b.textContent==='Update assembly')!.click());
 expect(latest.sideDrive!.artwork).toHaveLength(1);expect(latest.groupedShapes!.map(p=>p.id)).toEqual(ids);
},30_000);

it('previews and applies an actual crank reduction without moving the mechanical axis',async()=>{
 const {buildSideDrive}=await import('@/lib/planetary/sideDrive'),{defaultSideDrive}=await import('@/lib/planetary/sideDriveModel');
 generatedDrive.mockImplementation(async(state,id)=>buildSideDrive(state,r,id));mount(buildSideDrive(defaultSideDrive(),r,'ui'));
 const axis=[latest.x+latest.sideDriveAxis![0],latest.z+latest.sideDriveAxis![1]];
 act(()=>Array.from(container!.querySelectorAll('button')).find(b=>b.textContent==='Faster display')!.click());
 expect(latest.sideDrive!.pinionTeeth).toBe(20);expect(container!.textContent).toContain('After update:');
 await act(async()=>Array.from(container!.querySelectorAll('button')).find(b=>b.textContent==='Update assembly')!.click());
 expect(latest.sideDrive!.pinionTeeth).toBe(40);expect(latest.x+latest.sideDriveAxis![0]).toBeCloseTo(axis[0]);expect(latest.z+latest.sideDriveAxis![1]).toBeCloseTo(axis[1]);
});

it('inserts a kinetic display beside the design through the existing history callback',async()=>{
 const {buildSideDrive}=await import('@/lib/planetary/sideDrive'),{defaultSideDrive}=await import('@/lib/planetary/sideDriveModel');
 const bytes=new Uint8Array([7,8,9]);exampleProject.mockResolvedValue(bytes);insertExample.mockResolvedValue(undefined);mount(buildSideDrive(defaultSideDrive(),r,'ui'));const before=JSON.stringify(latest);
 await act(async()=>Array.from(container!.querySelectorAll('button')).find(b=>b.textContent==='Insert kinetic display example')!.click());
 expect(exampleProject).toHaveBeenCalledWith('cranky-kinetic-display');expect(insertExample).toHaveBeenCalledWith(bytes);expect(JSON.stringify(latest)).toBe(before);
});

it('exports a regenerated print copy without changing the assembled design or its pose',async()=>{
 const {buildSideDrive}=await import('@/lib/planetary/sideDrive'),{defaultSideDrive}=await import('@/lib/planetary/sideDriveModel');
 generatedDrive.mockImplementation(async(state,id)=>buildSideDrive(state,r,id));mount(buildSideDrive(defaultSideDrive(),r,'ui'));const before=JSON.stringify(latest);
 act(()=>setMotionPreview('ui',{angle:.8,playing:false}));
 await act(async()=>{Array.from(container!.querySelectorAll('button')).find(b=>b.textContent==='Export print copy 3MF')!.click();await vi.waitFor(()=>expect(downloaded).toHaveBeenCalled(),{timeout:15_000});});
 expect(generatedDrive).toHaveBeenCalledWith(expect.objectContaining({layout:'print'}),'ui-print-copy');expect(downloaded).toHaveBeenCalledWith(expect.any(Blob),'Cranky-print-copy.3mf');expect(JSON.stringify(latest)).toBe(before);expect(getMotionPreview('ui').angle).toBe(.8);
},30_000);

it('regenerates a new spinner grip only after the pinned update action',async()=>{
 mount();const select=container!.querySelector<HTMLSelectElement>('[aria-label="Grip"]')!;
 act(()=>{select.value='spiral';select.dispatchEvent(new Event('change',{bubbles:true}));});
 await act(async()=>{Array.from(container!.querySelectorAll('button')).find(p=>p.textContent==='Update gears')!.click();});
 expect(latest.planetary!.grip).toBe('spiral');
 expect(generated).toHaveBeenCalledWith(expect.objectContaining({grip:'spiral'}),'ui',expect.any(AbortSignal));expect(latest.planetary!.generatedFor).toBe(planetaryKey(latest.planetary!));
});

it('adds and disengages a real clicker without changing the applied flank fit',async()=>{
 const {buildSideDrive}=await import('@/lib/planetary/sideDrive'),{defaultSideDrive}=await import('@/lib/planetary/sideDriveModel');
 generatedDrive.mockImplementation(async(state,id)=>buildSideDrive(state,r,id));mount(buildSideDrive(defaultSideDrive(),r,'ui'));const gap=latest.sideDrive!.normalGap;
 act(()=>Array.from(container!.querySelectorAll('label')).find(label=>label.textContent?.includes('Add removable spring clicker'))!.querySelector('input')!.click());expect(latest.sideDrive!.clicker).toBeUndefined();
 await act(async()=>Array.from(container!.querySelectorAll('button')).find(b=>b.textContent==='Update assembly')!.click());expect(latest.sideDrive!.clicker?.mode).toBe('free');expect(latest.sideDrive!.normalGap).toBe(gap);
 const select=container!.querySelector<HTMLSelectElement>('[aria-label="Clicker position"]')!;act(()=>{select.value='click';select.dispatchEvent(new Event('change',{bubbles:true}));});
 await act(async()=>Array.from(container!.querySelectorAll('button')).find(b=>b.textContent==='Update assembly')!.click());expect(latest.sideDrive!.clicker?.mode).toBe('click');expect(latest.sideDrive!.normalGap).toBe(gap);
},30_000);
it('inserts a Sasquatch scene through the native project/history callback',async()=>{
 const {buildSideDrive}=await import('@/lib/planetary/sideDrive'),{defaultSideDrive}=await import('@/lib/planetary/sideDriveModel');
 exampleProject.mockResolvedValue(new Uint8Array([6,7]));insertExample.mockResolvedValue(undefined);mount(buildSideDrive(defaultSideDrive(),r,'ui'));const before=JSON.stringify(latest);
 await act(async()=>Array.from(container!.querySelectorAll('button')).find(b=>b.textContent==='Insert Sasquatch scene')!.click());expect(exampleProject).toHaveBeenCalledWith('cranky-sasquatch-display');expect(insertExample).toHaveBeenCalled();expect(JSON.stringify(latest)).toBe(before);
});

it('keeps Cranky updates outside the scrolling pages and supports keyboard task navigation',async()=>{
 const {buildSideDrive}=await import('@/lib/planetary/sideDrive'),{defaultSideDrive}=await import('@/lib/planetary/sideDriveModel');
 mount(buildSideDrive(defaultSideDrive(),r,'ui'));
 const inspector=container!.querySelector('.side-drive-controls')!,footer=inspector.querySelector('footer')!,tabs=inspector.querySelector('[role=tablist]')!;
 expect(footer.parentElement).toBe(inspector);expect(footer.closest('.mechanism-scroll-body')).toBeNull();
 expect(Array.from(tabs.querySelectorAll('button')).map(p=>p.textContent)).toEqual(['Gears','Drive','Artwork','Motion','Print']);
 const visible=()=>Array.from(inspector.querySelectorAll<HTMLElement>('[role=tabpanel]')).filter(p=>!p.hidden);
 expect(visible().map(p=>p.getAttribute('aria-label'))).toEqual(['Gears']);
 act(()=>tabs.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true})));
 expect(visible().map(p=>p.getAttribute('aria-label'))).toEqual(['Drive']);expect(document.activeElement?.textContent).toBe('Drive');
 act(()=>tabs.dispatchEvent(new KeyboardEvent('keydown',{key:'End',bubbles:true})));
 expect(visible().map(p=>p.getAttribute('aria-label'))).toEqual(['Print']);
 for(const button of tabs.querySelectorAll('button'))expect(document.getElementById(button.getAttribute('aria-controls')!)).toBeTruthy();
 expect(footer.querySelector('button.primary')!.textContent).toBe('Update assembly');expect(generatedDrive).not.toHaveBeenCalled();
});
it('holds a planetary draft until Update, retains it across tabs, and can discard it',async()=>{
 mount();const before=JSON.stringify(latest),select=container!.querySelector<HTMLSelectElement>('[aria-label="Grip"]')!;
 act(()=>{select.value='spiral';select.dispatchEvent(new Event('change',{bubbles:true}));});
 await act(async()=>{await new Promise(resolve=>setTimeout(resolve,350));});
 expect(generated).not.toHaveBeenCalled();expect(JSON.stringify(latest)).toBe(before);expect(container!.querySelector('footer')!.textContent).toContain('Changes pending');
 tab('Artwork');tab('Gears');expect(container!.querySelector<HTMLSelectElement>('[aria-label="Grip"]')!.value).toBe('spiral');
 act(()=>Array.from(container!.querySelectorAll('footer button')).find(p=>p.textContent==='Discard changes')!.dispatchEvent(new MouseEvent('click',{bubbles:true})));
 expect(container!.querySelector<HTMLSelectElement>('[aria-label="Grip"]')!.value).toBe('smooth');expect(generated).not.toHaveBeenCalled();expect(JSON.stringify(latest)).toBe(before);
});
it('does not replace a new selection with a late planetary update',async()=>{
 let finish!:(shape:WorkplaneShape)=>void;
 generated.mockImplementationOnce(()=>new Promise<WorkplaneShape>(resolve=>{finish=resolve;}));
 mount();const source=latest,select=container!.querySelector<HTMLSelectElement>('[aria-label="Grip"]')!;
 act(()=>{select.value='spiral';select.dispatchEvent(new Event('change',{bubbles:true}));});
 act(()=>container!.querySelector<HTMLButtonElement>('footer button.primary')!.click());
 const other=buildPlanetary(defaultPlanetary(),'new-selection');act(()=>replaceShape(other));
 await act(async()=>{finish({...source,name:'Late update'});});expect(latest).toBe(other);
});
it('requires an explicit rebuild after part editing and does not offer a misleading draft discard',async()=>{
 const {buildSideDrive}=await import('@/lib/planetary/sideDrive'),{defaultSideDrive}=await import('@/lib/planetary/sideDriveModel');
 const initial=buildSideDrive(defaultSideDrive(),r,'ui');initial.sideDrive={...initial.sideDrive!,generatedFor:'part-edits-pending'};mount(initial);
 expect(container!.querySelector('footer')!.textContent).toContain('Update required');
 expect(container!.querySelector('footer')!.textContent).not.toContain('Discard changes');expect(container!.textContent).toContain('Part edits are preserved');
 expect(generatedDrive).not.toHaveBeenCalled();
});
it('leaves an unchanged assembly alone when Update is pressed',async()=>{
 const {buildSideDrive}=await import('@/lib/planetary/sideDrive'),{defaultSideDrive}=await import('@/lib/planetary/sideDriveModel');
 mount(buildSideDrive(defaultSideDrive(),r,'ui'));const before=JSON.stringify(latest);
 act(()=>container!.querySelector<HTMLButtonElement>('footer button.primary')!.click());
 expect(generatedDrive).not.toHaveBeenCalled();expect(JSON.stringify(latest)).toBe(before);
});

it('adds a fixed side crank to the selected gears instead of importing another assembly',async()=>{
 const {buildSideDrive}=await import('@/lib/planetary/sideDrive'),{solvePlanetary}=await import('@/lib/planetary/model');
 generatedDrive.mockImplementation(async(state,id)=>buildSideDrive(state,r,id));
 const initial=buildPlanetary({...defaultPlanetary(),height:12,helix:28,grip:'fluted',normalGap:.17},'ui',r);initial.x=35;initial.z=-20;initial.rotation=25;
 const worldAxis=(shape:WorkplaneShape,axis:[number,number])=>{const angle=shape.rotation*Math.PI/180;return [shape.x+axis[0]*Math.cos(angle)+axis[1]*Math.sin(angle),shape.z-axis[0]*Math.sin(angle)+axis[1]*Math.cos(angle)];};
 const axis=worldAxis(initial,initial.planetaryAxis!),ids=initial.groupedShapes!.map(p=>p.id),teeth=solvePlanetary(initial.planetary!);
 mount(initial);tab('Motion');
 await act(async()=>Array.from(container!.querySelectorAll('button')).find(p=>p.textContent==='Add side crank to these gears')!.click());
 expect(generatedDrive).toHaveBeenCalledWith(expect.objectContaining({diameter:70,height:12,normalGap:.17,motor:false,gearSettings:expect.objectContaining({helix:28,grip:'fluted',sunTeeth:teeth.sun,planetTeeth:teeth.planet,ringTeeth:teeth.ring})}),'ui');
 expect(exampleProject).not.toHaveBeenCalled();expect(insertExample).not.toHaveBeenCalled();expect(latest.id).toBe(initial.id);expect(latest.planetary).toBeUndefined();expect(latest.sideDrive).toBeTruthy();
 expect(latest.groupedShapes!.find(p=>p.sideDriveRole==='mechanism')!.groupedShapes!.map(p=>p.id)).toEqual(ids);
 expect(worldAxis(latest,latest.sideDriveAxis!)[0]).toBeCloseTo(axis[0]);expect(worldAxis(latest,latest.sideDriveAxis!)[1]).toBeCloseTo(axis[1]);expect(latest.rotation).toBe(25);
 expect(container!.querySelector('[aria-label="Cranky settings"]')).toBeTruthy();
},30_000);
it('rejects a late side-drive upgrade after the selected gear system changes',async()=>{
 let finish!:(shape:WorkplaneShape)=>void;generatedDrive.mockReturnValue(new Promise<WorkplaneShape>(resolve=>{finish=resolve;}));
 mount();const before=latest;tab('Motion');act(()=>Array.from(container!.querySelectorAll('button')).find(p=>p.textContent==='Add motor drive to these gears')!.click());
 const other=buildPlanetary(defaultPlanetary(),'other');act(()=>replaceShape(other));
 await act(async()=>finish(before));expect(latest).toBe(other);expect(insertExample).not.toHaveBeenCalled();
});
it('keeps variable-bound gears intact when conversion cannot preserve their mapping',async()=>{
 const initial=buildPlanetary(defaultPlanetary(),'ui');initial.parameterBindings={planetaryDiameter:{expression:'size',refs:{}}};mount(initial);tab('Motion');
 await act(async()=>Array.from(container!.querySelectorAll('button')).find(p=>p.textContent==='Add side crank to these gears')!.click());
 expect(latest).toBe(initial);expect(generatedDrive).not.toHaveBeenCalled();expect(insertExample).not.toHaveBeenCalled();expect(container!.querySelector('[role=alert]')!.textContent).toContain('variable bindings');
});
it('exposes a functional carrier gearbox inspector without calibration-only actions',async()=>{
 const {buildAxialCartridgeShape}=await import('@/lib/planetary/axialCartridge'),{defaultCarrierGearbox}=await import('@/lib/planetary/axialCartridgeModel');
 mount(buildAxialCartridgeShape(defaultCarrierGearbox(),r,'ui'));const source=JSON.stringify(latest);
 const input=container!.querySelector('[aria-label="Gearbox input"]') as HTMLSelectElement;
 expect(input.value).toBe('knob');expect(container!.querySelector('[aria-label="Crank radius (mm)"]')).toBeNull();
 act(()=>{input.value='crank';input.dispatchEvent(new Event('change',{bubbles:true}));});
 expect(container!.querySelector('[aria-label="Crank radius (mm)"]')).toBeTruthy();expect(JSON.stringify(latest)).toBe(source);
 expect(Array.from(container!.querySelectorAll('button')).find(b=>b.textContent==='Play gearbox')!.disabled).toBe(true);
 act(()=>Array.from(container!.querySelectorAll('button')).find(b=>b.textContent?.includes('Discard'))!.click());
 expect(container!.querySelector('footer button.primary')!.textContent).toBe('Update gearbox');expect(container!.querySelector('[aria-label="Journal radial clearance (mm)"]')).toBeTruthy();expect(container!.textContent).not.toContain('Export axial-stop test packet ZIP');
 act(()=>Array.from(container!.querySelectorAll('button')).find(b=>b.textContent==='Play gearbox')!.click());expect(getMotionPreview('ui').playing).toBe(true);expect(JSON.stringify(latest)).toBe(source);
});
it('organizes gearbox features into native task tabs and commits one in-place assembly update',async()=>{
 const {buildAxialCartridgeShape}=await import('@/lib/planetary/axialCartridge'),{defaultCarrierGearbox}=await import('@/lib/planetary/axialCartridgeModel');
 generatedCartridge.mockImplementation(async(s,id)=>buildAxialCartridgeShape(s,r,id));mount(buildAxialCartridgeShape(defaultCarrierGearbox(),r,'ui'));
 const before=latest,ids=before.groupedShapes!.map(p=>p.id);
 expect(Array.from(container!.querySelectorAll('[role=tab]')).map(p=>p.textContent)).toEqual(['Gears','Artwork','Motion','Build','Print']);
 const stages=container!.querySelector('[aria-label="Coupled gearbox stages"]') as HTMLSelectElement;act(()=>{stages.value='2';stages.dispatchEvent(new Event('change',{bubbles:true}));});expect(latest).toBe(before);
 await act(async()=>{container!.querySelector<HTMLButtonElement>('footer button.primary')!.click();});
 expect(latest.id).toBe('ui');expect(latest.axialCartridge?.stages).toBe(2);expect(latest.groupedShapes!.filter(p=>p.axialCartridgeRole!=='input-spacer').map(p=>p.id)).toEqual(expect.arrayContaining(ids));expect(new Set(latest.groupedShapes!.map(p=>p.id)).size).toBe(latest.groupedShapes!.length);expect(insertExample).not.toHaveBeenCalled();
 tab('Build');const source=JSON.stringify(latest);act(()=>{const select=container!.querySelector('[aria-label="Gearbox part focus"]') as HTMLSelectElement;select.value='output';select.dispatchEvent(new Event('change',{bubbles:true}));});expect(getMotionPreview('ui').focus).toBe('output');
 act(()=>Array.from(container!.querySelectorAll('button')).find(p=>p.textContent==='Capture the carrier')!.click());expect(getMotionPreview('ui').assemblyStep).toBe(2);expect(JSON.stringify(latest)).toBe(source);
 tab('Print');exampleProject.mockResolvedValue(new Uint8Array([9,8,7]));await act(async()=>Array.from(container!.querySelectorAll('button')).find(p=>p.textContent==='Insert Sasquatch carrier and cam example')!.click());expect(exampleProject).toHaveBeenCalledWith('carrier-sasquatch-display');expect(insertExample).toHaveBeenCalledWith(new Uint8Array([9,8,7]));
});
it('offers the upper-ring print ramp only for concentric drives and regenerates the selected assembly',async()=>{
 const {buildSideDrive}=await import('@/lib/planetary/sideDrive'),{defaultSideDrive,sideDriveMeasures}=await import('@/lib/planetary/sideDriveModel');
 generatedDrive.mockImplementation(async(s,id)=>buildSideDrive(s,r,id));const legacy=buildSideDrive({...defaultSideDrive(),concentric:true,upperToothRamp:false},r,'ui');legacy.sideDrive={...legacy.sideDrive!,upperToothRamp:undefined,generatedFor:'legacy-flat-flange'};mount(legacy);
 const original=latest,checkbox=Array.from(container!.querySelectorAll('input[type=checkbox]')).find(p=>p.parentElement!.textContent?.includes('45° underside ramp')) as HTMLInputElement;expect(checkbox.checked).toBe(true);
 expect(latest).toBe(original);
 await act(async()=>container!.querySelector<HTMLButtonElement>('footer button.primary')!.click());expect(latest.id).toBe(original.id);expect(latest.sideDrive?.upperToothRamp).toBe(true);expect(sideDriveMeasures(latest.sideDrive!).upperRampRise).toBeCloseTo(5.8);expect(insertExample).not.toHaveBeenCalled();
},30_000);
it('offers a planetary fit candidate while preserving source objects and the shaft clearance',async()=>{
 const {buildSideDrive}=await import('@/lib/planetary/sideDrive'),{defaultSideDrive}=await import('@/lib/planetary/sideDriveModel');mount(buildSideDrive(defaultSideDrive(),r,'ui'));const before=latest;
 act(()=>Array.from(container!.querySelectorAll('button')).find(b=>b.textContent==='Use tighter planetary fit · 0.15 mm / 35°')!.click());
 expect(latest).toBe(before);expect((container!.querySelector('[aria-label="Gear pair normal gap (mm)"]') as HTMLInputElement).value).toBe('0.15');expect((container!.querySelector('[aria-label="Planetary herringbone angle (°)"]') as HTMLInputElement).value).toBe('35');expect((container!.querySelector('[aria-label="Journal / grip running clearance (mm)"]') as HTMLInputElement).value).toBe('0.25');
});

it('finds the carrier and cam example in the Cranky gallery without replacing the assembly',async()=>{
 const {buildSideDrive}=await import('@/lib/planetary/sideDrive'),{defaultSideDrive}=await import('@/lib/planetary/sideDriveModel');const bytes=new Uint8Array([3,5,8]);exampleProject.mockResolvedValue(bytes);insertExample.mockResolvedValue(undefined);mount(buildSideDrive(defaultSideDrive(),r,'ui'));const before=JSON.stringify(latest);tab('Print');
 await act(async()=>Array.from(container!.querySelectorAll('button')).find(b=>b.textContent==='Insert Sasquatch carrier and cam example')!.click());expect(exampleProject).toHaveBeenCalledWith('carrier-sasquatch-display');expect(insertExample).toHaveBeenCalledWith(bytes);expect(JSON.stringify(latest)).toBe(before);expect(downloaded).not.toHaveBeenCalled();
},30_000);

it('scrubs and jogs the hand input without generating or editing saved geometry',async()=>{
 const {buildSideDrive}=await import('@/lib/planetary/sideDrive'),{defaultSideDrive}=await import('@/lib/planetary/sideDriveModel');mount(buildSideDrive(defaultSideDrive(),r,'ui'));const before=JSON.stringify(latest);tab('Motion');
 const slider=container!.querySelector<HTMLInputElement>('[aria-label="Crank position"]')!;
 act(()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(slider,'90');slider.dispatchEvent(new Event('input',{bubbles:true}));slider.dispatchEvent(new Event('change',{bubbles:true}));});
 expect(getMotionPreview('ui').angle).toBeCloseTo(Math.PI/2);act(()=>Array.from(container!.querySelectorAll('button')).find(b=>b.textContent==='Jog crank +15°')!.click());expect(getMotionPreview('ui').angle).toBeCloseTo(7*Math.PI/12);expect(getMotionPreview('ui').playing).toBe(false);expect(JSON.stringify(latest)).toBe(before);expect(generatedDrive).not.toHaveBeenCalled();
});
it('offers the real cam families, stroke limits, curve and physical choreography presets',async()=>{
 const {buildSideDrive}=await import('@/lib/planetary/sideDrive'),{defaultSideDrive}=await import('@/lib/planetary/sideDriveModel');const shape=buildSideDrive(defaultSideDrive(),r,'ui');shape.sideDrive={...shape.sideDrive!,diameter:100,module:2,pinionTeeth:40,reach:20,upperStory:{rise:80,motion:'cam',cam:{eccentric:6,phase:60}}};mount(shape);tab('Drive');
 const profile=container!.querySelector<HTMLSelectElement>('[aria-label="Cam motion profile"]')!;expect(profile.options).toHaveLength(7);act(()=>{profile.value='heartbeat';profile.dispatchEvent(new Event('change',{bubbles:true}));});expect(container!.querySelector<HTMLInputElement>('[aria-label="Follower stroke (mm)"]')!.max).toBe('8');expect(container!.querySelector('svg[aria-label^="Follower displacement"]')).toBeTruthy();
 const preset=container!.querySelector<HTMLSelectElement>('[aria-label="Choreography recipe"]')!;act(()=>{preset.value='sasquatch-rave';preset.dispatchEvent(new Event('change',{bubbles:true}));});expect(container!.querySelector<HTMLSelectElement>('[aria-label="Cam motion profile"]')!.value).toBe('triple-bounce');expect(container!.querySelector<HTMLSelectElement>('[aria-label="Second dancer timing"]')!.value).toBe('opposed');expect(generatedDrive).not.toHaveBeenCalled();
});
