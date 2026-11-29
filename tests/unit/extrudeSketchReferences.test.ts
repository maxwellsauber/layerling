import { describe, expect, it, vi } from 'vitest';
import { needsExtrudeSketchRefresh, refreshSketchReferences, unlinkExtrudeSketch, validateSketchReferences } from '@/lib/sketchReferences';
import { applySketchConstraints } from '@/lib/sketchConstraints';
import { queryDependencies } from '@/lib/dependencyQuery';
import { loftProfileFromSketch } from '@/lib/loftSketch';
import { loftShapePatch } from '@/lib/loftGeometry';
import type { SketchProfile, WorkplaneShape } from '@/types/layerling';

export const profile:SketchProfile={points:[{id:'a',x:0,z:0},{id:'b',x:20,z:0},{id:'c',x:20,z:10},{id:'d',x:0,z:10}],segments:[{id:'ab',startId:'a',endId:'b'},{id:'bc',startId:'b',endId:'c'},{id:'cd',startId:'c',endId:'d'},{id:'da',startId:'d',endId:'a'}],constraints:[{id:'horizontal',kind:'horizontal',a:'a',b:'b'}]};
const source:WorkplaneShape={id:'A',name:'Source',kind:'mesh',x:0,z:0,elevation:0,width:20,depth:10,height:2,size:20,rotation:0,color:'#f00',sketchProfile:profile,sketchOperation:'extrude'};
const linked=(id:string,height=10):WorkplaneShape=>({...source,id,name:id,height,x:50,elevation:12,rotation:30,sketchSourceId:'A'});
const edited={...source,sketchProfile:{...profile,points:profile.points.map(p=>({...p,x:p.x*2}))}};
const build=async(body:WorkplaneShape,sketchProfile:SketchProfile)=>({...body,width:40,sketchProfile});

describe('linked Extrude sketches',()=>{
  it('refreshes direct and chained consumers in dependency order and leaves independent feature settings intact',async()=>{
    const first=linked('B',10),second={...linked('C',25),sketchSourceId:'B'};
    const builder=vi.fn(build);
    const next=await refreshSketchReferences([second,edited,first],[second,source,first],builder);
    expect(builder.mock.calls.map(call=>call[0].id)).toEqual(['B','C']);
    for(const body of [next[0],next[2]]){expect(body.sketchProfile).toEqual(expect.objectContaining({points:edited.sketchProfile.points}));expect(body.x).toBe(50);expect(body.elevation).toBe(12);expect(body.rotation).toBe(30);}
    expect(next[0].height).toBe(25);expect(next[2].height).toBe(10);
    expect(needsExtrudeSketchRefresh(next)).toBe(false);
  });
  it('unlinks only one editable sketch, remaps local constraint entities and preserves global expressions',async()=>{
    const bound={...profile,constraints:[...profile.constraints!,{id:'length',kind:'distance' as const,a:'a',b:'b',value:20,dimensionBinding:{expression:'width',refs:{width:'global-width'}}}]};
    const original={...source,sketchProfile:bound};
    let counter=0;const independent=unlinkExtrudeSketch({...linked('C'),sketchProfile:bound},original,()=>`new-${++counter}`);
    expect(independent.sketchSourceId).toBeUndefined();expect(independent.height).toBe(10);expect(independent.elevation).toBe(12);
    expect(independent.sketchProfile!.points[0].id).not.toBe('a');
    expect(independent.sketchProfile!.constraints![0].a).toBe(independent.sketchProfile!.points[0].id);
    expect(independent.sketchProfile!.constraints![1].dimensionBinding).toEqual(bound.constraints[1].dimensionBinding);
    expect(applySketchConstraints(independent.sketchProfile!).ok).toBe(true);
    const next=await refreshSketchReferences([edited,linked('B'),independent],[original,linked('B'),independent],build);
    expect(next[2]).toBe(independent);expect(next[1].width).toBe(40);
    expect(original.sketchProfile.points[0].id).toBe('a');
  });
  it('preserves missing references and their last valid solids, and reports them in the inspector',async()=>{
    const body=linked('B');const next=await refreshSketchReferences([body],[source,body],vi.fn(build));
    expect(next[0]).toBe(body);expect(queryDependencies(next,[]).inspect('object','B').health).toBe('Missing reference');
    expect(unlinkExtrudeSketch(body,undefined,id=>`copy-${id}`).sketchProfile).toBeDefined();
  });
  it('rejects cycles, including cycles through Loft, and leaves the input unchanged on failed builds',async()=>{
    const first=linked('B');expect(()=>validateSketchReferences([{...source,sketchSourceId:'B'},first])).toThrow(/Circular/);
    const loft={...source,id:'loft',kind:'loft' as const,sketchProfile:undefined,loftTopSvg:loftProfileFromSketch(first)};
    expect(()=>validateSketchReferences([{...first,sketchSourceId:'loft'},loft])).toThrow(/Circular/);
    const before=JSON.stringify([edited,first]);
    await expect(refreshSketchReferences([edited,first],[source,first],async()=>{throw Error('Invalid topology');})).rejects.toThrow('Invalid topology');
    expect(JSON.stringify([edited,first])).toBe(before);
  });
  it('retains links on ordinary object duplication and updates Loft consumers of the same source',async()=>{
    const first=linked('B'),duplicate={...first,id:'copy'};
    const base={...source,id:'loft',kind:'loft' as const,sketchProfile:undefined};
    const loft={...base,...loftShapePatch(base,{topOutline:'svg',topSvg:loftProfileFromSketch(source)})};
    const next=await refreshSketchReferences([edited,first,duplicate,loft],[source,first,loft],build);
    expect(next[2].sketchSourceId).toBe('A');expect(next[3].loftTopSvg?.sketchId).toBe('A');expect(next[3].loftTopWidth).toBe(loft.loftTopWidth);
    expect(queryDependencies(next,[]).inspect('object','A').outgoing).toHaveLength(3);
  });
  it('does not rebuild for placement, independent height or source-name changes',async()=>{
    const builder=vi.fn(build),body={...linked('B'),height:75};
    expect(needsExtrudeSketchRefresh([{...source,x:100,name:'Renamed'},body])).toBe(false);
    const next=await refreshSketchReferences([{...source,x:100,name:'Renamed'},body],[source,body],builder);
    expect(builder).not.toHaveBeenCalled();expect(next[1]).toBe(body);
  });
});
