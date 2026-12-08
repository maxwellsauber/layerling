import { describe, expect, it } from "vitest";
import { linkedMirrorSketchSelection } from "@/lib/sketchLinkedMirror";
import { mirrorSketchSelection, reflectSketchPoint, SKETCH_MIRROR_VERTICAL } from "@/lib/sketchMirror";
import { applySketchConstraints, sketchConstraintRelationships, removeSketchConstraintRelationship, validSketchConstraints } from "@/lib/sketchConstraints";
import { sketchPrimitiveGeometry } from "@/lib/sketchPrimitives";
import { cloneSketchProfile } from "@/lib/sketchSmoothHandles";
import type { SketchProfile } from "@/types/layerling";

const source = (): SketchProfile => ({points:[{id:"a",x:10,z:10},{id:"b",x:20,z:30},{id:"u",x:0,z:-50},{id:"v",x:0,z:50}],
  segments:[{id:"source",startId:"a",endId:"b"},{id:"axis",startId:"u",endId:"v",construction:true}]});
const selected={kind:"segment" as const,id:"source"};
const factory=()=>{let id=0;return(prefix:string)=>`${prefix}-${++id}`;};
function linked(profile=source(), across: "vertical" | "horizontal" | {segmentId:string}={segmentId:"axis"}) {
  const result=linkedMirrorSketchSelection(profile,selected,across,factory());expect(result.ok).toBe(true);
  if(!result.ok)throw Error(result.message);return result;
}
function solve(profile:SketchProfile,moved=new Set<string>()) {
  const result=applySketchConstraints(profile,moved);expect(result.ok).toBe(true);if(!result.ok)throw Error(JSON.stringify(result.failure));return result.profile;
}
const at=(p:SketchProfile,id:string)=>p.points.find(p=>p.id===id)!;
function expectReflected(profile:SketchProfile) {
  const rule=profile.constraints!.find(r=>r.kind==="symmetry")!;if(rule.kind!=="symmetry")throw Error("Missing symmetry");
  const a=at(profile,rule.axis[0]),b=at(profile,rule.axis[1]);const length=Math.hypot(b.x-a.x,b.z-a.z);
  for(const [pId,qId] of [[rule.a,rule.b],...(rule.pair?[rule.pair]:[])]){
    const p=at(profile,pId),q=at(profile,qId),nx=-(b.z-a.z)/length,nz=(b.x-a.x)/length,d=(p.x-a.x)*nx+(p.z-a.z)*nz;
    expect(q.x).toBeCloseTo(p.x-2*d*nx,4);expect(q.z).toBeCloseTo(p.z-2*d*nz,4);
  }
}

