# Layerling development map

Targeted lookup for this fork, verified December 5, 2026. Load relevant
rows only when useful; follow source links when details matter. Paths and
symbols are navigation aids, not a frozen API. The current checkout is
canonical. [UI/UX guidelines](ui-ux-guidelines.md) own cross-feature preferences;
feature notes own recipes, status, physical feedback and unfinished work.

## Panels and controls

| Need | Entry points and reuse notes |
| --- | --- |
| Route selection to native settings | [ShapeInspector.tsx](../apps/web/src/components/workplane/ShapeInspector.tsx) selects generator bodies; [WorkplaneViewport.tsx](../apps/web/src/components/WorkplaneViewport.tsx) supplies the selected shape, source objects and editor callbacks. Extend this route rather than add a second inspector system. |
| Resizable object-style inspector | [ObjectPanelFrame.tsx](../apps/web/src/components/workplane/ObjectPanelFrame.tsx) reuses Objects panel width/storage conventions. Generator `InspectorFrame` routing is in ShapeInspector. |
| Movable transient tool | [MovableToolPanel.tsx](../apps/web/src/components/workplane/MovableToolPanel.tsx), [useMovablePanel.ts](../apps/web/src/lib/useMovablePanel.ts): drag/dock/restore and kept-height behavior. [FaceToolPanel.tsx](../apps/web/src/components/workplane/FaceToolPanel.tsx) is a useful native visual reference. |
| Generator forms and help | [TerrainFields.tsx](../apps/web/src/components/workplane/TerrainFields.tsx): `TerrainNumber`, `TerrainSection`, `TerrainHelp`, file chooser. Despite the name, frame/shadowbox/mechanism inspectors share these. Numbers parse measurement input and commit on blur/Enter; help is portaled outside clipped panels. Sections optionally use native named details groups. |
| Native tab/action appearance | [globals.css](../apps/web/src/app/globals.css): `terrain-tabs shell-opening-options`, `edge-modifier-quick-actions`, `edge-modifier-footer`, `terrain-field`, `terrain-section`. [MechanismInspector.tsx](../apps/web/src/components/workplane/MechanismInspector.tsx) supplies tab keyboard behavior and pinned commit footer, not a competing visual skin. |
| Choose automatic vs explicit update | [DisplayFrameControls.tsx](../apps/web/src/components/workplane/DisplayFrameControls.tsx): debounced automatic rebuild, revision guards, separate preview. [ShadowboxControls.tsx](../apps/web/src/components/workplane/ShadowboxControls.tsx): update-on-change option. [PlanetaryControls.tsx](../apps/web/src/components/workplane/PlanetaryControls.tsx), [SideDriveControls.tsx](../apps/web/src/components/workplane/SideDriveControls.tsx): explicit draft/commit. |
| Native numeric interactions / language / theme | [EdgeModifierPanel.tsx](../apps/web/src/components/workplane/EdgeModifierPanel.tsx) exports `EdgeModifierSlider`; [measurementUnits.ts](../apps/web/src/lib/measurementUnits.ts), [numberField.ts](../apps/web/src/lib/numberField.ts), [useWheelField.ts](../apps/web/src/lib/useWheelField.ts) handle native input patterns. Use [i18n.ts](../apps/web/src/lib/i18n.ts), [useLanguage.ts](../apps/web/src/lib/useLanguage.ts) and [translation guidance](TRANSLATING.md). Regenerate Graphite with `npm run theme:graphite` after theme-source color changes; do not hand-edit its generated CSS. |

## State and lifecycle

