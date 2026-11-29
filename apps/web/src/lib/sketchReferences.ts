import type { SketchProfile, WorkplaneShape } from '@/types/layerling';
import { cloneSketchProfile } from './sketchSmoothHandles';
import { refreshLoftSketches } from './loftSketch';

const profileKey = (profile: SketchProfile | undefined) => profile ? JSON.stringify(cloneSketchProfile(profile)) : "";

/** The same stable object references used by Loft, extended to Extrude. */
export function sketchReferenceIds(shape: WorkplaneShape): string[] {
  return [...new Set([shape.sketchSourceId, shape.loftBottomSvg?.sketchId, shape.loftTopSvg?.sketchId,
    ...(shape.loftSections ?? []).map(section => section.svg?.sketchId)].filter((id): id is string => Boolean(id)))];
}

export function validateSketchReferences(shapes: readonly WorkplaneShape[]): void {
  const objects = new Map<string, WorkplaneShape>();
  const collect = (list: readonly WorkplaneShape[]) => list.forEach(shape => { objects.set(shape.id, shape); if (shape.groupedShapes) collect(shape.groupedShapes); });
  collect(shapes);
  const done = new Set<string>(), visiting = new Set<string>();
  const visit = (id: string) => {
    if (visiting.has(id)) throw Error('Circular sketch reference. The design has not been changed.');
    if (done.has(id)) return;
    const shape = objects.get(id); if (!shape) return; // Missing sources retain their last valid geometry.
    visiting.add(id);
    sketchReferenceIds(shape).forEach(visit);
    visiting.delete(id); done.add(id);
  };
  objects.forEach(shape => visit(shape.id));
}

export function needsExtrudeSketchRefresh(shapes: readonly WorkplaneShape[]): boolean {
  const all: WorkplaneShape[] = [];
  const collect = (list: readonly WorkplaneShape[]) => list.forEach(shape => { all.push(shape); if(shape.groupedShapes)collect(shape.groupedShapes); });
  collect(shapes);
  const objects = new Map(all.map(shape => [shape.id, shape]));
  return all.some(shape => {
    const source = shape.sketchSourceId && objects.get(shape.sketchSourceId);
    return source && profileKey(source.sketchProfile) !== profileKey(shape.sketchProfile);
  });
}

/** Prepare every body before publishing the source edit: one undo step and no partially rebuilt scene.
 * sketchProfile on a linked body is a last-valid build cache, never a second editable source.
 */
export async function refreshSketchReferences(
  next: WorkplaneShape[], before: readonly WorkplaneShape[],
  build: (body: WorkplaneShape, profile: SketchProfile) => Promise<WorkplaneShape>,
  groups?: { children: (body: WorkplaneShape) => WorkplaneShape[]; rebuild: (body: WorkplaneShape, children: WorkplaneShape[]) => Promise<WorkplaneShape> },
): Promise<WorkplaneShape[]> {
  validateSketchReferences(next);
  const objects = new Map<string, WorkplaneShape>();
  const collect = (list: WorkplaneShape[]) => list.forEach(shape => { objects.set(shape.id, shape); if(shape.groupedShapes) collect(groups ? groups.children(shape) : shape.groupedShapes); });
  collect(next);
  const resolved = new Map<string, WorkplaneShape>();
  const visit = async (shape: WorkplaneShape): Promise<WorkplaneShape> => {
    if (resolved.has(shape.id)) return resolved.get(shape.id)!;
    let body = shape;
    if(shape.groupedShapes && groups){
      const original=groups.children(shape), children: WorkplaneShape[]=[];
      for(const child of original)children.push(await visit(child));
      if(children.some((child,index)=>child!==original[index])){
        if(shape.locked||shape.shapeLocked)throw Error(`${shape.name}: the linked group is locked.`);
        body=await groups.rebuild(shape,children);
      }
    }
    if (shape.sketchSourceId) {
      const parent = objects.get(shape.sketchSourceId);
      if (parent) {
        const source = await visit(parent);
        if (!source.sketchProfile) throw Error(`${source.name}: the referenced sketch is unavailable.`);
        if (profileKey(source.sketchProfile) !== profileKey(shape.sketchProfile)) {
          if (shape.locked || shape.shapeLocked) throw Error(`${shape.name}: the linked Extrude is locked.`);
          body = { ...await build(shape, cloneSketchProfile(source.sketchProfile)), sketchSourceId: shape.sketchSourceId };
        }
      }
    }
    resolved.set(shape.id, body); return body;
  };
  const result: WorkplaneShape[] = [];
  for (const shape of next) result.push(await visit(shape));
  return refreshLoftSketches(result, before);
}

/** Entity IDs are local to a sketch. Give the detached copy fresh IDs while preserving
 * all local references and keeping global-variable IDs and expressions unchanged. */
export function independentSketchProfile(profile: SketchProfile, createId: (prefix: string) => string): SketchProfile {
  const copy = cloneSketchProfile(profile), ids = new Map<string, string>();
  const collect = (value: unknown): void => {
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value)) { value.forEach(collect); return; }
    for (const [key, item] of Object.entries(value)) {
      if ((key === 'id' || key === 'relationshipId') && typeof item === 'string') ids.set(item, ids.get(item) ?? createId('sketch'));
      if (key !== 'dimensionBinding') collect(item);
    }
  };
  collect(copy);
  const rewrite = (value: unknown, key = ''): unknown => {
    if (key === 'dimensionBinding') return structuredClone(value);
    if (typeof value === 'string') return /(?:^id$|Id$|Ids$)/.test(key) || ['a','b','c','d','axis','pair','outline','circles'].includes(key) ? ids.get(value) ?? value : value;
    if (Array.isArray(value)) return value.map(item => rewrite(item, key));
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, rewrite(item, name)]));
    return value;
  };
  return rewrite(copy) as SketchProfile;
}

export function unlinkExtrudeSketch(shape: WorkplaneShape, source: WorkplaneShape | undefined, createId: (prefix: string) => string): WorkplaneShape {
  const profile = source?.sketchProfile ?? shape.sketchProfile;
  if (!profile) throw Error('The linked sketch has no saved geometry to detach.');
  return { ...shape, sketchSourceId: undefined, sketchProfile: independentSketchProfile(profile, createId) };
}