describe("optional associative Mirror",()=>{
  it("preserves independent Mirror behavior by default",()=>{
    const result=mirrorSketchSelection(source(),selected,SKETCH_MIRROR_VERTICAL,factory())!;
    expect(result.profile.constraints).toBeUndefined();expect(result.profile.points).toHaveLength(6);
  });
  it("creates one coherent segment symmetry with persisted correspondence",()=>{
    const result=linked();expect(result.profile.constraints).toHaveLength(1);expect(validSketchConstraints(result.profile)).toHaveLength(1);
    expectReflected(solve(result.profile));expect(result.profile.segments).toHaveLength(3);
  });
  it.each(["original","copy"])("updates in both directions when %s moves",side=>{
    const result=linked();let profile=solve(result.profile);at(profile,"u").locked=true;at(profile,"v").locked=true;
    const id=side==="original"?"a":result.pointIds[0];at(profile,id).x+=12;at(profile,id).z+=7;
    const desired={...at(profile,id)};profile=solve(profile,new Set([id]));expectReflected(profile);expect(at(profile,id)).toEqual(desired);
  });
  it.each(["a","copy"])("keeps an unheld origin axis steady during a normal %s drag",side=>{
    const result=linked(source(),"vertical"),profile=result.profile;
    const rule=profile.constraints![0];if(rule.kind!=="symmetry")throw Error("Missing symmetry");
    const axis=rule.axis.map(id=>({...at(profile,id)}));
    const id=side==="copy"?result.pointIds[0]:side;at(profile,id).x+=12;
    const solved=solve(profile,new Set([id]));expectReflected(solved);expect(rule.axis.map(id=>at(solved,id))).toEqual(axis);
  });
  it("follows axis movement and rotation",()=>{
    let profile=linked().profile;at(profile,"u").x=15;at(profile,"v").x=35;
    profile=solve(profile,new Set(["u","v"]));expectReflected(profile);
  });
  it.each(["vertical","horizontal"] as const)("persists an editable construction axis for %s mirrors",axis=>{
    const result=linked(source(),axis);expectReflected(solve(result.profile));
    const rule=result.profile.constraints![0];if(rule.kind!=="symmetry")throw Error("Missing symmetry");
    expect(result.profile.segments.some(s=>s.construction && s.startId===rule.axis[0] && s.endId===rule.axis[1])).toBe(true);
    expect(at(result.profile,rule.axis[0]).locked).not.toBe(true);
  });
  it("supports individual points",()=>{
    const result=linkedMirrorSketchSelection(source(),{kind:"point",id:"a"},{segmentId:"axis"},factory());
    expect(result.ok).toBe(true);if(!result.ok)return;expect(result.profile.constraints).toHaveLength(1);expectReflected(solve(result.profile));
  });
  it("keeps a shared on-axis endpoint on the axis without duplicate point equations",()=>{
    const profile=source();at(profile,"a").x=0;const result=linked(profile);expect(result.pointIds).toHaveLength(1);
    expect(result.profile.constraints?.map(r=>r.kind).sort()).toEqual(["point-on-line","symmetry"]);
    expect(validSketchConstraints(result.profile)).toHaveLength(2);expectReflected(solve(result.profile));
  });
  it("does not duplicate equations at shared polyline vertices",()=>{
    const profile=source();profile.points.push({id:"c",x:40,z:10});profile.segments.push({id:"second",startId:"b",endId:"c"});
    const result=linkedMirrorSketchSelection(profile,{kind:"multiple",pointIds:[],segmentIds:["source","second"]},{segmentId:"axis"},factory());
    expect(result.ok).toBe(true);if(!result.ok)return;
    expect(result.profile.constraints).toHaveLength(2);expect(validSketchConstraints(result.profile)).toHaveLength(2);
    const relationships=sketchConstraintRelationships(result.profile);expect(relationships).toHaveLength(1);expect(relationships[0].members).toHaveLength(2);
    const legacy={...result.profile,constraints:result.profile.constraints!.map(({relationshipId,...rule})=>rule)};
    expect(sketchConstraintRelationships(legacy)).toHaveLength(1);
    const detached=removeSketchConstraintRelationship(result.profile,result.profile.constraints![1].id);
    expect(detached.constraints).toEqual([]);expect(detached.points).toEqual(result.profile.points);expect(detached.segments).toEqual(result.profile.segments);
    expectReflected(solve(result.profile));
  });
  it("detaches by removing constraints without deleting either geometry, with independent history snapshots",()=>{
    const before=cloneSketchProfile(source()),after=cloneSketchProfile(linked().profile);
    const detached=solve({...after,constraints:[]});expect(detached.points).toEqual(after.points);expect(detached.segments).toEqual(after.segments);
    expect(before.points).toHaveLength(4);expectReflected(solve(cloneSketchProfile(after)));
    const redo=cloneSketchProfile(detached);expect(redo.constraints).toEqual([]);
  });
  it("keeps independent mirror operations separate even with the same source and axis",()=>{
    const profile=source();let id=0;const next=(prefix:string)=>`${prefix}-${++id}`;
    const first=linkedMirrorSketchSelection(profile,selected,{segmentId:"axis"},next);if(!first.ok)throw Error(first.message);
    const second=linkedMirrorSketchSelection(first.profile,selected,{segmentId:"axis"},next);if(!second.ok)throw Error(second.message);
    expect(sketchConstraintRelationships(second.profile)).toHaveLength(2);
    const removed=removeSketchConstraintRelationship(second.profile,first.profile.constraints![0].id);
    expect(removed.constraints).toHaveLength(1);expect(removed.points).toEqual(second.profile.points);
  });
  it("rejects derived geometry and invalid axes without partial changes",()=>{
    const profile=source(),before=structuredClone(profile);
    expect(linkedMirrorSketchSelection(profile,selected,{segmentId:"missing"},factory()).ok).toBe(false);
    profile.offsets=[{id:"off",sourceSegmentIds:[],pointIds:["a","b"],segmentIds:["source"],distance:2,join:"miter",miterLimit:4}];
    expect(linkedMirrorSketchSelection(profile,selected,{segmentId:"axis"},factory()).ok).toBe(false);
    delete profile.offsets;expect(profile).toEqual(before);
  });
});