| Need | Entry points and constraints |
| --- | --- |
| Persistent shape definition | [types/layerling.ts](../apps/web/src/types/layerling.ts) defines `WorkplaneShape`; [workplaneShapes.ts](../apps/web/src/lib/workplaneShapes.ts) canonicalizes it. Keep generator recipes and semantic part roles in native metadata, with compatible defaults. Extend existing clone/validation/equality paths when adding data. |
| Add a native library entry | [shapeCatalog.ts](../apps/web/src/lib/shapeCatalog.ts), [shapeLibrarySections.ts](../apps/web/src/lib/shapeLibrarySections.ts); inspect the closest existing generator integration. Do not replace the ordinary Gear shape to add a planetary system. |
| Undo and source-preserving scene updates | [LayerlingEditor.tsx](../apps/web/src/components/LayerlingEditor.tsx): existing `onUpdateShape` / `commitShapes` and group transition paths. Inspector patches return through editor callbacks. Use a coherent history step for a user operation; avoid an independent history/store. |
| Opening/closing nested generated bundles | `finishOpenGroup`, `returnToMechanismSettings` and `rebuildGroupFromParts` in LayerlingEditor; [groupMarks.ts](../apps/web/src/lib/groupMarks.ts) retains recipes/roles and marks direct part edits for regeneration. Preserve edits when navigating back; cancellation and actual detach are different actions. |
| Expensive geometry / stale responses | [geometryWorker.ts](../apps/web/src/lib/geometryWorker.ts) exposes jobs/fallbacks; [geometryWorkerTypes.ts](../apps/web/src/lib/geometryWorkerTypes.ts) defines messages; [geometry.worker.ts](../apps/web/src/workers/geometry.worker.ts) dispatches; [geometryTransfer.ts](../apps/web/src/lib/geometryTransfer.ts) packs values. Use the existing bridge, not a new worker framework. Apply a result only while selection, source state, children and mounted request still match; use existing cancellation/revision patterns. |
| Variables, variants and associations | [projectVariables.ts](../apps/web/src/lib/projectVariables.ts), [designVariants.ts](../apps/web/src/lib/designVariants.ts), [ProjectVariablesContext.ts](../apps/web/src/components/workplane/ProjectVariablesContext.ts), [sketchVariableBindings.ts](../apps/web/src/lib/sketchVariableBindings.ts), [sketchReferences.ts](../apps/web/src/lib/sketchReferences.ts). Preserve bindings and modifier semantics; do not add a parallel expression/parametric system. |
| Save/load and source assets | [lylProject.ts](../apps/web/src/lib/lylProject.ts) and [project format](LYL_PROJECT_FORMAT.md) own validated native serialization/assets/migrations. Adding a UI field is incomplete if it disappears on save/load, clone, group Done or undo. Raw kernel handles and viewport objects are not serializable model data. |
| Example insertion rather than download | `insertPlanetaryExample` in LayerlingEditor, [insertExample.ts](../apps/web/src/lib/planetary/insertExample.ts) (`preparePlanetaryExample`), existing project import. Preserve existing scene objects, remap IDs/source links/variables, and insert beside them through normal history. Use only for explicit new copies/examples. Selected-object drive upgrades use [sideDriveConversion.ts](../apps/web/src/lib/planetary/sideDriveConversion.ts) and native `onUpdate`, not the project importer. |
| Preview and placement | [motionPreview.ts](../apps/web/src/lib/planetary/motionPreview.ts) uses an external transient store with `useSyncExternalStore`; viewport binding is in [viewportShapeObjects.ts](../apps/web/src/components/workplane/viewportShapeObjects.ts). [placement.ts](../apps/web/src/lib/planetary/placement.ts) retains mechanical axes/placement; [sideDriveArtwork.ts](../apps/web/src/lib/planetary/sideDriveArtwork.ts) retains semantic IDs. These are domain references, not universal placement helpers. Internal shape coordinates use X/Z on the plane and elevation/height vertically; check UI/geometry axis conversion. |

## Geometry and manufacturing

| Need | Reuse first |
| --- | --- |
| Gears, threads, springs | [gearGeometry.ts](../apps/web/src/lib/gearGeometry.ts), [threadGeometry.ts](../apps/web/src/lib/threadGeometry.ts), [springGeometry.ts](../apps/web/src/lib/springGeometry.ts), [lib/planetary](../apps/web/src/lib/planetary). [carrierGearbox.ts](../apps/web/src/lib/planetary/carrierGearbox.ts) adds a conventional fixed-ring/sun-input carrier and journals through the existing axial assembly worker, preview and export paths. Native solvers/geometry establish tooth counts and real interfaces; mesh scaling or shortening is not an independent fit mechanism. |
| Lids, exterior relief, frame hardware | [lidTool.ts](../apps/web/src/lib/lidTool.ts), [surfaceTexture.ts](../apps/web/src/lib/surfaceTexture.ts), [displayFrame/fasteners.ts](../apps/web/src/lib/displayFrame/fasteners.ts), [displayFrame/easel.ts](../apps/web/src/lib/displayFrame/easel.ts), [terrain/frame.ts](../apps/web/src/lib/terrain/frame.ts). Existing catches, threads, connectors and stops are preferable to approximated duplicates. Check dimensions/ownership before reusing a domain helper. |
| Sketch curves / associative offsets / mirror | [sketchOffsets.ts](../apps/web/src/lib/sketchOffsets.ts), [sketchMirror.ts](../apps/web/src/lib/sketchMirror.ts), [sketchLinkedMirror.ts](../apps/web/src/lib/sketchLinkedMirror.ts), [sketchConstraints.ts](../apps/web/src/lib/sketchConstraints.ts). Preserve source relationships and real curve controls; see [symmetry continuation](sketch-symmetry-status.md). |
| Export and actual manufacturing quantities | [meshExportFile.ts](../apps/web/src/lib/meshExportFile.ts), [threemfExport.ts](../apps/web/src/lib/threemfExport.ts), [planetary/exports.ts](../apps/web/src/lib/planetary/exports.ts), [displayFrame/exports.ts](../apps/web/src/lib/displayFrame/exports.ts), [shadowbox/exports.ts](../apps/web/src/lib/shadowbox/exports.ts). Assembled preview, ordinary selection export and manufacturing export have different semantics. Check independence, grounding, registered groups, colors, quantities and actual embedded configuration. |

