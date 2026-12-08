import { copySketchSelection, type SketchClipboardSelection } from "@/lib/sketchClipboard";
import { mirrorSketchSelection, sketchMirrorAxisThroughSegment, reflectSketchPoint, SKETCH_MIRROR_HORIZONTAL, SKETCH_MIRROR_VERTICAL } from "@/lib/sketchMirror";
import type { SketchConstraint, SketchProfile } from "@/types/layerling";

export type SketchMirrorReference = "vertical" | "horizontal" | { segmentId: string };

/** Build one candidate transaction. The editor's normal solver/history commit validates it atomically. */
export function linkedMirrorSketchSelection(profile: SketchProfile, selection: SketchClipboardSelection,
  across: SketchMirrorReference, createId: (prefix: string) => string) {
  const copied = copySketchSelection(profile, selection);
  if (!copied?.points.length) return { ok: false as const, message: "Select sketch geometry to mirror." };
  const derived = new Set(profile.offsets?.flatMap((offset) => offset.pointIds));
  if (copied.points.some((point) => derived.has(point.id)))
    return { ok: false as const, message: "Detach the linked offset before creating symmetry from its generated geometry." };

  let working = profile;
  let axisIds: [string, string];
  if (typeof across === "object") {
    const segment = profile.segments.find((segment) => segment.id === across.segmentId);
    if (!segment || !sketchMirrorAxisThroughSegment(profile, segment.id))
      return { ok: false as const, message: "Choose a straight mirror axis with nonzero length." };
    axisIds = [segment.startId, segment.endId];
    if (axisIds.some((id) => derived.has(id))) return { ok: false as const, message: "Use an editable source line as the symmetry axis, or detach its offset first." };
  } else {
    // A persisted, editable construction line makes the ribbon's origin axes addressable.
    const vertical = across === "vertical";
    const byId = new Map(profile.points.map((point) => [point.id, point]));
    const existing = profile.segments.find((segment) => {
      const a = byId.get(segment.startId), b = byId.get(segment.endId);
      return segment.construction && (segment.kind ?? "line") === "line" && a?.shapeName === "Mirror axis" && b &&
        !derived.has(a.id) && !derived.has(b.id) &&
        (vertical ? Math.abs(a.x) < 1e-8 && Math.abs(b.x) < 1e-8 && Math.abs(a.z - b.z) > 1e-5
          : Math.abs(a.z) < 1e-8 && Math.abs(b.z) < 1e-8 && Math.abs(a.x - b.x) > 1e-5);
    });
    if (existing) axisIds = [existing.startId, existing.endId];
    else {
      const extent = Math.max(20, ...copied.points.map((point) => Math.abs(vertical ? point.z : point.x))) + 10;
      const a = { id: createId("sketch-point"), x: vertical ? 0 : -extent, z: vertical ? -extent : 0, shapeName: "Mirror axis" };
      const b = { id: createId("sketch-point"), x: vertical ? 0 : extent, z: vertical ? extent : 0, shapeName: "Mirror axis" };
      axisIds = [a.id, b.id];
      working = { ...profile, points: [...profile.points, a, b], segments: [...profile.segments,
        { id: createId("sketch-segment"), startId: a.id, endId: b.id, construction: true, kind: "line" }] };
    }
  }
  const axis = typeof across === "object" ? sketchMirrorAxisThroughSegment(working, across.segmentId)!
    : across === "vertical" ? SKETCH_MIRROR_VERTICAL : SKETCH_MIRROR_HORIZONTAL;
  const result = mirrorSketchSelection(working, selection, axis, createId, { preserveReferences: true });
  if (!result) return { ok: false as const, message: "The selected geometry lies on the mirror axis; nothing new was created." };
  const constraints: SketchConstraint[] = [];
  const relationshipId = createId("sketch-symmetry");
  type Slot="handleIn"|"handleOut";
  const controls=new Map<string,[Slot,Slot][]>();
  const addControl=(id:string,slot:Slot,target:Slot)=>{
    const list=controls.get(id)??[];
    if(!list.some(([a,b])=>a===slot&&b===target||result.pointIdMap.get(id)===id&&a===target&&b===slot))list.push([slot,target]);
    controls.set(id,list);
  };
  for(const segment of copied.segments)if((segment.kind??"line")!=="line"){
    const reversed=result.reversedSegmentIds.has(segment.id);
    for(const [id,slot]of [[segment.startId,"handleOut"],[segment.endId,"handleIn"]] as const){
      if(copied.points.find(p=>p.id===id)?.[slot])addControl(id,slot,reversed?(slot==="handleIn"?"handleOut":"handleIn"):slot);
    }
  }
  if(!copied.segments.length)for(const point of copied.points)for(const slot of ["handleIn","handleOut"] as const)if(point[slot])addControl(point.id,slot,slot);
  // A shared endpoint may need its opposite handle. The ordinary mirror has
  // already reversed each compatible curve and installed that reflected handle.
  for(const [id,slots]of controls){
    const source=result.profile.points.find(p=>p.id===id)!,target=result.profile.points.find(p=>p.id===result.pointIdMap.get(id))!;
    for(const [a,b]of slots){
      const reflected=source[a]&&reflectSketchPoint(axis,source[a]!);
      if(!reflected||!target[b]||Math.hypot(reflected.x-target[b]!.x,reflected.z-target[b]!.z)>1e-5)
        return {ok:false as const,message:"The shared curve handles are occupied or locked. Split the endpoint or free its mirrored handle before maintaining symmetry."};
    }
  }
  const paired = new Set<string>();
  const addPair = (a: string, b: string, pair?: [string, string]) => {
    constraints.push({ id: createId("sketch-constraint"), kind: "symmetry", relationshipId, a, b, axis: [...axisIds], ...(pair ? { pair } : {}), ...(controls.has(a)?{handles:controls.get(a)}:{}) });
    paired.add(a);
    if (pair) paired.add(pair[0]);
  };
  for (const segment of controls.size?[]:copied.segments.filter(s=>(s.kind??"line")==="line")) {
    const a = segment.startId, c = segment.endId;
    const b = result.pointIdMap.get(a)!, d = result.pointIdMap.get(c)!;
    if (a !== b && c !== d && !paired.has(a) && !paired.has(c)) addPair(a, b, [c, d]);
  }
  for (const point of copied.points) {
    const target = result.pointIdMap.get(point.id)!;
    if (paired.has(point.id)) continue;
    if (target !== point.id || controls.has(point.id)) addPair(point.id, target);
    else if (!axisIds.includes(point.id)) {
      // A shared on-axis endpoint is its own reflection; keep it on the axis with one scalar equation.
      const alreadyOnAxis = working.constraints?.some((rule) => (rule.kind === "point-on-line" || rule.kind === "midpoint") &&
        rule.c === point.id && axisIds.includes(rule.a) && axisIds.includes(rule.b));
      if (!alreadyOnAxis) constraints.push({ id: createId("sketch-constraint"), kind: "point-on-line", relationshipId, a: axisIds[0], b: axisIds[1], c: point.id });
    }
  }
  return { ok: true as const, profile: { ...result.profile, constraints: [...profile.constraints ?? [], ...constraints] },
    pointIds: result.pointIds, segmentIds: result.segmentIds };
}
