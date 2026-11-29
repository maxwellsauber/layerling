import {expect,it} from 'vitest';
import {projectParameterPatch,projectParameterValue} from '@/components/workplane/ShapeInspector';
import {canonicalizeShape} from '@/lib/workplaneShapes';
import {DEFAULT_WORKPLANE_WORKSPACE as workspace} from '@/lib/workplaneSettings';
import type {WorkplaneShape} from '@/types/layerling';
const box:WorkplaneShape={id:'box',name:'Box',kind:'box',x:0,z:0,size:40,width:40,depth:30,height:20,rotation:0,color:'#f00'};
it('validates the overall tapered width that the property actually updates',()=>{
 const tapered={...box,taperTopWidth:80,taperTopDepth:30};
 expect(projectParameterValue(tapered,'width',workspace)).toBe(80);
 const next=canonicalizeShape({...tapered,...projectParameterPatch(tapered,'width',120,workspace)});
 expect(next.width).toBe(60);
 expect(projectParameterValue(next,'width',workspace)).toBe(120);
});
it('reads the same axis written by the oriented inspector',()=>{
 const rotated={...box,rotation:90};
 const next=canonicalizeShape({...rotated,...projectParameterPatch(rotated,'width',75,workspace)});
 expect(projectParameterValue(next,'width',workspace)).toBe(75);
});
it('supports variable height and positions on constrained sketches without permitting outline resizing',async()=>{
 const {supportsParameterField}=await import('@/lib/projectVariables');
 const constrained={...box,sketchOperation:'extrude' as const,sketchProfile:{points:[{id:'a',x:0,z:0},{id:'b',x:40,z:0}],segments:[{id:'ab',startId:'a',endId:'b'}],constraints:[{id:'d',kind:'distance' as const,a:'a',b:'b',value:40}]}};
 expect(supportsParameterField(constrained,'height')).toBe(true);
 const next={...constrained,...projectParameterPatch(constrained,'height',100,workspace)};
 expect(next.height).toBe(100);expect(next.sketchProfile).toBe(constrained.sketchProfile);
 expect(supportsParameterField(constrained,'positionZ')).toBe(true);
 expect(supportsParameterField(constrained,'width')).toBe(false);
 expect(()=>projectParameterPatch(constrained,'width',100,workspace)).toThrow();
});

it('keeps driven Y positions relative to upstream multi-row build plates',()=>{
 const multi={...workspace,plates:['One','Two','Three','Four'],platesPerRow:2};
 const plateZ=workspace.depth+20,shape={...box,z:plateZ};
 expect(projectParameterValue(shape,'positionY',multi)).toBe(0);
 const next={...shape,...projectParameterPatch(shape,'positionY',12,multi)};
 expect(next.z).toBe(plateZ-12);
 expect(projectParameterValue(next,'positionY',multi)).toBe(12);
});
