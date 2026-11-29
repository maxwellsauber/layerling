// Stock BBL profiles shipped with Bambu Studio 2.8.2.61 (AGPL-3.0).
// References and matching settings preserve native preset validation.
import profiles from './bambuStockProfiles.json';
export type BambuPrinterId=keyof typeof profiles;
export const BAMBU_EXPORT_PRINTERS=Object.entries(profiles).map(([id,p])=>({id:id as BambuPrinterId,label:p.label,bed:Math.min(p.width,p.depth)}));
import {strFromU8,strToU8,unzipSync,zipSync} from 'fflate';
import {exportMeshesTo3mfAsync,type ThreeMfExportMesh} from './threemfExport';
export type BambuProjectObject={name:string;meshes:ThreeMfExportMesh[]};
export type BambuProjectPlate={name:string;objects:BambuProjectObject[]};
const xml=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'');
/** BambuStudio's bbs_3mf.cpp model_settings plate records and PartPlate grid.
 * Geometry/painting still use our standard 3MF writer. The export target is an explicit stock printer/process
 * selection; filament colors remain editable before slicing.
 */
export async function exportBambuProject(plates:BambuProjectPlate[],bedSize:number,title='Layerling manufacturing',printer:BambuPrinterId='x1c'){
 const profile=profiles[printer];
 if(!profile||bedSize>Math.min(profile.width,profile.depth))throw Error('Parts exceed the selected printer bed. Choose a larger printer or reduce the maximum rail length and backing dimensions.');
 if(!plates.length||plates.length>36||plates.some(p=>!p.objects.length)||!Number.isFinite(bedSize)||bedSize<20)throw Error('Bambu project requires 1–36 nonempty plates and a valid bed size.');
 const meshes:ThreeMfExportMesh[]=[],objects:{id:number;plate:number;name:string;parts:{id:number;name:string;color:string}[]}[]=[];
 const colors:string[]=[];
 for(const [plate,p]of plates.entries())for(const o of p.objects){
  if(!o.meshes.length)throw Error('A Bambu project object needs printable geometry.');
  const parts=o.meshes.map(m=>{
   if(!m.faces.length||!m.vertices.length)throw Error('A Bambu project part needs triangles.');
   const color=m.color&&/^#[0-9a-f]{6}$/i.test(m.color)?m.color.toUpperCase():'#D97813';
   for(const c of [color,...(m.faceColors??[]).map(c=>/^#[0-9a-f]{6}$/i.test(c)?c.toUpperCase():'#D97813')])if(!colors.includes(c))colors.push(c);
   for(const v of m.vertices)if(!v.every(Number.isFinite)||v[0]<-.01||v[0]>bedSize+.01||v[2]<-.01||v[2]>bedSize+.01||v[1]<-.01)throw Error(`${o.name} is outside its project plate or below the bed.`);
   const id=meshes.length+2;
   // Existing layouts use positive Layerling Z; 3MF Y must be positive
   // within each bed before adding Bambu's plate-grid translation.
   meshes.push({...m,vertices:m.vertices.map(([x,y,z])=>[x,y,z-bedSize] as [number,number,number])});
   return {id,name:m.name,color};
  });
  objects.push({id:0,plate,name:o.name,parts});
 }
 const files=unzipSync(await exportMeshesTo3mfAsync(meshes,{title}));
 let model=strFromU8(files['3D/3dmodel.model']);
 // Bambu gates project settings on this compatibility marker (not on
 // model_settings presence). Keep actual authorship in a separate field.
 model=model.replace('<metadata name="Application">layerling</metadata>','<metadata name="Application">BambuStudio-02.00.00.00</metadata><metadata name="Designer">Layerling</metadata><metadata name="BambuStudio:3mfVersion">1</metadata>');
 const cols=Math.ceil(Math.sqrt(plates.length)),strideX=profile.width*1.2,strideY=profile.depth*1.2;
 const groups:string[]=[],items:string[]=[],records:string[]=[];
 objects.forEach((o,i)=>{
  o.id=meshes.length+3+i;
  groups.push(`<object id="${o.id}" type="model" name="${xml(o.name)}"><components>${o.parts.map(p=>`<component objectid="${p.id}"/>`).join('')}</components></object>`);
  items.push(`<item objectid="${o.id}" transform="1 0 0 0 1 0 0 0 1 ${(o.plate%cols)*strideX} ${-Math.floor(o.plate/cols)*strideY} 0" printable="1"/>`);
  records.push(`<object id="${o.id}"><metadata key="name" value="${xml(o.name)}"/><metadata key="extruder" value="${colors.indexOf(o.parts[0].color)+1}"/>${o.parts.map(p=>`<part id="${p.id}" subtype="normal_part"><metadata key="name" value="${xml(p.name)}"/><metadata key="extruder" value="${colors.indexOf(p.color)+1}"/></part>`).join('')}</object>`);
 });
 model=model.replace('</resources>',`${groups.join('\n')}</resources>`).replace(/<build>[\s\S]*?<\/build>/,`<build>${items.join('\n')}</build>`);
 files['3D/3dmodel.model']=strToU8(model);
 const meta=(key:string,value:string|number)=>`<metadata key="${key}" value="${xml(String(value))}"/>`;
 files['Metadata/model_settings.config']=strToU8(`<?xml version="1.0" encoding="UTF-8"?><config>${records.join('')}${plates.map((p,i)=>`<plate>${meta('plater_id',i+1)}${meta('plater_name',p.name)}${meta('locked','false')}${objects.filter(o=>o.plate===i).map(o=>`<model_instance>${meta('object_id',o.id)}${meta('instance_id',0)}${meta('identify_id',o.id)}</model_instance>`).join('')}</plate>`).join('')}</config>`);
 // Use identified, unmodified stock profiles rather than anonymous generic
 // machine defaults. No embedded printer/filament preset files or custom G-code.
 const settings:Record<string,unknown>={...profile.settings};
 for(const [key,value]of Object.entries(settings))if(key.startsWith('filament_')&&Array.isArray(value)&&value.length===1)settings[key]=colors.map(()=>value[0]);
 files['Metadata/project_settings.config']=strToU8(JSON.stringify({...settings,
  inherits_group:[profile.process,...colors.map(()=>profile.filament),profile.printer],
  different_settings_to_system:['',...colors.map(()=>''),''],
  printer_settings_id:profile.printer,print_settings_id:profile.process,
  filament_settings_id:colors.map(()=>profile.filament),filament_colour:colors,
 }));
 files['[Content_Types].xml']=strToU8(strFromU8(files['[Content_Types].xml']).replace('</Types>','<Default Extension="config" ContentType="application/octet-stream"/></Types>'));
 return zipSync(files,{level:6});
}
