// @vitest-environment jsdom
import {tessellateWithRuledStrips} from '@/lib/cadRuledStrips';
import {closeFlatMeshGaps} from '@/lib/meshHoleFill';
import {sketchCadDeflection} from '@/lib/sketchCadDeflection';
import {it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import {OcctKernel} from 'occt-wasm';
import {sketchProfileFromSvg,svgSketchMatchesMesh,svgSketchIsClosed} from '@/lib/svgSketch';
import {importedShapeFromSvg} from '@/lib/svgImport';
import {cadSketchRegions} from '@/lib/sketchCadProfile';
import {pathWire} from '@/lib/sketchCadWire';
import {shapeFromCadMesh} from '@/lib/editorSketchCad';
it('imports the closed chunky heart as an exact editable body',async()=>{
 const source=readFileSync('tests/fixtures/maxgallows-heart-chunky.svg','utf8'),profile=sketchProfileFromSvg(source)!;
 expect(profile).not.toBeNull();
 const cad=await OcctKernel.init({wasm:join(dirname(fileURLToPath(import.meta.resolve('occt-wasm'))),'occt-wasm.wasm')});
 const regions=cadSketchRegions(profile);expect(regions).toHaveLength(1);
 const solid=cad.extrude(cad.makeFace(pathWire(cad,regions[0].outer)),0,4,0);expect(cad.isValid(solid)).toBe(true);
 const d=sketchCadDeflection(profile),mesh=closeFlatMeshGaps(tessellateWithRuledStrips(cad,solid,{linearDeflection:d.linear,angularDeflection:d.angular})),reference=importedShapeFromSvg('heart.svg',source);
 const body=shapeFromCadMesh({...reference,kind:'sketch',sketchProfile:profile},mesh.positions,mesh.normals,mesh.indices,"")!;
 expect(svgSketchIsClosed(body)).toBe(true);expect(svgSketchMatchesMesh(body,reference)).toBe(true);
});
