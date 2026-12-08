# Verified optimization roadmap and intern appraisal

Reviewed December 8, 2026 against `59dbbf98843f7bf159fc1b4f9188086db7e6264d`.

## Session closed: December 8, 2026

Both bounded mechanical optimizations are complete. [Mesh conversion](planetary-performance-2026-12-08.md) removed conversion allocations (14% faster changed-reach Updates in its paired experiment). [Stationary-solid reuse](planetary-scoped-solids-2026-12-08.md) reduced warm forest mounts 443 → 428, improving warm builds about 4% and isolated changed-reach Updates about 3% against the newly optimized baseline. These are separate experiments; do not add percentages or compare timings across runs as one cumulative benchmark.

Relevant regression tests, exact geometry comparisons, raw timings (including outliers) and recovery patches are retained. See [the closeout](mechanical-performance-closeout.md) for final review, validation reuse and exact two-commit/push commands.

**Further mechanical optimization is deferred until a demonstrated user-facing need.** No automatic continuation into caches, native CSG retention, export-only optimization, worker pools or broader profiling. Reopen with a reproducible slow interaction, its applied recipe and observed end-to-end delay; then investigate only the implicated phase. Larger native reconstruction/CSG costs remain, but bypassing mesh quantization is not justified by this session.

The next distinct objective is [upstream picture-frame decoration integration](frame-decoration-handoff.md). It is a feature/compatibility task, not another mechanical performance pass. No frame code has been changed.

The verification ledger below records the original read-only audit; the completion status and measured follow-ups above supersede its initial investigation order.

## Original audit baseline and scope

- Git was clean at audit start. HEAD matches the user’s validated checkpoint. Summary says `result: done`, `outstanding: null`; its `checkpoint` field is the **pre-upgrade** commit, not current HEAD.
- Layerling 1.195.0; installed OCCT 5.26.0; declared brepjs 20.31.0 range. Existing validation evidence was read, not rerun or independently recertified.
- Upstream target: `f946374c15ca743736f649f6b52769ad655892fb`. Common ancestor with pre-upgrade checkpoint: `0d6c197418c0c135944398940aea9e778c5490b4`. Use this ancestor for upstream deltas; comparing the custom checkpoint directly to upstream also includes removal of custom work.
- Read the consolidated assessment, not nine original reports. Targeted source and test inspection only. No app execution, profiling, benchmark, regression suite, server restart, inference, synchronization, commit or push. Neither port was touched; any future browser measurement uses 3003, leaving 3001 and the live design alone.
- Only this review document was added. References below are repository-relative; function names remain useful if line numbers move.

## Verification ledger

`verified` means the code pattern exists, **not** that a performance benefit is measured. `already addressed` does not establish when a fix first landed.

### Planetary and mechanical generators

| ID | Status | Actual source | Evidence / correction | Next action |
| --- | --- | --- | --- | --- |
| P1 | verified | `apps/web/src/components/workplane/PlanetaryControls.tsx:75`; `lib/planetary/model.ts::planetarySolutions/solvePlanetary` | Solver runs in render; explorer separately requests five solutions. It enumerates tooth combinations and sorts candidates, not 3D geometry. Motion subscription can cause these renders. | Count/time solver work before memoizing; distinguish locked and unlocked counts. |
| P2 | incorrect | `apps/web/src/lib/planetary/analysis.ts:21,66` | Axial and motion checks mount bodies once per invocation, before probes/sample loops. Motion uses transformed copies and AABB rejection before exact intersections. These checks are explicitly requested from Controls, not ordinary animation. | Reject per-sample reconstruction fix. Profile exact intersections only if inspection is slow. |
| P3 | verified | `apps/web/src/lib/planetary/attachments.ts::applyPlanetaryAttachments` | `mountObjectSolid(a.source,r)`, scale and rotation run inside the target loop. Target bodies are already lazily retained within the invocation; each Boolean is target-specific. Plain builds return immediately without attachments/pinch pads. | Measure all-planets artwork; consider one scoped canonical source and transformed copies per attachment. Preserve CSG order and disposal. |
| C1 | verified | `apps/web/src/lib/planetary/camLibrary.ts::buildCamLibrary`; `camCartridge.ts:26–35` | Seven profile definitions, six face-cam assortment entries. Each calls full cartridge construction, including socket/deck mesh conversion and hardware; caller retains only puck. `kitPrimitive` itself only creates a descriptor. | Prefer puck-only construction over caching six unused decks; export-only scope. |
| C2 | partially verified | `apps/web/src/lib/planetary/camCartridge.ts::camDisplacement/camCartridge` | Pucks differ by profile; groove has 720 sampled points plus offsets/extrusion. Eccentricity and phase matter; receiver holes also depend on phase. Six distinct pucks are required. | Reject identical-puck assumption; investigate repeated-build caching only after timing. |
| C3 | partially verified | `apps/web/src/lib/planetary/crank.ts::addPlanetaryCrank` | Joins ring/beam/peg, decomposes, checks against other parts, extracts mesh. Collision traversal is one crank against remaining parts, not an established quadratic loop here. Separate `crankKit.ts` does pairwise assembly checks. | Attribute CSG/check/conversion costs separately; keep obstacle dependence. |
| C4 | partially verified | `apps/web/src/lib/planetary/crankMount.ts:9,19,23,28`; `crankKit.ts` | Primitive and hex helpers create descriptors. Bore creates native threaded cutter; `kitBody` mounts parts, sequentially adds/cuts, deletes intermediates and supplied cutters. `kitMesh` decomposes and expands triangles. | Prioritize threads/CSG/conversion over caching tiny descriptors. Global live-handle caches conflict with current ownership. |

