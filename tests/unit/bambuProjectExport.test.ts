import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {describe,it,expect} from 'vitest';
import {strFromU8,unzipSync} from 'fflate';
import {exportBambuProject,type BambuProjectPlate} from '@/lib/bambuProjectExport';
const mesh=(name:string,color='#FF0000')=>({name,color,vertices:[[4,0,4],[14,0,4],[4,0,14],[4,10,4]] as [number,number,number][],faces:[[0,2,1],[0,1,3],[0,3,2],[1,2,3]] as [number,number,number][]});
describe('Bambu multi-plate project',()=>{
 it('maps every grouped object to exactly one named plate with valid resources and Bambu grid transforms',async()=>{
  const plates:BambuProjectPlate[]=Array.from({length:5},(_,i)=>({name:`Plate ${i+1} & parts`,objects:[{name:`Object ${i+1}`,meshes:[mesh('Base'),mesh('Blue detail','#0000FF')]}]}));
  const bytes=await exportBambuProject(plates,256),files=unzipSync(bytes),model=strFromU8(files['3D/3dmodel.model']),config=strFromU8(files['Metadata/model_settings.config']);
  expect(config.match(/<plate>/g)).toHaveLength(5);expect(config.match(/<model_instance>/g)).toHaveLength(5);expect(model.match(/<item /g)).toHaveLength(5);expect(model.match(/<component /g)).toHaveLength(10);expect(config).toContain('Plate 1 &amp; parts');
  const ids=[...model.matchAll(/<object id="(\d+)"/g)].map(m=>m[1]);expect(new Set(ids).size).toBe(ids.length);
  for(const m of config.matchAll(/key="object_id" value="(\d+)"/g))expect(ids).toContain(m[1]);
  for(const m of model.matchAll(/<component objectid="(\d+)"/g))expect(ids).toContain(m[1]);
  expect(model).toContain('1 0 0 0 1 0 0 0 1 307.2 0 0');expect(model).toContain('1 0 0 0 1 0 0 0 1 0 -307.2 0');
  const settings=JSON.parse(strFromU8(files['Metadata/project_settings.config']));expect(settings.filament_colour).toEqual(['#FF0000','#0000FF']);expect(settings.printable_area).toContain('256x256');expect(settings.printer_settings_id).toBe('Bambu Lab X1 Carbon 0.4 nozzle');expect(settings.machine_start_gcode).not.toBe('G28 ; home all axes\nG1 Z5 F5000 ; lift nozzle\n');expect(settings.inherits_group.at(-1)).toBe(settings.printer_settings_id);expect(settings.different_settings_to_system.every((v:string)=>v==='')).toBe(true);expect(Object.keys(files).some(k=>/Metadata\/(printer|filament)_/.test(k))).toBe(false);expect(settings.inherits_group).toHaveLength(4);expect(settings.filament_is_support).toHaveLength(2);expect(model).toContain('<metadata name="Designer">Layerling</metadata>');
  if(process.env.LAYERLING_BAMBU_SMOKE){const {writeFileSync}=await import('node:fs');writeFileSync(join(tmpdir(),'layerling-multiplate-smoke.3mf'),bytes);}
 });
 it('uses native stock identities for each supported printer without custom G-code overrides',async()=>{
  for(const printer of ['x1c','a1','h2d'] as const){
   const files=unzipSync(await exportBambuProject([{name:'One',objects:[{name:'Part',meshes:[mesh('Part')]}]}],256,'Stock profile',printer));
   if(process.env.LAYERLING_BAMBU_SMOKE){const {writeFileSync}=await import('node:fs');writeFileSync(join(tmpdir(),`layerling-stock-${printer}.3mf`),await exportBambuProject([{name:'One',objects:[{name:'Part',meshes:[mesh('Part')]}]}],256,'Stock profile',printer));}
   const settings=JSON.parse(strFromU8(files['Metadata/project_settings.config']));
   expect(settings.printer_settings_id).toMatch(/^Bambu Lab /);expect(settings.inherits_group).toEqual([settings.print_settings_id,settings.filament_settings_id[0],settings.printer_settings_id]);
   expect(settings.different_settings_to_system).toEqual(['','','']);expect(settings.machine_start_gcode.length).toBeGreaterThan(1000);expect(settings.machine_start_gcode).toMatch(/machine:/);
   expect(settings.machine_start_gcode).not.toContain('G1 Z5 F5000 ; lift nozzle');
  }
 });
 it('rejects invalid plates and misplaced objects',async()=>{
  await expect(exportBambuProject([],256)).rejects.toThrow(/plates/);
  await expect(exportBambuProject([{name:'Empty',objects:[]}],256)).rejects.toThrow(/plates/);
  await expect(exportBambuProject([{name:'Big',objects:[{name:'Part',meshes:[mesh('Part')]}]}],300,'Too big','a1')).rejects.toThrow(/printer bed/);
  const m=mesh('Outside');m.vertices[0][0]=-2;await expect(exportBambuProject([{name:'Outside',objects:[{name:'Outside',meshes:[m]}]}],256)).rejects.toThrow(/outside/);
 });
});