Carrier display extensions: `planetary/carrierDisplay.ts`, `carrierStack.ts` and
`carrierDisplayModel.ts` reuse the axial assembly worker/recipe rather than adding
a parallel generator. `sideDriveMounts.ts` owns the reusable keyed artwork socket;
its assembly elevation is independent of solver gear-face height. Nested stages
must export through `carrierPrintBodies`, not as fused stage meshes. Part focus and
assembly highlighting are transient per-instance materials in `motionPreview.ts`.

## Lessons and constraints

- **Two UX passes, December 5:** custom tab/button colors and a duplicate Cranky
  heading made an organized inspector feel separate from Layerling. Reusing
  native classes, full-row dropdowns, source-first Artwork and a compact slicer
  checklist worked better. Matching only a new generator is insufficient;
  compare with a native tool such as Face too.
- **Update is a transaction:** preserve the last good model until a valid rebuild
  completes. A field can hold text until blur, so an initially disabled Update
  can swallow the first attempted commit. Current mechanism footer stays
  clickable, performs a no-op when unchanged, and distinguishes a local draft
  from edited geometry requiring rebuilding; Discard applies only to the draft.
- **Do not “fix” the wrong layer:** curved linked Mirror reused existing
  reflection/control correspondence. The later concave-cap defect was native
  tessellation, not evidence that the sketch should be flattened. The bounded
  [sketchExtrusionMesh.ts](../apps/web/src/lib/sketchExtrusionMesh.ts) repair
  preserves exact CAD/profile data. See the captured regression in symmetry notes.
- **Fit evidence has scope:** retain actual face height and mating datums when
  designing clearances. Sampled intersections, nominal windows, illustrative
  motion and predicted ratios are not measured play, torque or durability.
  Feature notes preserve print recipes and unresolved physical feedback.
- **Production and decoration:** shadowbox textures/decorative bezels reuse
  native geometry while preserving lid/seat interfaces. Keep cosmetic extension
  independent of mechanical datums when practical; use [shadowbox notes](svg-shadowbox.md)
  for its specific limits and supported source outlines.
- **Runtime constraints:** use the dependencies already declared in
  [package.json](../package.json) (React/Next/TypeScript, Three, Manifold and
  OCCT/brepjs). Geometry jobs need the existing runtime/transfer/fallback paths;
  browser DOM, fonts and raw SVG parsing are not automatically worker-safe.
  [Main-thread notes](PERFORMANCE_MAIN_THREAD.md) document measured bottlenecks.
  Keep `'use client'` before imports/expressions in client components.
- **Compatibility and extensibility:** prefer small optional recipe fields,
  stable semantic roles and existing extension points over a new framework.
  Do not infer implemented capability from a roadmap or a surviving mesh.
  Verify the affected current implementation after dependency/upstream changes.

## Efficient use and continuation

- Small known changes: go straight to the mapped implementation. No broad scan,
  formal plan, comprehensive UX audit or repeated history review is necessary.
  For an unfamiliar subsystem, read only the relevant reference and feature note.
- [package.json](../package.json) owns check commands: focused
  `npm test -- tests/unit/<file>.test.ts`, real-kernel
  `npm run test:e2e -- tests/e2e/<file>.e2e.ts`, typecheck and theme checks as
  relevant. Stop after acceptance criteria pass; broaden/repeat only for a new
  change, failure or unresolved risk. Docs-only work needs link/whitespace checks.
- Leave a concise feature handoff: outcome, applicable validation, limitation and
  next step. Distinguish static rendering, live interaction and physical evidence.
  Temporary `/tmp` logs are not durable evidence. Update this map or the UI guide
  only for meaningful transferable knowledge; fix stale entries in place.
  [UPSTREAM_SYNC.md](../UPSTREAM_SYNC.md) owns authorized synchronization;
  referencing it does not authorize sync, commits or pushes.

## Where detailed knowledge lives

- [Planetary status](planetary-status.md): latest implemented behavior, print
  feedback, tolerances, exports, navigation and validation. Search headings and
  read the newest relevant handoff; the [roadmap](planetary-roadmap.md) is intent.
- [Shadowbox](svg-shadowbox.md): native fit, outline/offset, easel, texture and
  manufacturing decisions; implementation references frame/terrain reuse.