Additional findings from following these callers:

1. `planetary/geometry.ts:12–13` already keeps 24 MB profile and 64 MB part caches. Profile construction calls native `createGearGeometry`; every planet shares the profile before placement. Do not add a second gear cache. Part keys include parent ID, placement, color and profile key; warm repeats with changed parent IDs are a different experiment.
2. `planetary/sideDrive.ts:139–148` builds story/transmission and, for artwork/display/clicker/upper-story recipes, remounts flattened assembly parts and checks all pairs with AABB rejection before exact overlap. This is a stronger lead for slow complex Updates than P2. It is conditional, not a cost paid by every simple spinner.
3. `SideDriveControls.tsx:52,56–57` calls `sideDriveOffThread({...state,layout:'print'})` for print copy, cam-only and spare exports. `planetary/exports.ts::sideDriveCamProject/sideDriveSpareProject` filters afterward. Cam-only export therefore builds much more than it writes. Preserve applied-state, orientation, IDs and manufacturing validity if optimizing.
4. `kitBody` repeatedly converts shape descriptors/mesh intermediates back into solids; `kitMesh` then expands mesh corners through `Array.from/flatMap`. This establishes conversion boundaries, not their dominance. Reusing a scoped solid through adjacent operations may help without a persistent cache, but requires ownership and output-equivalence checks.

### Regeneration and terrain

| ID | Status | Actual source | Evidence / correction | Next action |
| --- | --- | --- | --- | --- |
| G1 | partially verified | `workers/geometry.worker.ts:54–84`; `lib/geometryWorker.ts:762–795`; planetary/side-drive/axial Controls | Custom builders use existing worker bridge; planetary Update is explicit, abortable and guarded against stale scene state. Side-drive/axial also guard result application. Motion controls update `motionPreview`, whose step function changes transforms. Handler existence does not prove unwanted UI requests. | Measure real requests/response handling for a slow Update. Ordinary gear/fidget and all generic-tool callers remain unverified. |
| G2 | unverified | `SplitPanel.tsx`, `MoldPanel.tsx` have preview UI; worker implements exact operations | No complete caller/preview dependency trace in this pass; no proof a plane-only preview would solve a real delay. | Defer generic tools behind gears. |
| G3 | partially verified | `lib/cachedGeometryRelease.ts`; `planetary/geometry.ts`; `ShadowboxControls.tsx:54–59` | Release helper manages cached THREE graphics buffers, not a worker-result cache. Existing generator caches and Shadowbox result reuse already exist. Worker serializes tasks to protect kernel arena lifetimes. | Reuse these mechanisms; no parallel worker cache/pool justified. |
| T1 | partially verified | `lib/terrain/cache.ts::gridKey/boundedCache`; `terrain/geometry.ts:27` | Elevations serialized once per stable Heightfield/elevations identity. Contour keys still stringify the resulting potentially large string per threshold; bounded cache accounts for key bytes. | Measure key construction on real DEMs. Reject collision-prone hash substitution and mutable-grid assumptions. |
| T2 | verified | `lib/terrain/geometry.ts:29–47` | Quantized coordinate strings identify interpolated clipping endpoints and reverse edges. They are not merely integer grid vertex IDs. | Benchmark before replacing; numeric encoding must retain endpoint equality/topology. |
| T3 | verified | `lib/terrain/geometry.ts:5–21` | Nested vertex/face arrays followed by `meshPositions` expansion exist. Walls, boundary ring and bottom fan are additional geometry. | Measure allocation before changing schema/precision. |
| T4 | verified | `lib/terrain/exports.ts::manufacturingArchive`; `TerrainControls.tsx:178` | ZIP uses `zipSync`; export UI regenerates terrain before packaging. Large export may stall page during packing; no timing available. | First separate generation, text and compression time. Existing asynchronous ZIP patterns are candidates. |
| T5 | not worth pursuing | `lib/terrain/frame.ts::buildTerrainFrame`; worker queue | No evidence frame parallelism is limiting. Splitting kernels adds ownership, memory and transfer costs. | No worker pool or blind union of manufacturing parts. |
| T6 | partially verified | `lib/terrain/geometry.ts::containsPoint`; `terrain/model.ts::preparedGrid` | Containment scans rings/edges; smoothing was not traced end-to-end here. Actual feature count/cost unknown. | Defer until terrain workload is measured. |

