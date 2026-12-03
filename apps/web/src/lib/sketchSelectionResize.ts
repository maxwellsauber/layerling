import type { SketchConstraint, SketchPoint } from "@/types/layerling";

export type ResizeHandle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";
export type SelectionBounds = { minX: number; maxX: number; minZ: number; maxZ: number; width: number; depth: number; cx: number; cz: number };

/** A selection made entirely from complete concentric circles resizes about its center. */
export function concentricResizeLocks(pointIds: readonly string[], constraints: readonly SketchConstraint[]) {
  const selected = new Set(pointIds);
  const covered = new Set<string>();
  for (const rule of constraints) {
    if (rule.kind !== "concentric") continue;
    for (const outline of rule.circles) {
      if (outline.every((id) => selected.has(id))) outline.forEach((id) => covered.add(id));
    }
  }
  if (!covered.size || covered.size !== selected.size) return undefined;
  const fixed = new Set<string>();
  for (const rule of constraints) {
    if (rule.kind === "circle-diameter") rule.outline.forEach((id) => fixed.add(id));
  }
  return fixed;
}

function mapPoints(points: SketchPoint[], map: (value: { x: number; z: number }) => { x: number; z: number }, fixed?: ReadonlySet<string>) {
  return points.map((point) => fixed?.has(point.id) ? point : ({
    ...point,
    ...map(point),
    handleIn: point.handleIn ? map(point.handleIn) : undefined,
    handleOut: point.handleOut ? map(point.handleOut) : undefined,
  }));
}

function scaleAboutCenter(points: SketchPoint[], bounds: SelectionBounds, factor: number, fixed: ReadonlySet<string>) {
  if (!Number.isFinite(factor) || Math.abs(factor - 1) < 1e-12) return points;
  return mapPoints(points, (point) => ({
    x: bounds.cx + (point.x - bounds.cx) * factor,
    z: bounds.cz + (point.z - bounds.cz) * factor,
  }), fixed);
}

/**
 * Selected sketch points stretched by a handle of their frame. With `proportional` - Shift on a
 * corner (#168), or the switch "Keep proportions" (#653) - both sides take the same stretch: a
 * corner from the opposite corner, a side from the opposite side, the other direction about the
 * middle.
 */
export function resizeSketchPoints(points: SketchPoint[], bounds: SelectionBounds, handle: ResizeHandle, current: { x: number; z: number }, proportional = false, concentricLocks?: ReadonlySet<string>) {
  const minimum = 0.5;
  if (concentricLocks) {
    const dx = handle.includes("w") ? bounds.minX - bounds.cx : handle.includes("e") ? bounds.maxX - bounds.cx : 0;
    const dz = handle.includes("n") ? bounds.minZ - bounds.cz : handle.includes("s") ? bounds.maxZ - bounds.cz : 0;
    const factor = ((current.x - bounds.cx) * dx + (current.z - bounds.cz) * dz) / (dx * dx + dz * dz);
    return scaleAboutCenter(points, bounds, Math.max(Math.min(1, minimum / Math.min(bounds.width, bounds.depth)), factor), concentricLocks);
  }
  const FLAT = 1e-9;
  // A frame of a real size under the least size (a 0.2 mm detail) is stretched against its own size: measured
  // against 0.5 mm it came out 0.5 / span too small (0.2 mm typed to 10 mm gave 4 mm). Below a micrometre the
  // points count as lying in one line, as before, so noise across a straight line is not blown up.
  const TINY = 1e-3;
  const spanX = bounds.width >= TINY ? bounds.width : minimum;
  const spanZ = bounds.depth >= TINY ? bounds.depth : minimum;
  const leastX = Math.min(minimum, spanX);
  const leastZ = Math.min(minimum, spanZ);
  let minX = bounds.minX;
  let maxX = bounds.maxX;
  let minZ = bounds.minZ;
  let maxZ = bounds.maxZ;
  if (handle.includes("w")) minX = Math.min(current.x, bounds.maxX - leastX);
  if (handle.includes("e")) maxX = Math.max(current.x, bounds.minX + leastX);
  if (handle.includes("n")) minZ = Math.min(current.z, bounds.maxZ - leastZ);
  if (handle.includes("s")) maxZ = Math.max(current.z, bounds.minZ + leastZ);
  const width = spanX;
  const depth = spanZ;
  // A direction the handle does not pull keeps its size. Points in one line have no width (or no depth): measured
  // against the least size, the untouched direction came out as 0 and laid every handle onto the line.
  let scaleX = handle.includes("w") || handle.includes("e") ? (maxX - minX) / width : 1;
  let scaleZ = handle.includes("n") || handle.includes("s") ? (maxZ - minZ) / depth : 1;
  if (proportional && handle.length === 2) {
    // Points in one line are stretched by the direction they have a size in.
    const scale = bounds.width <= FLAT ? scaleZ : bounds.depth <= FLAT ? scaleX : Math.max(scaleX, scaleZ);
    scaleX = scale;
    scaleZ = scale;
    // From the opposite corner, by the size the frame has: the least size is only what the stretch is measured against.
    if (handle.includes("w")) minX = bounds.maxX - bounds.width * scale;
    else maxX = bounds.minX + bounds.width * scale;
    if (handle.includes("n")) minZ = bounds.maxZ - bounds.depth * scale;
    else maxZ = bounds.minZ + bounds.depth * scale;
  } else if (proportional) {
    // A side handle: the other direction follows, about the middle of the frame.
    if (handle === "e" || handle === "w") {
      scaleZ = scaleX;
      minZ = bounds.cz - (bounds.depth * scaleZ) / 2;
    } else {
      scaleX = scaleZ;
      minX = bounds.cx - (bounds.width * scaleX) / 2;
    }
  }
  // A frame narrower than the least size is stretched from its far side, not from where the least size would begin:
  // the far side moved as soon as the left or the upper handle was touched.
  if (!(proportional && handle.length === 2)) {
    if (handle.includes("w") && bounds.width < minimum) minX = bounds.maxX - bounds.width * scaleX;
    if (handle.includes("n") && bounds.depth < minimum) minZ = bounds.maxZ - bounds.depth * scaleZ;
  }
  const map = (value: { x: number; z: number }) => ({
    x: minX + (value.x - bounds.minX) * scaleX,
    z: minZ + (value.z - bounds.minZ) * scaleZ,
  });
  return mapPoints(points, map);
}

/** A width or height typed into the frame: along that axis only, or both alike while the proportions are kept. */
export function resizeSketchPointsToSize(points: SketchPoint[], bounds: SelectionBounds, axis: "x" | "z", size: number, proportional = false, concentricLocks?: ReadonlySet<string>) {
  if (concentricLocks) {
    const factor = size / (axis === "x" ? bounds.width : bounds.depth);
    return scaleAboutCenter(points, bounds, Math.max(Math.min(1, 0.5 / Math.min(bounds.width, bounds.depth)), factor), concentricLocks);
  }
  if (proportional) {
    const span = axis === "x" ? bounds.width : bounds.depth;
    const scale = size / (span >= 1e-3 ? span : 0.5);
    return resizeSketchPoints(points, bounds, "se", { x: bounds.minX + bounds.width * scale, z: bounds.minZ + bounds.depth * scale }, true);
  }
  const target = axis === "x" ? { x: bounds.minX + size, z: bounds.maxZ } : { x: bounds.maxX, z: bounds.minZ + size };
  return resizeSketchPoints(points, bounds, axis === "x" ? "e" : "s", target);
}
