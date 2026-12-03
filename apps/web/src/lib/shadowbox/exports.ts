import {zipSync,strToU8} from 'fflate';
import {exportBambuProject,type BambuProjectPlate} from '@/lib/bambuProjectExport';
import {svg,dxf,arrangeFrameParts} from '@/lib/terrain/exports';
import type {LaserPath} from '@/lib/terrain/manufacturing';
import type {ShadowboxState} from './model';
import type {ShadowboxResult} from './geometry';
export async function shadowboxProject(result:ShadowboxResult){
 const {meshForShape}=await import('@/lib/editorMeshCore');
 const plates:BambuProjectPlate[]=arrangeFrameParts(result.printParts,320).map((layout,i)=>({name:`Shadowbox ${i+1}`,objects:layout.map(p=>({name:p.name,meshes:[{...meshForShape(p),name:p.name,color:p.color}]}))}));
 return exportBambuProject(plates,320,'SVG Shadowbox','h2d');
}
export function shadowboxCutFiles(result:Pick<ShadowboxResult,'cutProfiles'> & Partial<Pick<ShadowboxResult,'patternCuts'>>){
 const files:Record<string,Uint8Array>={};
 result.cutProfiles.forEach((points,i)=>{
  const paths:LaserPath[]=[{points,closed:true,operation:'cut'}];
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),x=Math.min(...xs),y=Math.max(...ys);
  files[`acrylic-${i+1}.svg`]=strToU8(svg(paths,Math.max(...xs)-x,y-Math.min(...ys),[-x,y]));
  files[`acrylic-${i+1}.dxf`]=strToU8(dxf(paths));
 });
 for(const insert of result.patternCuts??[]){const paths:LaserPath[]=insert.contours.map(points=>({points,closed:true,operation:'cut'})),points=insert.contours.flat(),xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),x=Math.min(...xs),y=Math.max(...ys);files[`${insert.name}.svg`]=strToU8(svg(paths,Math.max(...xs)-x,y-Math.min(...ys),[-x,y]));files[`${insert.name}.dxf`]=strToU8(dxf(paths));}
 return files;
}
export async function shadowboxArchive(s:ShadowboxState,result:ShadowboxResult){
 const [{meshForShape},{exportMeshesToStl},{exportMeshesTo3mfAsync}]=await Promise.all([import('@/lib/editorMeshCore'),import('@/lib/stlExport'),import('@/lib/threemfExport')]);
 s=result.shape.shadowbox??s;
 const files:Record<string,Uint8Array>={...shadowboxCutFiles(result)};
 files['Shadowbox-H2D.3mf']=await shadowboxProject(result);
 result.printParts.forEach((p,i)=>{files[`${i+1}-${p.name.replace(/[^a-z0-9]+/gi,'-')}.stl`]=new Uint8Array(exportMeshesToStl([meshForShape(p)]));});
 files['assembly.3mf']=await exportMeshesTo3mfAsync(result.parts.map(p=>({...meshForShape(p),name:p.name,color:p.color})),{title:'SVG Shadowbox assembled printed parts'});
 files['manifest.json']=strToU8(JSON.stringify({version:1,units:'mm',settings:s,printed:result.printParts.map(p=>({name:p.name,quantity:1})),acrylic:{quantity:result.acrylic.length,thickness:s.acrylicThickness,clearancePerSide:s.cutClearance,kerf:s.kerf},patternedInserts:result.patternCuts??[],nativeClickBumps:result.counts,warnings:result.warnings},null,2));
 files['START-HERE.txt']=strToU8(`SVG Shadowbox\nOpen Shadowbox-H2D.3mf as a project in Bambu Studio. All production quantities are laid out on H2D plates. Acrylic is excluded from printing. Individual STL parts are already grounded in their print orientation.\n\nPrint the front bezel with the lip DOWN and visible face UP, as supplied. The body prints upright; the rear lid prints outside face down, inside face and lip up. Print the separate rear insert retainer flat face down, as supplied. The backing has recessed dovetail channels and no attached hinge housings. Print the two supplied slide-in brackets separately in their supplied side orientations; use local supports if your slicer indicates unsupported knuckle regions. Check filament and process settings before slicing.\nLaser-cut the acrylic SVG or DXF files at 100% in millimeters. Red paths are cuts. Perimeter clearance is ${s.cutClearance} mm PER SIDE (${2*s.cutClearance} mm total reduction in each dimension). Kerf compensation ${s.kerf} mm is already applied; do not apply it twice.\n\nLoad acrylic through the front onto its support seat, then snap in the bezel. Internal acrylic and Patties inserts load from the rear with their numbered spacer rings. Patties inserts are included as printed parts; vertical-hole patterns also have pattern-insert SVG/DXF drawings for optional laser cutting. Choose either printing or cutting for each insert. Tilted holes require printing. Pattern insert thickness follows its layer setting, not the acrylic thickness. For rear inserts, lay the acrylic and/or patterned panel into the rear lid, add the supplied spacer, then snap in the separate retaining ring. All insert parts are supplied in flat print orientations. Mounting screws enter from the outside back through clearance holes in the backing. With a selected object, matching threads are cut into the exported copy of that object. Print that modified object, not the unchanged original. Object-local mounting positions move with its placement. Recess mode makes a locating pocket for gluing; Both adds rear screws as well. Without a selected object, make matching threaded sockets in your physical object separately. For the easel, lower each bracket tongue into its local rounded drop-in pocket, 10 mm outboard of its final position. Slide bracket 1 rightward and bracket 2 leftward by 10 mm until their inward stops engage. Fit the flap between the bracket knuckles, then insert both retained hinge pins fully. The connected flap fixes bracket spacing and prevents them sliding out; remove the pins and flap before sliding either bracket outward 10 mm and lifting it from its pocket. Close the rear lid last. Both ends use the native Lid click bumps and matching dimple pockets. Fit depends on material and printer; test a small complete shadowbox before committing to a large design.\n${result.warnings.join('\n')}`);
 return zipSync(files);
}