Visual-only paths already separated in inspected custom flows: planetary/side-drive/axial play, pause, reverse, RPM, explode, scrub/jog and part focus use transient motion state; planetary color uses `recolorPlanetary`; Display Frame has a separate `preview()`/`displayFramePreview` path; Shadowbox excludes view/explode/visibility from its geometry key and reuses an available result. A saved Shadowbox selection has an early exit. Shadowbox without an in-memory result may still need on-demand construction; its body colors remain in the geometry key. Display Frame rebuild still runs synchronously on the page after its 250 ms debounce (`DisplayFrameControls.tsx:27–43`), a concrete lower-priority responsiveness lead.

These are static traces, not browser request-count measurements. General scene transform/material handling, non-planetary fidgets and every source-link update were not exhaustively traced.

### Frames, UI, context and startup

| ID | Status | Actual source | Evidence / correction | Next action |
| --- | --- | --- | --- | --- |
| F1 | already addressed | `lib/displayFrame/geometry.ts:8,25` | Display Frame imports and calls terrain rail-kit builder. | Keep existing sharing; do not extract a competing frame engine. |
| F2 | already addressed | `displayFrame/geometry.ts:29,53`; `shadowbox/geometry.ts:5–6,202–224`; `planetary/crankMount.ts:3` | Easel and printable fastener implementations are shared; even crank hardware consumes frame fasteners. | Reuse where datums match; no performance gain from re-exporting. |
| F3 | verified | `lib/pictureFrame/frameSettings.ts`; `frameGeometry.ts`; `pictureFrameShape.ts` | Actual upstream Picture Frame has four outlines, nine moulding profiles, five edge patterns, overlap/mat/glazing/backer sizing. It is a closed swept mesh with settings-keyed natural-build cache. | Adapt profile arithmetic selectively; do not infer arbitrary-outline support. |
| F4 | incorrect | `lib/cadBoxFrame.ts:4–11`; `boxFrameEnds.ts:20` | Box Frame is a box cut along three axes, with CAD and mesh implementations. Display/Shadowbox imports inspected do not use it as their frame assembly builder. | Discard equivalence to picture/display/shadowbox frames. |
| F5 | incorrect | `lib/cadBoxFrame.ts:23–24`; frame/shadowbox settings | `2*max(...)+2` is cutter reach, explicitly extending past box faces. It is not acrylic fit clearance. | Reject universal tolerance rule. |
| F6 | partially verified | Frame capability map below | Multiple different recipes and kernels, with existing sharing. No proof a universal builder improves speed. | Prefer optional adapters, preserving shape identity and recipes. |
| F7 | partially verified | `ShadowboxControls.tsx:42,54–59,160`; `pictureFrameShape.ts::naturalBuild` | Some caching already exists; Shadowbox source-outline projection mounts geometry on source change. No measured hotspot for proposed broad caches. | Measure a specific interaction, not all named helpers. |
| F8 | not worth pursuing | `displayFrame/exports.ts`; `shadowbox/exports.ts`; `planetary/exports.ts` | Different manufacturing semantics remain; no demonstrated need for universal kernel/resource/export framework. | Keep native helpers; targeted export reuse only. |
| U1 | partially verified | `components/workplane/MovableToolPanel.tsx`; `LidPanel.tsx:250`; `lib/lazyPanel.tsx` | Shared movable panel already used. Lazy fallback is not a full tool panel. Report’s sketch panel paths resolve under `components/`, not `components/workplane/`. No rendered UI comparison performed. | No new generic Panel. |
| U2 | already addressed | `TerrainFields.tsx`; `numberField.ts`; `measurementUnits.ts`; custom Controls | Existing shared numeric fields and parsing are used. This does not prove every UI interaction is consistent. | Address a specific observed UX failure only. |
| U3 | unverified | Panel lifecycle callbacks | No complete Escape/focus/rollback trace; callback names alone establish no defect. | Reject blanket rename. |
| X1 | partially verified | Three `layerling-mcp-skill/SKILL.md` copies in `docs/skills`, `.agents/skills`, `.claude/skills` | SHA-1 content hashes match. Actual client loading, canonical generator and automatic discovery are not established. | Do not infer triple prompt cost or replace with symlinks/includes. |
| X2 | partially verified | `AGENTS.md`; development map; UI guide; sync guide | Sizes: 1,708 / 18,674 / 10,093 / 14,952 bytes respectively. AGENTS explicitly makes UI-guide loading conditional. Bytes are not model token/load measurements. | Keep task-specific reads; no context linter. |
| X3 | unverified | `UPSTREAM_SYNC.md` | Recovery instructions have distinct purposes. No obsolete Gemini claim established by targeted search. | Preserve operational documentation. |
| X4 | unverified | Consolidated assessment’s CLI error observations | No comparable default/minimal request capture here. Cannot attribute 134,101/59,967-token failures to one source. | Defer CLI investigation; bounded direct local API already works. |
| X5 | partially verified | Sync handoff; `.upstream-sync/summary.json`; existing reports | Completed validation counts and reuse are documented; summary is done. Workflow internals not re-audited here. | Retain receipts; no synchronization rerun or new infrastructure. |
| S1 | incorrect | `lib/stepExport.ts:1`; `brepKernel.ts:38–45`; `workers/geometry.worker.ts:160–163` | Type-only import does not load WASM. Kernel loader and worker STEP exporter use dynamic imports. Static transitive JS exists, but report proves no initial 10 MB fetch. | Reject claimed startup reduction. |
| S2 | not worth pursuing | `lib/textChunks.ts`; `objExport.ts:322` | Byte buffers are instance fields allocated during construction/export, not just module import; chunking deliberately avoids giant strings. | No lazy-loading change absent bundle evidence. |
| S3 | already addressed | `LayerlingEditor.tsx:32,303,425+`; `lazyPanel.tsx` | Lazy panels and separate 3MF media-type import are present. Numerous upstream load boundaries already exist. | Avoid duplicating completed laziness work. |
| S4 | not worth pursuing | Current asynchronous export boundaries; `planetary/exports.ts` | Dynamic import can fit async boundaries; report’s async “sync façade” changes return contract. No measured additional win. | No speculative API rewrite. |
| S5 | unverified | Existing performance notes/build configuration | No current startup waterfall/chunk analysis or usable-interaction baseline collected. | Separate bounded startup task only if user observes startup trouble. |

