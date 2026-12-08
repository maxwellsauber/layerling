// @vitest-environment jsdom
import {beforeAll,it,expect} from 'vitest';
import manifoldModule,{type ManifoldToplevel} from 'manifold-3d';
import {planetaryExampleProject,type PlanetaryExample} from '@/lib/planetary/examples';
import {importLylProject} from '@/lib/lylProject';
import {preparePlanetaryExample} from '@/lib/planetary/insertExample';
import {boundsForShapes} from '@/lib/editorMeshCore';
import {planetaryKey} from '@/lib/planetary/model';
import {needsPlanetaryReferenceRefresh} from '@/lib/planetary/references';
import {resolveProjectVariables,evaluateVariableExpression,type ProjectVariable} from '@/lib/projectVariables';
import type {WorkplaneShape} from '@/types/layerling';
let r:ManifoldToplevel;beforeAll(async()=>{r=await manifoldModule();r.setup();});
const existing:WorkplaneShape={id:'existing',name:'Existing design',kind:'box',width:40,depth:40,height:10,size:40,x:150,z:20,elevation:0,rotation:0,color:'#fff'};
for(const example of ['classic','orbiting-artwork','kinetic-logo','product-family','concentric','hand-crank','full-crank-kit','crank-kit-assembly'] as PlanetaryExample[])it(`inserts ${example} with fresh IDs and no changes to the existing design`,async()=>{
 const restored=await importLylProject(await planetaryExampleProject(example,r));
 const before=JSON.stringify(existing),variables:ProjectVariable[]=[{id:'existing-diameter',name:'diameter',expression:'200',refs:{}}];
 const incoming=restored.history[restored.historyIndex]?.variables??[];
 const a=preparePlanetaryExample(restored.shapes,incoming,[existing],variables);
 const b=preparePlanetaryExample(restored.shapes,incoming,[existing,...a.shapes],a.variables);
 expect(JSON.stringify(existing)).toBe(before);expect(variables).toHaveLength(1);
 expect(boundsForShapes(a.shapes).minX).toBeCloseTo(boundsForShapes([existing]).maxX+20);
 expect(boundsForShapes(b.shapes).minX).toBeGreaterThan(boundsForShapes(a.shapes).maxX);
 expect(new Set([...a.shapes,...b.shapes].map(s=>s.id)).size).toBe(a.shapes.length+b.shapes.length);
 expect(a.shapes[0].planetary!.generatedFor).toBe(planetaryKey(a.shapes[0].planetary!));
 expect(needsPlanetaryReferenceRefresh([...a.shapes,...b.shapes])).toBe(false);
 if(example==='orbiting-artwork'||example==='kinetic-logo'){
  expect(a.shapes[0].planetary!.attachments![0].sourceId).toBe(a.shapes[1].id);
  expect(b.shapes[0].planetary!.attachments![0].sourceId).toBe(b.shapes[1].id);
 }
 if(example==='product-family'){
  const values=resolveProjectVariables(b.variables);
  expect(b.variables.map(v=>v.name)).toEqual(['diameter','diameter_2','gap','diameter_3','gap_2']);
  expect(evaluateVariableExpression(a.shapes[0].parameterBindings!.planetaryDiameter,values)).toBe(70);
  expect(evaluateVariableExpression(b.shapes[0].parameterBindings!.planetaryGap,values)).toBe(.16);
  expect(values.get('existing-diameter')).toBe(200);
 }
},30_000);
