// @vitest-environment jsdom
import {act,createElement,useState} from 'react';
import {createRoot,type Root} from 'react-dom/client';
import {afterEach,beforeAll,describe,it,expect,vi} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {DisplayFrameInspectorBody} from '@/components/workplane/DisplayFrameControls';
import {makeShapeFromAsset,displayFrameAsset} from '@/lib/shapeCatalog';
import type {WorkplaneShape} from '@/types/layerling';
let runtime:ManifoldToplevel,root:Root,container:HTMLDivElement,latest:WorkplaneShape,commits:number,restore:(shape:WorkplaneShape)=>void;
vi.mock('@/lib/editorMeshCore',async original=>({...await original<typeof import('@/lib/editorMeshCore')>(),getManifoldRuntime:()=>Promise.resolve(runtime)}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?:boolean}).IS_REACT_ACT_ENVIRONMENT=true;
beforeAll(async()=>{runtime=await manifoldModule();runtime.setup();});
afterEach(()=>{act(()=>root?.unmount());container?.remove();});
function mount(withArt=false){commits=0;const shape=makeShapeFromAsset(displayFrameAsset);shape.x=31;shape.z=-14;shape.rotation=22;
 if(withArt){shape.displayFrame!.content=[{id:"art",name:"Artwork",kind:"box",color:"#f00",width:80,depth:100,height:2,size:100,x:0,z:0,elevation:0,rotation:0}];shape.displayFrame!.contentWidth=80;shape.displayFrame!.contentDepth=100;shape.displayFrame!.contentHeight=2;}
 function Wrapper(){const [value,set]=useState(shape);latest=value;restore=set;return createElement(DisplayFrameInspectorBody,{shape:value,disabled:false,onUpdate:patch=>{commits++;set(old=>({...old,...patch}));}});}
 container=document.createElement('div');document.body.append(container);root=createRoot(container);act(()=>root.render(createElement(Wrapper)));
}
const button=(name:string)=>[...container.querySelectorAll('button')].find(b=>b.textContent?.trim()===name)!;
function tab(name:string){act(()=>container.querySelector<HTMLButtonElement>(`[role=tab][id$="-${name}"]`)!.click());}
async function settle(){await act(async()=>{await new Promise(resolve=>setTimeout(resolve,300));});}
describe('native Display Frame properties',()=>{
 it('uses the map generator tab and footer patterns with one settings page at a time',()=>{
  mount(true);const before=latest.displayFrame;
  expect(container.querySelectorAll('[role=tab]')).toHaveLength(5);expect(container.querySelector('[role=tab][aria-selected=true]')!.textContent).toBe('Frame');
  const footer=container.querySelector('footer')!;expect(footer.classList.contains('terrain-generation-footer')).toBe(true);expect(button('Export Bambu project').classList.contains('primary')).toBe(true);expect(button('Regenerate display frame')).toBeUndefined();
  for(const name of ['Artwork','Mounting','Preview','Advanced','Frame']){tab(name);expect(container.querySelectorAll('[role=tabpanel]')).toHaveLength(1);expect(footer.contains(button('Export manufacturing ZIP'))).toBe(true);}
  expect(latest.displayFrame).toBe(before);expect(container.textContent).not.toContain('Select artwork before adding Display Frame');
 });
 it('hides the printer selector across frame settings',()=>{
  mount();const before=latest.displayFrame;
  for(const name of ['Frame','Artwork','Mounting','Preview','Advanced']){tab(name);expect(container.querySelector('[aria-label="Export printer"]')).toBeNull();}
  expect(latest.displayFrame).toBe(before);expect(commits).toBe(0);
 });
 it('regenerates saved frames whose connector geometry revision is stale',async()=>{
  mount();await settle();
  act(()=>restore({...latest,displayFrame:{...latest.displayFrame!,generatedFor:'display-frame:older-connector-geometry'}}));
  await settle();expect(latest.displayFrame!.generatedFor).not.toBe('display-frame:older-connector-geometry');expect(container.querySelector('[role=alert]')).toBeNull();expect(container.textContent).toContain('Up to date');
 });
 it('explains total backing edge clearance beside its input',()=>{
  mount();expect(container.querySelector<HTMLInputElement>('[aria-label="Backing edge clearance (total) (mm)"]')!.value).toBe('0.2');
  const help=container.querySelector('[data-help*="new size = old size"]');expect(help).not.toBeNull();expect(help!.getAttribute('data-help')).toContain('38.6 × 48.6');expect(help!.getAttribute('data-help')).toContain('0.1 mm per edge');
 });
 it('keeps explanations in accessible tooltips without toggling sections or editing settings',()=>{
  mount(true);const before=latest.displayFrame,help=container.querySelector<HTMLElement>('[aria-label="Help: Backing and contents"]')!,section=help.closest('details')!;
  expect(container.querySelector('small')).toBeNull();expect(document.querySelector('[role="tooltip"]')).toBeNull();
  act(()=>help.focus());expect(document.querySelector('[role="tooltip"]')!.textContent).toContain('Changes apply automatically');
  act(()=>help.click());expect(section.open).toBe(true);expect(latest.displayFrame).toBe(before);
  act(()=>help.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})));expect(document.querySelector('[role="tooltip"]')).toBeNull();
 });
 it('keeps unrelated controls off the active page and supports arrow-key tab navigation',()=>{
  mount();expect(container.querySelector('[aria-label="Attachment method"]')).toBeNull();expect(container.querySelector('[aria-label="Exploded view"]')).toBeNull();
  const tabs=container.querySelector('[role=tablist]')!;
  act(()=>tabs.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true})));expect(container.querySelector('[role=tab][aria-selected=true]')!.textContent).toBe('Artwork');
  act(()=>tabs.dispatchEvent(new KeyboardEvent('keydown',{key:'End',bubbles:true})));expect(container.querySelector('[role=tab][aria-selected=true]')!.textContent).toBe('Advanced');
  expect(container.querySelector('[aria-label="Assembly clearance (mm)"]')).not.toBeNull();
 });
 it('edits native settings and generates the folding easel without changing placement',async()=>{
  mount();tab('Mounting');act(()=>container.querySelector<HTMLInputElement>('[aria-label="Folding easel stand"]')!.click());
  expect(latest.displayFrame?.stand).toBe(false);expect(container.textContent).toContain('Easel opening stop');
  await settle();
  expect(latest.groupedShapes?.some(s=>s.name==='Folding easel leg')).toBe(true);expect(latest.x).toBe(31);expect(latest.z).toBe(-14);expect(latest.rotation).toBe(22);expect(container.textContent).toContain('Up to date');
 });
 it('offers a glue locating pocket with contextual depth and clearance controls',async()=>{
  mount(true);tab('Artwork');const select=container.querySelector<HTMLSelectElement>('[aria-label="Attachment method"]')!;
  act(()=>{select.value='pocket';select.dispatchEvent(new Event('change',{bubbles:true}));});
  expect(container.querySelector('[aria-label="Pocket depth (mm)"]')).not.toBeNull();expect(container.querySelector('[aria-label="Pocket clearance (mm)"]')).not.toBeNull();expect(container.querySelector('[aria-label="Fasteners"]')).toBeNull();
  await settle();expect(latest.displayFrame!.mounting!.mode).toBe('pocket');expect(container.textContent).toContain('Up to date');
 });
 it('positions artwork using sliders and can center it again',async()=>{
  mount(true);tab('Artwork');const slider=container.querySelector<HTMLInputElement>('[aria-label="Vertical position slider"]')!;
  act(()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(slider,'12');slider.dispatchEvent(new Event('input',{bubbles:true}));slider.dispatchEvent(new Event('change',{bubbles:true}));});
  await settle();expect(latest.displayFrame!.artworkY).toBe(12);expect(latest.displayFrame!.content[0].z).toBe(0);
  act(()=>button('Center artwork').click());await settle();expect(latest.displayFrame!.artworkY).toBe(0);expect(latest.displayFrame!.artworkX).toBe(0);
 });
 it('selects and regenerates both physical artwork mounting options',async()=>{
  mount(true);tab('Artwork');const select=container.querySelector<HTMLSelectElement>('[aria-label="Attachment method"]')!;
  for(const mode of ['bosses','tabs']){act(()=>{select.value=mode;select.dispatchEvent(new Event('change',{bubbles:true}));});await settle();expect(latest.displayFrame!.mounting!.mode).toBe(mode);expect(container.querySelector('[role=alert]')).toBeNull();expect(container.textContent).toContain('Up to date');}
  expect(latest.groupedShapes!.filter(p=>p.name.startsWith('Retaining tab'))).toHaveLength(4);
 });
 it('toggles exploded inspection and loose screws immediately without regenerating geometry',async()=>{
  mount(true);tab('Artwork');const select=container.querySelector<HTMLSelectElement>('[aria-label="Attachment method"]')!;act(()=>{select.value='bosses';select.dispatchEvent(new Event('change',{bubbles:true}));});await settle();
  const key=latest.displayFrame!.generatedFor,art=latest.groupedShapes!.find(p=>p.id==='art')!.importedMesh;
  tab('Preview');act(()=>container.querySelector<HTMLInputElement>('[aria-label="Exploded view"]')!.click());
  expect(latest.displayFrame!.exploded).toBe(true);expect(latest.displayFrame!.generatedFor).toBe(key);expect(latest.groupedShapes!.find(p=>p.id==='art')!.importedMesh).toBe(art);
  act(()=>container.querySelector<HTMLInputElement>('[aria-label="Show screws on workplane"]')!.click());
  expect(latest.displayFrame!.showLooseScrews).toBe(false);expect(latest.groupedShapes!.filter(p=>p.kind==='thread').every(p=>p.elevation!>0)).toBe(true);
 });
 it('batches rapid settings into one geometry commit and cancels pending changes on undo',async()=>{
  mount();const original=latest;tab('Mounting');
  act(()=>{container.querySelector<HTMLInputElement>('[aria-label="Folding easel stand"]')!.click();});
  act(()=>{container.querySelector<HTMLInputElement>('[aria-label="Keyhole wall hangers"]')!.click();});
  expect(commits).toBe(0);await settle();expect(commits).toBe(1);expect(latest.displayFrame!.stand).toBe(true);
  act(()=>container.querySelector<HTMLInputElement>('[aria-label="Folding easel stand"]')!.click());
  act(()=>restore(original));await settle();expect(latest).toBe(original);expect(commits).toBe(1);
 });
 it('keeps working geometry when settings cannot build and recovers after correction',async()=>{
  mount();tab('Mounting');act(()=>container.querySelector<HTMLInputElement>('[aria-label="Folding easel stand"]')!.click());await settle();
  const children=latest.groupedShapes;tab('Frame');
  const input=container.querySelector<HTMLInputElement>('[aria-label="Opening width (mm)"]')!;
  const change=(value:string)=>act(()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(input,value);input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new FocusEvent('focusout',{bubbles:true}));});
  change('50');await settle();expect(container.querySelector('[role=alert]')).not.toBeNull();expect(latest.groupedShapes).toBe(children);
  change('120');await settle();expect(container.querySelector('[role=alert]')).toBeNull();expect(container.textContent).toContain('Up to date');
 });
 it('automatically switches corner assemblies and shows only the selected decorative settings',async()=>{
  mount();const select=container.querySelector<HTMLSelectElement>('[aria-label="Assembly Type"]')!;
  expect(select.value).toBe('mitered');expect(container.querySelector('[aria-label="Corner style"]')).toBeNull();
  act(()=>{select.value='blocks';select.dispatchEvent(new Event('change',{bubbles:true}));});await settle();
  expect(latest.groupedShapes!.filter(p=>p.name.includes(' corner block '))).toHaveLength(4);
  const styles=container.querySelector<HTMLSelectElement>('[aria-label="Corner style"]')!;
  for(const [style,label]of [['rounded','Corner radius (mm)'],['chamfered','Corner chamfer (mm)'],['raised','Raised corner offset (mm)']]){
   act(()=>{styles.value=style;styles.dispatchEvent(new Event('change',{bubbles:true}));});
   expect(container.querySelector(`[aria-label="${label}"]`)).not.toBeNull();await settle();expect(container.querySelector('[role=alert]')).toBeNull();
  }
  act(()=>{select.value='mitered';select.dispatchEvent(new Event('change',{bubbles:true}));});await settle();expect(latest.groupedShapes!.some(p=>p.name.includes(' corner block '))).toBe(false);
 });
 it('adds Cube with contextual dimensions, explicit rail minimum and automatic regeneration',async()=>{
  mount();const choose=(label:string,value:string)=>act(()=>{const select=container.querySelector<HTMLSelectElement>(`[aria-label="${label}"]`)!;select.value=value;select.dispatchEvent(new Event('change',{bubbles:true}));});
  choose('Assembly Type','blocks');await settle();choose('Corner style','cube');
  expect(container.querySelector('[data-help*="vertically staggered pockets"]')).not.toBeNull();expect(container.querySelector('[aria-label="Corner extension (mm)"]')).toBeNull();expect(container.querySelector('[aria-label="Block size (mm)"]')).not.toBeNull();
  await settle();expect(latest.displayFrame!.frame.profileWidth).toBe(26);expect(latest.groupedShapes!.filter(p=>p.name.includes('corner block (cube)'))).toHaveLength(4);
  choose('Edge treatment','rounded');await settle();expect(container.querySelector('[aria-label="Block edge radius (mm)"]')).not.toBeNull();expect(container.querySelector('[role=alert]')).toBeNull();
  const thick=latest.groupedShapes!.find(p=>p.name.includes('corner block (cube)'))!.height;
  act(()=>container.querySelector<HTMLInputElement>('[aria-label="Slim block depth"]')!.click());await settle();
  expect(latest.displayFrame!.frame.cornerBlock!.cube!.slim).toBe(true);expect(latest.groupedShapes!.find(p=>p.name.includes('corner block (cube)'))!.height).toBeLessThan(thick);expect(container.querySelector('[role=alert]')).toBeNull();
  act(()=>container.querySelector<HTMLInputElement>('[aria-label="Independent block dimensions"]')!.click());
  expect(container.querySelector('[aria-label="Block size (mm)"]')).toBeNull();for(const key of ['width','height','depth'])expect(container.querySelector(`[aria-label="Block ${key} (mm)"]`)).not.toBeNull();
  await settle();expect(latest.displayFrame!.frame.cornerBlock!.cube!.independent).toBe(true);expect(container.textContent).toContain('Up to date');
 });
 it('narrows rails while keeping chunky cubes and the artwork margin independent',async()=>{
  mount(true);
  const number=(label:string,value:string)=>act(()=>{const input=container.querySelector<HTMLInputElement>(`[aria-label="${label}"]`)!;Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(input,value);input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new FocusEvent('focusout',{bubbles:true}));});
  const choose=(label:string,value:string)=>act(()=>{const select=container.querySelector<HTMLSelectElement>(`[aria-label="${label}"]`)!;select.value=value;select.dispatchEvent(new Event('change',{bubbles:true}));});
  number('Content margin (mm)','50');await settle();number('Frame face width (mm)','47');await settle();choose('Assembly Type','blocks');await settle();choose('Corner style','cube');await settle();
  expect(latest.displayFrame!.frame.cornerBlock!.cube!.size).toBe(55);expect(latest.displayFrame!.frame.cornerBlock!.cube!.recessDepth).toBe(2);expect(container.querySelector('[aria-label="Seam chamfer (mm)"]')).toBeNull();
  const width=latest.displayFrame!.width,depth=latest.displayFrame!.depth;
  number('Frame face width (mm)','26');await settle();
  expect(latest.displayFrame!.frame.profileWidth).toBe(26);expect(latest.displayFrame!.frame.cornerBlock!.cube!.size).toBe(55);expect(latest.displayFrame!.margin).toBe(50);expect(latest.displayFrame!.width).toBe(width);expect(latest.displayFrame!.depth).toBe(depth);expect(container.querySelector('[role=alert]')).toBeNull();
 });
 it('applies optional miter relief automatically and hides it for other assemblies',async()=>{
  mount();expect(container.querySelector('[aria-label="Relief depth per face (mm)"]')).toBeNull();
  act(()=>container.querySelector<HTMLInputElement>('[aria-label="Relieve hidden miter faces"]')!.click());
  expect(container.querySelector<HTMLInputElement>('[aria-label="Relief depth per face (mm)"]')!.value).toBe('0.25');await settle();
  expect(latest.displayFrame!.frame.miterRelief!.enabled).toBe(true);expect(container.textContent).toContain('Up to date');
  const select=container.querySelector<HTMLSelectElement>('[aria-label="Assembly Type"]')!;act(()=>{select.value='blocks';select.dispatchEvent(new Event('change',{bubbles:true}));});
  expect(container.querySelector('[aria-label="Relieve hidden miter faces"]')).toBeNull();await settle();expect(container.querySelector('[role=alert]')).toBeNull();
 });
 it('converts to editable native objects without throwing away generated parts',async()=>{mount();tab('Mounting');act(()=>container.querySelector<HTMLInputElement>('[aria-label="Folding easel stand"]')!.click());await settle();const children=latest.groupedShapes;tab('Advanced');act(()=>button('Convert to editable objects').click());expect(latest.displayFrame).toBeUndefined();expect(latest.groupedShapes).toBe(children);});
});