## Frame capability and ownership map

| Family / entry point | Outline and decoration | Contents / hardware / segmentation | Geometry, preview and export | Provenance and smallest reuse |
| --- | --- | --- | --- | --- |
| Picture Frame, `pictureFrame` / `pictureFrameShape.ts` | Rect, rounded, arch, oval; moulding cross-sections and patterned edge | Mat/glazing/backer dimensions form rabbet; no modular rail connectors or separate hardware established by inspected builder | Pure indexed closed mesh, cached natural triangles; `editorMeshCore` preview and native mesh exports. Exact STEP capability not established | Upstream `cc23e28a2`, reviewed `9ca6a3a6c`, both in upgrade delta. Reuse cross-section/edge functions as optional decoration after interface compatibility checks |
| Display Frame, generated bundle + `displayFrame` / `displayFrame/geometry.ts` | Rectangular artwork/board envelope; terrain rail kit | Content mounting, retention tabs/printed screws, acrylic, backing, easel; inherits rail segmentation/connectors | Manifold; assembly/loose-hardware transforms via `displayFramePreview`; dedicated ZIP/3MF export | Custom; already shares rail kit, fasteners and easel. Keep hardware datums |
| Terrain Frame, generated frame parts / `terrain/frame.ts` | Rectangular terrain envelope, rail/corner settings | Rails, hidden connectors, corner assemblies, acrylic cut outline; geometry kept as manufacturing parts | Manifold; called by terrain and Display Frame; manufacturing output via terrain/display exporters | Custom; reusable rail engine already in use. No need to replace with Box Frame |
| SVG Shadowbox, generated bundle + `shadowbox` / `shadowbox/geometry.ts` | Preset or validated closed SVG profile; offset walls, bezel styles/textures, inserts | Deep contents, acrylic/front/rear fit, mount objects, printable screws, shared easel; no rail segmentation established | Manifold/CrossSection and shared offsets/texture helpers; worker result + assembly/exploded/print preview; dedicated ZIP/3MF | Custom; already consumes easel/fasteners. Native Picture Frame sweep assumes convex outlines and cannot replace arbitrary concave profiles unchanged |
| Box Frame, native box settings / `cadBoxFrame.ts`, `boxFrameEnds.ts` | Three-axis openings/radii/ends in a box | Primitive, not a glazing/backing/connector assembly | OCCT exact solid and mesh path; native preview/exports | Native primitive; not a substitute for the four assembly families above |

