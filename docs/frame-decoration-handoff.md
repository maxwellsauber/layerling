# NEW CODEX CHAT: upstream picture-frame decoration

Work in `/Users/max/Desktop/layerling-git`. Read `AGENTS.md`, the relevant frame
rows in `docs/development-map.md`, and this handoff. Load UI guidance only for
actual UI work. Preserve tracked/untracked work and the live design. Use port
3003 if needed; leave 3001 alone. Do not restart a server merely to recover context.

## Current boundary

Mechanical optimization is closed. Both changes, tests and measurements are
described in [the closeout](mechanical-performance-closeout.md). Terminal commit
commands are supplied there; verify actual Git status/HEAD rather than assuming
the user ran them. Layerling 1.195.0 / OCCT 5.26.0 / brepjs 20.31.0 remain the
runtime baseline. Do not repeat upstream sync, completed mechanical benchmarks
or the full regression suite. Further mechanical optimization needs a demonstrated
user-facing issue. Frame implementation has **not** begun.

## Next objective and source map

Integrate useful upstream Picture Frame decoration into our existing frame
systems through small optional additions. Start with a focused compatibility
assessment and the smallest recommended integration; follow the new user request
to set implementation scope. This handoff itself does not authorize frame changes.

- Upstream `apps/web/src/lib/pictureFrame/frameSettings.ts`: nine moulding
  profiles and five edge styles, with native defaults/normalization/dimensions.
- `pictureFrame/frameGeometry.ts`: `pictureFrameAcrossSamples`,
  `pictureFrameFaceHeight`, `pictureFrameCrossSection`, `pictureFrameEdgeFunction`
  and `pictureFrameOutline`. Its complete sweep assumes convex outlines. Do not
  apply that assumption to arbitrary concave SVGs or replace the entire builder.
- `pictureFrameShape.ts`: settings-keyed mesh cache and native shape integration.
- Our `displayFrame/geometry.ts` already delegates rails/corners to
  `terrain/frame.ts`; it shares `displayFrame/easel.ts` and `fasteners.ts` with
  `shadowbox/geometry.ts`. Shadowbox also reuses native offsets, textures and
  pattern helpers. Read `docs/svg-shadowbox.md` only for the affected behavior.
- [Verified frame capability map](layerling-verified-optimization-roadmap.md#frame-capability-and-ownership-map)
  distinguishes Picture Frame, Display Frame, Terrain Frame and SVG Shadowbox.
  Native Box Frame is a separate three-axis-cut primitive, not their assembly engine.

## Preserve and verify

Keep current shape identities, saved recipe compatibility, source relationships,
undo and manufacturing exports. Preserve hidden rail clips, corners, segmentation,
acrylic grooves/clearance, backing retention, coarse printed screws, hinged easel
and stop, part orientation and laser outlines. Keep deep boxes and arbitrary
SVG/sketch/object outlines where currently supported. Decoration must not move
mechanical datums or alter fits. Cutter reach is not acrylic clearance.

Prefer reusing native profile/edge arithmetic through a local adapter. Recommend
one initial frame family and a small optional decorative feature, supported by
actual callers and outline constraints. Do not unify all frame models, introduce
a generic kernel framework or add a second inspector system. Reuse existing
controls and the pinned Update footer where applicable. Acknowledge unsupported
concave/offset combinations instead of silently approximating them.

For a later authorized implementation, test the changed profile/outline path,
save/load and relevant manufacturing dimensions/exports. Keep checks focused;
reuse existing picture-frame, display-frame, terrain-frame and shadowbox tests
as applicable. A visual check may use an isolated fixture; never replace the
live workplane with a test scene.
