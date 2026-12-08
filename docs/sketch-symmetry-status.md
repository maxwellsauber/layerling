# Curved Maintain Symmetry — December 4 continuation

The blanket points/straight-lines guard in linked Mirror is removed. Existing
independent Mirror reflection/reversal is reused; no new sketch geometry engine
or mirror transform was introduced. Curved outlines, Bézier circles, and stored
smooth-curve handles can participate in the persistent symmetry relationship.

The existing symmetry rule has optional `handles` slot pairs (handleIn/handleOut)
for its a/b point correspondence. Curve selections use point-wise rules so their
anchor and control correspondence stays together under one relationshipId.
Straight-only selections retain their existing compact two-endpoint rules.
A curve reversed by ordinary Mirror maps its in/out slots in reverse. Shared
on-axis endpoints can reference two handles on the same point; the anchor stays
on the axis. Occupied/locked shared controls that cannot represent the reflected
curve produce an explicit error instead of flattening or detaching the curve.
Derived linked offsets still require detaching first; the axis remains a straight
nonzero-length line.

The existing projector treats handle coordinates as transient DOFs owned by real
points. Only slot correspondence is serialized, never proxy/helper point IDs.
Handles are resynchronized after anchor moves or circle resizing because their
coordinates are absolute. The editor supplies the previous profile to distinguish
which handle changed when two mirrored curves share an on-axis point. That
preserves the actual dragged control in either direction. Other callers retain
the prior two-argument API; without a previous profile ambiguous same-owner
control edits can be distributed across the free handles.

Updated native .lyl validation accepts and validates the optional slot metadata
and same-point correspondence; previous straight symmetry data is unchanged.
Deep profile cloning copies slot pairs, and the existing grouped inspector,
relationship detach and history paths retain the complete curve relationship.
No new constraint type, tolerance change or independent history path was added.

Validation: the broader run passed 192 tests across nine files, including mirror,
constraints, smooth handles, inspector, project persistence, layering, mirrored
references and crank-kit regression. Additional legacy-handle and screenshot-like
closed mixed-outline regressions were then added and verified in the focused
linked-Mirror run. Final typecheck and whitespace checks passed. Logs:
`/tmp/symmetry-curves-final-tests.log`, `/tmp/symmetry-curves-followup.log`,
`/tmp/symmetry-curves-typecheck.log`. Typecheck exposed a strict-null inference
issue in the previous crank helper: its nonempty solid return is now explicitly
typed without changing geometry, and crank-kit tests passed in the broader run.

The existing protection inventory covers the linked helper, shared mirror/cloning
integration points, these notes and linked-Mirror tests. Existing planetary and
synchronization work was preserved. No synchronization, commit, push, live sketch
edit, full suite, build or browser validation was performed.

## December 4 follow-up: concave extrusion cap regression

Max reported the mirrored sketch looked correct but its extruded top filled across
its curved boundary. Read-only inspection of the selected object in the existing
editor at localhost:3001 reproduced the defect; the default MCP connection at
3000 was unavailable. No selection, sketch, scene or workplane was changed.
A minimal geometry-only fixture with renamed IDs is preserved at
`tests/fixtures/mirrored-concave-extrude.json` (no other scene objects or variables).

The exact OCCT solid is valid: its cap area is 3281.6351 mm². Native tessellation
produced 3783.3851 mm² of top triangles (about 15.3% too much), while the correctly
sampled side-wall rim enclosed about 3283.6871 mm². The native cap error was already
present before ruled-strip replacement and hole filling. This is an extrusion
mesh defect, not a reason to flatten the curve or remove its symmetry constraints.

New protected `sketchExtrusionMesh.ts` keeps native CAD/BRep and ruled side walls.
For plain, unchamfered sketch extrusions, substantial cap/exact-prism-area mismatch
(1% diagnostic trigger) invokes planar cap triangulation from the existing wall
rims. It reuses Earcut and native outline nesting, preserving holes and their
collinear rim points with the existing mesh-hole-fill helper. Only cap triangles
are replaced; no profile points, curve controls or manufacturing tolerances move.
Accurate ordinary tessellation stays unchanged. Branching rims of touching solids
are handled per native solid, not by guessing a walk through the junction.
Failed repair is rejected rather than silently reporting a correct extrusion.
A repaired individual solid must have closed mesh edges and pass the cap-area
check. This is a bounded repair for plain Y extrusions, not a new general mesher;
revolve, loft, sweep, inset, stroke, raised stacks and top chamfers retain their
existing paths. Native adjacent compound solids are not fused by this fix.

`withLeftOutPoints` now accepts hole start offsets and restores omitted collinear
vertices separately on each boundary. Existing one-rim behavior remains the
default. The existing protection inventory includes the new module, minimal
fixture, real-kernel regression, worker integration and shared mesh-hole helper.

Existing saved defective mesh snapshots need regeneration: save/reload to get
the new worker, then reopen the sketch and Finish sketch. No automatic live-scene
repair or replacement was performed, and the exact sketch/CAD body is retained.

Final extrusion validation: 16 real-kernel tests passed across the captured-profile
cap regression, ruled strips and existing sketch extrusion suites; 45 focused
unit tests passed across mesh-hole fill, CAD profile preparation, path walking
and linked Mirror. The new checks cover area against exact CAD, closed repaired
mesh, holes with collinear vertices, touching mirrored halves and unchanged
ordinary rectangular extrusion tessellation. Typecheck and whitespace checks
passed. Logs: `/tmp/extrude-concave-e2e.log`, `/tmp/extrude-concave-unit.log`,
`/tmp/extrude-concave-typecheck.log`. No full suite, production build,
synchronization, commit or push; live geometry was inspected read-only only.