Physical-test notes remain authoritative for approved clips, corners, fit, coarse threads and stand stop. This static audit does not newly certify them, nor prove each feature belongs to every family. Do not merge acrylic clearance, overlap, thread clearance and tool reach into one tolerance.

## Bounded upstream reuse check

- **Native shaft bores:** upstream `2947b8040` and current `gearGeometry.ts::gearShaftBore` provide round/D/double-D shaft outlines and clearance, with mesh/exact-solid parity. Custom planetary calls the native gear engine but does not pass shaft-bore fields; side-drive builds its own keyed mechanical interfaces. A future motor-shaft option could reuse native bore math, with compatibility tests. This is a feature/maintenance opportunity, not demonstrated faster gear generation.
- **Picture Frame:** new upstream profiles/edge functions are real reuse candidates; adapters must respect convex-outline assumptions, rabbet semantics and existing custom connectors. Prefer decorative reuse to replacing assembly builders.
- **Memory/export improvements:** upstream delta includes numeric welding/direct imported-mesh exports (`65a07b558`, `9d3eaa503`) and keeping overlapping bodies (`4cc3ad06e`). Custom planetary exports already call `exportMeshesTo3mfAsync`. Inspect direct-number export applicability before custom conversion code; keep separate moving/manufacturing bodies and registered groups. No new speed claim from inherited changes.
- **Loading:** `3aa755174` adds native lazy panels/format boundaries; current editor uses `THREE_MF_MEDIA_TYPE` separately. Completed integration already handled 3MF loading and motif alternation according to the handoff; motif behavior was not retested in this audit.
- **Worker ownership:** current worker queues requests explicitly to avoid another task’s OCCT arena checkpoint/release invalidating live work. Existing transfer/prepared-display mechanisms are preferable to a new worker framework; their detailed provenance was not re-established here.
- **OCCT installed API:** `dist/index.d.ts:641` declares `castRays(shape, readonly Ray[], tolerance?) -> (RayHit|null)[]`, one face intersector setup for the batch, first crossing per ray. `:258` declares `offsetFaces(solid, faces, distance(s), tolerance, options?) -> ShapeHandle`, with tangent chains moving together and optional `others` distance. These signatures are verified locally; exact release-of-introduction was not independently established. No direct application caller of these kernel methods was found in the targeted lib search. The local helper named `offsetFaces` in `cadProfileSolid.ts` is unrelated. Neither API speeds mesh-based gear creation or Manifold volume intersections automatically. No migration recommended for these hot paths.

## Roadmap disposition at closeout