- [Symmetry/extrusion](sketch-symmetry-status.md): curve constraints and the
  captured cap-tessellation regression.
- [Project format](LYL_PROJECT_FORMAT.md), [performance](PERFORMANCE_MAIN_THREAD.md)
  and [translations](TRANSLATING.md) remain authoritative for their subjects.

## Historical coverage and limits

Reviewed this conversation's accessible user messages and the December 5 UX
work, relevant sections of the above repository notes, current implementations,
and selected local Git history. Anchors include `f330b5d91` (constraint inspector),
`e55f61e6d` (offsets), `b8eab2975` (linked Mirror), `25272d26c` (preserved modifiers),
`1dcc67352` (presets), `506a8dea8` (fork checkpoint), `7fd4bbd2e` (shadowbox) and
`61f1ca890` (integration). `8c7b12004` is upstream panel precedent, not Max feedback.

Cross-chat Codex/ChatGPT history listings both failed during this review, so
other full transcripts, deleted/archived chats and a complete original
megaprompt outside the available roadmap were not independently reviewed.
Conversation summaries/continuation notes provide partial context, not verbatim
proof. December changes still in the working tree are not committed Git history.
No separate frame history document was found; use its implementation, related
notes and available conversation context without inventing missing decisions.

Carrier hand access: `carrierHandDriveModel.ts` owns effective outside-crank defaults
and input spacing; `carrierHandDrive.ts` owns the native 1:1 under-base transmission.
Idler shafts/caps stay fixed; only their gears rotate. Validate an operator envelope,
not just part separation. Keep wheels/retainers separable across fixed housing walls
so assembly is possible. This is a targeted reference for mechanical controls.

Forest artwork: `forestCarousel.ts` owns the example; `danceFormation.ts` expands
repeated artwork into existing per-planet attachments. The `centerpiece` side-drive
target mounts on the stationary sun retainer via `makeSideDriveMount`; use it for
a removable fixed center without obstructing the sun key or adding a motion store.

World-elevated subassemblies: `placement.ts::bundleAtDatums` measures the actual
XYZ bounds and keeps the bottom elevation before bundling. Raw manufacturing
`bundle` assumes bottom-zero children; feeding it elevated parts stretches empty
space into the rendered/exported body. Nested body/container IDs must differ;
`sideDriveArtwork.ts::retainSideDriveIds` repairs legacy duplicates on regeneration.
Upper forest: `sideDriveStory.ts` reuses `carrierDisplay.ts` cam/guide geometry;
recipe and controls live in `sideDriveModel.ts` / `SideDriveControls.tsx`.

Interchangeable upper-story cams: `planetary/camCartridge.ts` owns the indexed
seat/puck interface; `wavingArm.ts` owns the slider-driven slotted rocker. Reuse
`carrierDisplayModel.ts` poses in geometry, preview and inspection. Cam-only
manufacturing export is `exports.ts::sideDriveCamProject`; current limitations
and upgrade parts are in [planetary-status.md](planetary-status.md).

Forest under-base drive: `planetary/sideDriveTransmission.ts` owns input/idler
axes and directions as well as geometry; use those helpers for preview/inspection
rather than assuming every input part rotates about the side pinion.
`wavingArm.ts::secondWavingArm` shares the carriage for physical together/opposed
timing. See current feature notes before treating this as arbitrary cam phase.

Concentric upper stages use `sideDriveStoryMeasures` / `upperStoryAngle` in
`sideDriveModel.ts` for ring identity, height and motion. Profiled cam geometry and
pose share `camCartridge.ts::camDisplacement`; face-cam and eccentric followers
are different physical families. `sideDriveAssembly.ts` owns Cranky assembly steps
and hardware descriptions; `kineticShowcase.ts` configures the selected recipe
through native Update. Read feature notes for migration/printing limits.

D-column cage interfaces: `planetary/cageColumns.ts` owns keyed feet, the separate
flange and native screws; `sideDriveMounts.ts` owns detachable planet ornament posts.
Concentric cage print copies invert the registered cluster in `sideDrive.ts`;
preserve `bundleAtDatums` for negative lower-flange elevations. Manufacturing
constraints and coordinated reprint notes live in `planetary-status.md`.

Choreography: extend `camCartridge.ts::CAM_PROFILES` / `camDisplacement` once for
physical grooves, motion and `CamMotionCurve.tsx`. `choreography.ts` sets recipes;
`camLibrary.ts` builds only interchangeable pucks through the existing worker.
`exports.ts::sideDriveSpareProject` filters applied print roles for replacements.
`forestCarousel.ts` / `examples.ts` own the native Afterparty gallery insertion.