describe("linked curved geometry",()=>{
 const curve=()=>{const p=source();p.segments[0].kind="bezier";at(p,"a").handleOut={x:35,z:8};at(p,"b").handleIn={x:40,z:40};return p;};
 function handlesReflected(p:SketchProfile){
  const byId=new Map(p.points.map(p=>[p.id,p]));
  for(const rule of p.constraints??[])if(rule.kind==="symmetry"){
   const a=byId.get(rule.axis[0])!,b=byId.get(rule.axis[1])!,dx=b.x-a.x,dz=b.z-a.z,n=Math.hypot(dx,dz),axis={point:a,direction:{x:dx/n,z:dz/n}};
   for(const [x,y]of rule.handles??[]){const h=reflectSketchPoint(axis,byId.get(rule.a)![x]!),target=byId.get(rule.b)![y]!;expect(target.x).toBeCloseTo(h.x,4);expect(target.z).toBeCloseTo(h.z,4);}
  }
 }
 it.each(["original","copy"])("mirrors Bézier handles and keeps %s handle edits linked",side=>{
  const result=linked(curve()),previous=cloneSketchProfile(result.profile),p=cloneSketchProfile(previous);
  const rule=p.constraints!.find(r=>r.kind==="symmetry"&&r.handles?.length)!;if(rule.kind!=="symmetry")throw Error("missing handles");
  const id=side==="original"?rule.a:rule.b,slot=rule.handles![0][side==="original"?0:1];at(p,id)[slot]!.x+=7;
  const desired={...at(p,id)[slot]!},solved=applySketchConstraints(p,new Set([id]),previous);
  expect(solved.ok).toBe(true);if(!solved.ok)throw Error(JSON.stringify(solved.failure));handlesReflected(solved.profile);expectReflected(solved.profile);expect(at(solved.profile,id)[slot]).toEqual(desired);
 });
 it.each([0,1] as const)("reverses and links either handle at a shared on-axis endpoint (%s)",side=>{
  const p=curve();at(p,"a").x=0;const result=linked(p),previous=cloneSketchProfile(result.profile),draft=cloneSketchProfile(previous);
  const rule=draft.constraints!.find(r=>r.kind==="symmetry"&&r.a===r.b)!;expect(rule).toBeTruthy();if(rule.kind!=="symmetry")throw Error("missing shared controls");
  const slot=rule.handles![0][side];at(draft,"a")[slot]!.x+=5;const desired={...at(draft,"a")[slot]!};
  const solved=applySketchConstraints(draft,new Set(["a"]),previous);expect(solved.ok).toBe(true);if(!solved.ok)throw Error(JSON.stringify(solved.failure));handlesReflected(solved.profile);expect(at(solved.profile,"a")[slot]).toEqual(desired);
 });
 it("keeps curves symmetric when the reference axis moves and rotates",()=>{
  const result=linked(curve()),previous=cloneSketchProfile(result.profile),draft=cloneSketchProfile(previous);at(draft,"u").x=5;at(draft,"v").x=25;
  const solved=applySketchConstraints(draft,new Set(["u","v"]),previous);expect(solved.ok).toBe(true);if(!solved.ok)throw Error(JSON.stringify(solved.failure));handlesReflected(solved.profile);expectReflected(solved.profile);
 });
 it("mirrors circles and follows a source diameter edit",()=>{
  let id=0;const circle=sketchPrimitiveGeometry("circle",{x:30,z:0},()=>`circle-${++id}`,20),axis=source();
  const p:SketchProfile={points:[...circle.points,...axis.points.slice(2)],segments:[...circle.segments,axis.segments[1]],constraints:[{id:"diameter",kind:"circle-diameter",a:circle.points[0].id,b:circle.points[1].id,outline:circle.points.map(p=>p.id),value:20}]};
  const result=linkedMirrorSketchSelection(p,{kind:"multiple",pointIds:[],segmentIds:circle.segments.map(s=>s.id)},{segmentId:"axis"},factory());expect(result.ok).toBe(true);if(!result.ok)return;
  const draft=cloneSketchProfile(result.profile),rule=draft.constraints![0];if(rule.kind!=="circle-diameter")throw Error("missing diameter");rule.value=24;
  const solved=solve(draft);handlesReflected(solved);expectReflected(solved);
  expect(Math.hypot(at(solved,circle.points[0].id).x-at(solved,circle.points[2].id).x,at(solved,circle.points[0].id).z-at(solved,circle.points[2].id).z)).toBeCloseTo(24,4);
 });
 it("mirrors a constrained closed outline with straight sides and a Bézier edge",()=>{
  const p:SketchProfile={points:[{id:"a",x:10,z:0},{id:"b",x:20,z:0,handleOut:{x:25,z:5}},{id:"c",x:30,z:30,handleIn:{x:25,z:20}},{id:"d",x:30,z:40},{id:"e",x:10,z:40},{id:"u",x:0,z:-50},{id:"v",x:0,z:50}],segments:[{id:"ab",startId:"a",endId:"b"},{id:"bc",startId:"b",endId:"c",kind:"bezier"},{id:"cd",startId:"c",endId:"d"},{id:"de",startId:"d",endId:"e"},{id:"ea",startId:"e",endId:"a"},{id:"axis",startId:"u",endId:"v",construction:true}],constraints:[{id:"h",kind:"horizontal",a:"a",b:"b"},{id:"v",kind:"vertical",a:"c",b:"d"}]};
  const result=linkedMirrorSketchSelection(p,{kind:"multiple",pointIds:[],segmentIds:["ab","bc","cd","de","ea"]},{segmentId:"axis"},factory());expect(result.ok).toBe(true);if(!result.ok)return;
  const previous=cloneSketchProfile(result.profile),draft=cloneSketchProfile(previous);at(draft,"b").handleOut!.x+=6;
  const solved=applySketchConstraints(draft,new Set(["b"]),previous);expect(solved.ok).toBe(true);if(!solved.ok)throw Error(JSON.stringify(solved.failure));handlesReflected(solved.profile);expectReflected(solved.profile);
  expect(validSketchConstraints(solved.profile)).toHaveLength(solved.profile.constraints!.length);
 });
 it("retains endpoint symmetry on legacy curve segments without stored handles",()=>{
  const p=source();p.segments[0].kind="bezier";const result=linked(p);
  expect(validSketchConstraints(result.profile)).toHaveLength(2);expectReflected(solve(result.profile));
 });
 it("supports smooth curve segments and rejects immovable conflicts atomically",()=>{
  const p=curve();p.segments[0].kind="smooth";const result=linked(p);handlesReflected(solve(result.profile));
  const previous=cloneSketchProfile(result.profile),draft=cloneSketchProfile(previous);draft.points.forEach(p=>{p.locked=true;});at(draft,"a").handleOut!.x+=8;
  const before=JSON.stringify(draft),solved=applySketchConstraints(draft,new Set(["a"]),previous);
  expect(solved.ok).toBe(false);expect(solved.profile).toBe(draft);expect(JSON.stringify(draft)).toBe(before);
 });
 it("deep clones handle correspondence and detaches the whole curve relationship",()=>{
  const result=linked(curve()),copy=cloneSketchProfile(result.profile),rule=copy.constraints!.find(r=>r.kind==="symmetry"&&r.handles)!;
  if(rule.kind!=="symmetry")throw Error("missing");rule.handles![0][0]="handleIn";
  expect(copy.constraints).not.toEqual(result.profile.constraints);
  const detached=removeSketchConstraintRelationship(result.profile,result.profile.constraints![0].id);expect(detached.constraints).toEqual([]);expect(detached.points).toEqual(result.profile.points);
 });
});