| Workstream | Status | Remaining recommendation |
| --- | --- | --- |
| Attribute generation/Update costs | Completed bounded pass | Browser end-to-end latency remains unmeasured; revisit only for a reproducible user-facing delay |
| Mechanical mesh conversion | Completed, validated | Preserve exact Float32 input, mirror winding and deformed-body fallback |
| Scoped stationary-solid reuse | Completed, validated | Preserve lazy mounting, every exact collision pair and function-scoped disposal |
| Attachments, broader native retention, cam/spare exports | Deferred | Existing patterns are leads, not an authorized queue. Reopen only when an actual workflow demonstrates need |
| Frame decoration | Separate next objective; handoff prepared | Reuse upstream decorative functions selectively; preserve our outline, assembly and manufacturing interfaces |

Reject: invented percentage/time gains; React hooks in analysis utilities; ID-only live-solid caches; worker pools without concurrent workload evidence; universal kernel/resource/delegation frameworks; rewriting validated geometry merely to use a new API; broad startup/UI/doc cleanup in this performance task.

## Did the intern earn its keep?

| Original report | Appraisal after verification |
| --- | --- |
| Planetary original | Mixed: P3 supplied a concrete useful lead; P1 located repeated solver work. P2’s strongest alleged defect is false, creating verification work. Existing gear caches and motion architecture were important omissions |
| Frame original | Useful navigation to actual shared terrain/easel/fastener helpers; mainly maintenance context, not a verified speed opportunity. Overlap claims still needed tracing |
| 01 Frame batch | Mostly verification work: wrong equivalence between Box Frame and assembly families; cutter reach confused with fit. No reason to follow its universal builder/tolerance plan |
| 02 Cam/crank | Best mechanical leads: cam assortment really discards full deck work; conversion/CSG boundaries exist. Needed corrections on descriptor cost, puck identity, loop complexity and lifetimes |
| 03 Regeneration | Generic worker leads, limited savings for this task. It missed the custom UI caller paths needed to distinguish actual Updates from transient motion |
| 04 Terrain | Useful concrete algorithm/allocation pointers. Existing WeakMap/LRU behavior weakens blanket serialization claim; interpolated endpoints invalidate naive grid indexing. Performance unmeasured |
| 05 UI | Mostly generic ideas; existing shared controls/panels already cover much of the suggestion. No rendered evidence to justify a new abstraction |
| 06 Context | Little actionable source value beyond identical skill copies. Invented savings and unsupported loading assumptions create cleanup/verification work |
| 07 Startup | Mostly verification work: type imports, lazy kernel loading and export-time allocation were misread. Existing upstream lazy boundaries make import-count reasoning especially weak |

Best three verified contributions: attachment source reconstruction per target; cam assortment constructing discarded deck/hardware; terrain contour string-key/interpolated-edge allocation lead. Cam/crank also usefully pointed at expensive conversion boundaries, without proving their cost.

Worst three errors: body reconstruction supposedly inside motion samples; cutter reach treated as acrylic clearance; type-only OCCT import treated as a measured initial WASM download. Numerical speedups, million-hour savings and schedules are rejected wholesale.

**Verdict: keep the intern as a narrowly scoped source scout, not an autonomous optimizer.** It saved navigation on a few concrete paths, but did not eliminate following callers, checking caches/ownership, or establishing relevance to slow user interactions. Several broad reports added verification work. Overall net time savings cannot be established; the strongest justified claim is selective navigation value.

The supplied batch facts remain 24m 34s, 69,758 input and 28,703 output tokens for seven reports, plus two untimed original runs. They were not independently timed here and are not equivalent to premium usage saved. No controlled Codex-only comparison, complete review-time counter or comparable token accounting is available. This review also required substantial source output; the handoff was useful but not a substitute for repository investigation.

Next local assignment should contain an exact revision and actual caller/callee excerpts, at most three leads, supplied snippets as evidence, explicit unknowns and one falsifiable measurement question per lead; under 600 words. Ask it to find repeated work or enumerate cache dependencies, not invent timings, write unsafe caches or audit the entire project. No delegation infrastructure is needed.

## Limitations and stop point

The original audit did not collect timings; the linked follow-ups now do. They establish isolated builder improvements and geometry equivalence, not browser interaction latency, physical print certification, native peak memory, startup/network performance, a complete fidget/tool audit, or measured premium inference savings. The original report texts were not independently reread beyond their consolidated assessment.

The upstream upgrade was already complete and was not repeated. Completed mechanical validation was reused during closeout because production/test inputs remain unchanged; documentation received fresh checks. No full suite or production build was required for closeout. Git commit/push remain a Terminal action because repository metadata is read-only here. Keep mechanical optimization closed pending demonstrated user-facing need.
