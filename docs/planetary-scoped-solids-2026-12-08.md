# Scoped stationary-solid reuse

December 8, 2026. Follow-up to the [mesh-conversion optimization](planetary-performance-2026-12-08.md), compared against that newly optimized working state, not the slower pre-optimization Git checkout.

## Checkpoint preserved first

Before modifying the clearance loop, saved a [recovery patch](performance/checkpoints/mesh-conversion-validated-20261208.patch) and [manifest](performance/checkpoints/mesh-conversion-validated-20261208.json). The patch records the complete validated previous state relative to `59dbbf98843f`, including the optimized source, regression, reports and raw measurements. Its reverse applicability was checked against the then-current files; SHA-256 hashes record every saved file and the patch itself. Patch integrity was checked again after this pass.

**This is a recovery checkpoint, not a Git commit.** Git metadata is read-only here, so no commit, branch or push was created. Apply the patch only to the corresponding clean base when restoring; it is not an instruction to overwrite the current working tree.

## Finding and bounded implementation

The 443 warm-build mounts were not all redundant. The clearest directly safe repetition was in `planetary/carrierDisplay.ts::addCarrierDisplay`: four moving parts each reconstructed the same five stationary meshes before checking overlaps. The first source-fixture trace counted 446 total mounts (including three source-preparation mounts); those five fixed objects were mounted four times each, consuming about 244 ms together.

The change retains each fixed solid after its first mount in a **function-local array**. It preserves the source mesh, world placement, Float32 quantization, pair order, intersection operations, `.03` overlap threshold and errors. Each moving part and intersection keeps its existing ownership. The scope alone owns the retained fixed handles and deletes them in `finally`, including partial mount and intersection-query failures. Lazy mounting means it does not build later stationary bodies before an earlier pair can fail.

This follows the existing retain-once/`finally` disposal pattern in `planetary/analysis.ts` and `sideDriveAnalysis.ts`; no resource manager, runtime facade, global live-solid cache, worker change or persistent metadata was added. Peak live stationary handles in this forest check increase from one to five; their lifetime ends before `addCarrierDisplay` returns. Native peak bytes were not measured.

Counts: **443 → 428** mounts per warm forest build, including changed-reach and print-layout builds. The targeted loop changes **20 fixed mounts → 5**, while retaining **all 20 exact collision pairs**. The wider pairwise checks in `buildSideDrive` are untouched.

## Paired measurements

Apple M5, 32 GiB, macOS arm64, Node v26.13.1, Vitest 5.1.0, one test worker. Layerling 1.195.0 / OCCT 5.26.0 / brepjs 20.31.0 remain unchanged. Same kernel, recipes and IDs; three repetitions in alternating checkpoint/scoped order. The baseline `addCarrierDisplay` was copied before editing; both modes use the already optimized `mountObjectSolid` and `kitMesh`. Whole-build clocks include the same small dispatch/count instrumentation; hashes are outside the clocks. No tests/builds/inference were launched alongside the measurements by this agent. Neither existing server nor the live workplane was touched.

| Workload | Mesh-conversion checkpoint, median (range) | Scoped reuse, median (range) | Median reduction |
| --- | --- | --- | --- |
| Unchanged upper-story forest | 5.460 s (5.438–5.470) | 5.239 s (5.233–5.324) | 221 ms / 4.0% |
| Changed crank reach, isolated repeat | 5.264 s (5.194–5.278) | 5.104 s (5.078–5.138) | 159 ms / 3.0% |
| Forest print-layout generation | 4.433 s (4.419–4.440) | 4.229 s (4.222–4.230) | 204 ms / 4.6% |

The unchanged forest's complete carrier-display phase fell from approximately **635 ms to 448 ms**. Its whole-builder pairs all improved. The isolated changed-reach repeat also improved in all three pairs. This is a small improvement, not a claim to have removed most of the assembly bottleneck.

Initial changed-reach scoped samples had unexplained outliers (9.025 / 6.361 / 5.225 s versus checkpoint 5.694 / 5.582 / 5.545 s). That subset alone was repeated after focused tests/typecheck completed, without concurrent work initiated by this agent. Both the original and repeat data are retained. The table uses the explicitly identified isolated repeat; there is no claim to know the outlier's cause.

Controls were effectively unchanged, as expected for paths that do not call this loop: warm spinner below 1 ms; all-planets artwork spinner about 406/405 ms; basic Cranky about 312/308 ms. No gain is claimed for these controls. Print layout is generation, not ZIP/3MF packaging; export-only code was not optimized or rebenchmarked. Cold/runtime loading and browser transfer/viewport time were not remeasured because this change targets repeated reconstruction inside ordinary builds.

Fixtures match the preceding pass: `defaultPlanetary`, 3 mm all-planets cube artwork, `defaultSideDrive`, and `buildForestCarousel(runtime,true)`'s applied upper-story recipe. Changed-reach inputs add .5, 1 and 1.5 mm; print generation uses the same applied recipe with `layout:'print'`. Small workloads were warmed immediately before their pairs to avoid shared-profile eviction by a large forest build contaminating controls.

## Equivalence, ownership and regressions

- **21 paired geometry comparisons match exactly**: all 18 original pairs plus the three Update-only repeats. SHA-256 covers generated meshes, dimensions, transforms, colors, component roles and mechanical axes. No manufacturing, tolerance or motion rule changed.
- New `planetaryScopedSolids.test.ts` exercises none/cam/slider-crank modes on the real kernel. It verifies one mount for each fixed part, every original moving/fixed intersection, and deletion of moving, fixed and overlap handles. Injected stationary-mount and exact-volume-query errors verify failure cleanup.
- **25 tests passed** in `planetaryScopedSolids`, `planetaryCarrierDisplay` and `planetaryCamCartridge` (135.04 s). These include connected display geometry, motion/clearance and manufacturing/persistence/export coverage. Command: `npm test -- tests/unit/planetaryScopedSolids.test.ts tests/unit/planetaryCarrierDisplay.test.ts tests/unit/planetaryCamCartridge.test.ts --maxWorkers=1`.
- `npm run typecheck` passed. Only temporary benchmark files were removed afterward; production/test source was unchanged after validation. Whitespace, report links and saved evidence were checked.
- No full suite, production build, physical print or browser timing pass. The result is builder latency, not a measured end-to-end UI improvement. Kernel-handle deletion tests do not constitute a native peak-memory profile.

## Why stop here

Retaining stationary bodies across checks is safe because each reuse starts from the same immutable, fully reconstructed mesh at the same pose and kernel. Retaining earlier CSG bodies across `kitMesh`/`positionsShape`/`mountObjectSolid` boundaries is different: the existing pipeline exports Float32 mesh coordinates, recenters them and reconstructs the consumer solid. Bypassing that boundary can change the numerical input to subsequent Booleans. Many mounts also represent distinct cutters or distinct poses, not duplicate work.

The scoped change has demonstrated benefit with a narrow lifetime and unchanged outputs; a broader rewrite would trade substantially more ownership/quantization risk for unmeasured savings. It is deferred. No canonical thread/primitive cache, transformation shortcut, extra worker or relaxed collision test is justified by this pass.

Raw evidence: [planetary-scoped-solids-20261208.json](performance/planetary-scoped-solids-20261208.json). Temporary comparisons used the existing Vitest runner and builders; no permanent benchmarking framework remains.
