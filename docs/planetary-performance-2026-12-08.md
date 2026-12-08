# Planetary and Cranky generation measurement

December 8, 2026. Baseline `59dbbf98843f`; Layerling 1.195.0, OCCT 5.26.0, brepjs 20.31.0. Apple M5, 32 GiB RAM, macOS arm64, Node v26.13.1, Vitest 5.1.0, one test worker.

## Result and chosen change

Changed-geometry upper-story forest Updates improved from **6.338 s to 5.427 s median**, about **0.911 s / 14.4%**. Each of three paired Updates improved (approximately 23%, 14%, 15%). Basic Cranky's median improved from **0.539 s to 0.323 s**. Unchanged forest regeneration was noisy; no reliable speedup is claimed for that case. These are isolated builder times, not measured browser click-to-display latency.

The largest costs are converting triangle soups back into native solids, welding them and evaluating exact CSG/clearance queries. The first low-risk optimization removes temporary arrays around these operations; it does not change geometry rules or skip checks:

- `shadowbox/mountObject.ts::mountObjectSolid` uses upstream `importedMeshWorldPositions` for supported imported meshes, including generated mechanical parts. It feeds identical Float32 coordinates and mirrored winding to Manifold, avoiding nested vertex/face arrays and repeated flattening. The upstream reader predates this sync (`d6b822f8d`), so this is reuse of an existing capability rather than a newly introduced API. Deformations and unsupported/malformed soup sizes retain `meshForShape`; the fallback fills typed buffers directly.
- `planetary/crankMount.ts::kitMesh` expands indexed kernel triangles into one preallocated output array rather than allocating a sliced typed array, small array and flattened intermediate per corner.

No solid cache, new dependency, worker system or persistent geometry metadata. Native merge, solid validation, connectedness, all Booleans, collision thresholds, manufacturing tolerances, IDs, placement and motion rules remain in place. This targets ordinary Update and generation, not export-only behavior.

## Paired measurements after Ollama stopped

Three repetitions per workload, alternating legacy/optimized order in the same process, same kernel and inputs. Legacy functions are exact checkpoint implementations; temporary Vitest spies substitute them at the existing call sites. No nested phase instrumentation during this comparison. Values are median with observed min–max, not confidence intervals.

| Workload | Checkpoint | Optimized | Median reduction |
| --- | --- | --- | --- |
| All-planets artwork spinner | 0.610 s (0.594–0.780) | 0.426 s (0.412–0.805) | 30.1% |
| Basic Cranky | 0.539 s (0.518–0.623) | 0.323 s (0.310–0.706) | 40.0% |
| Upper-story forest, unchanged | 6.596 s (6.408–7.414) | 6.409 s (5.345–8.139) | 2.8% |
| Upper-story forest, changed crank reach | 6.338 s (6.306–10.565) | 5.427 s (5.378–8.166) | 14.4% |

Small sample size and considerable timing variation limit generalization. One repetition had slower optimized artwork/basic builds; the largest unchanging forest pair was slower too. The changed-reach forest case improved in all three pairs, making it the clearest ordinary-Update result. Shared profile caches can be evicted by other large builds; the interleaved comparison's plain-spinner rows are not a fair independent warm-cache comparison and are not used for speedup claims.

## Phase attribution and cold/warm separation

A separate clean pass uses existing builders and narrowly instrumented functions/kernel methods. Exclusive nested timings avoid charging mesh preparation to both mounting and its caller. These are diagnostic single samples; do not subtract them from unrelated runs or treat query timings as pure arithmetic. Manifold can defer CSG evaluation until `decompose`, `volume` or another result query.

| Optimized workload / phase | Observed duration / count | Interpretation |
| --- | --- | --- |
| Plain default spinner | cold 177 ms; same-ID immediate warm repeat below 1 ms; changed height 175 ms | Native gear generation plus profile/placement arrays dominate cold work; existing profile/part caches already solve identical repeats |
| Beefy spinner (height 15, rim 5, gap .2) | cold 169 ms; immediate warm below 1 ms; changed height 171 ms | No new pure-spinner optimization claimed |
| All-planets artwork spinner | cold 561 ms; warm 417 ms; changed height 534 ms | Warm sample: weld 135 ms, solid construction 89 ms, overlap volume/evaluation 94 ms, connectedness 29 ms. Source-sharing for the small artwork is not the dominant opportunity |
| Basic Cranky | cold 457 ms; warm 315 ms | Warm: 52 mounts; welding 101 ms, solid construction 60 ms, connectedness/CSG evaluation 109 ms; output conversion's exclusive remainder about 14 ms |
| Upper-story forest | cold fixture 5.569 s; warm recipe rebuild 5.375 s; changed reach 5.384 s | Cold fixture also creates source artwork; warm/Update isolate `buildSideDrive` |
| Forest warm reconstruction | 443 mounts; weld 1.339 s; solid construction .893 s | Largest combined phase; remains the next substantial optimization target |
| Forest warm exact overlap evaluation | 272 `volume` calls, .992 s | Exact collision work is real; intersection dispatch itself is lazy/cheap. Retain narrow-phase checks |
| Forest warm connectedness/CSG evaluation | 70 decompositions, .760 s | Includes forcing pending kernel work; not evidence that validation can simply be removed |
| Forest warm output conversion | 58 `kitMesh` calls, .073 s exclusive remainder | Preallocation removes a verified allocation-heavy conversion path |
| Forest warm AABB queries | 6,006 calls, approximately 5 ms | Caching bounding boxes alone will not fix a multi-second build |
| Solving | under a few ms in these build samples | Not the ordinary generation bottleneck in these configurations |

The initial phase investigations overlapped an unspecified period of user-run Ollama inference. Their numeric results are excluded from this report's timing evidence. Both recorded final measurement runs started after the user reported inference stopped. No other tests, build or local inference were started alongside those runs. Existing application servers were left untouched; background system/GC variability remains possible.

## Export measured separately

Clean optimized single samples: existing spinner 3MF export about **.755 s** (including its cached negligible rebuild and first-export overhead); print-layout forest generation **4.725 s**; packaging/exporting that already generated forest **2.092 s**. These are not before/after export comparisons. Cam-only/spare export still rebuilds excess assembly as described in the roadmap; that separate optimization was not pursued first.

## Equivalence and validation

- All 15 paired workload comparisons produced identical SHA-256 hashes for generated geometry trees: meshes, dimensions, transforms, colors, component roles and mechanical axes. The three changed-reach settings are included; all 15 clean diagnostic build outputs, including print/cold/warm cases, also match their earlier baseline geometry hashes. Hashing ran outside build timers.
- New `mechanicalMeshConversion.test.ts` compares the old kernel construction with the new path: exact `triVerts` and `vertProperties`, bounds, volumes, unchanged source data, moved/rotated/nonuniformly resized bodies, odd/even mirrors, twist/taper fallbacks, preserved edge sizing, primitive/group fallback, output expansion and independent solid lifetimes.
- **123 tests passed across seven focused files**: `mechanicalMeshConversion`, `planetarySideDrive`, `planetaryCamCartridge`, `planetaryExpansion`, `planetaryCrankKit`, `displayFrameMounts`, `shadowboxUpgrades`. Command: `npm test -- tests/unit/<each-name>.test.ts --maxWorkers=1`; elapsed 210.40 s. `npm run typecheck` passed. Whitespace and report-link checks passed.
- No full suite/build, physical print or browser interaction test. No live design or server changed. Exact geometry equality supports unchanged fit; it is not a new physical-print certification.

## Reproduction and next boundary

Temporary measurement tests used the existing unit Vitest configuration (`npm test -- <measurement-file> --maxWorkers=1`), existing default/forest fixtures and existing builders. They were removed after measurement; no permanent benchmark framework was introduced. The baseline comparison can be reproduced by substituting the two functions from `59dbbf98843f` at their module exports, timing `buildPlanetary`/`buildSideDrive` with the same recipes, and alternating order. Warm the relevant profile cache immediately before a dedicated warm-only spinner comparison; do not infer it from interleaved large assemblies.

Fixture details: `defaultPlanetary`; beefy `{height:15,rim:5,normalGap:.2}`; solid-center all-planets union of centered 3 mm cube via `makePlanetaryAttachment`; `defaultSideDrive`; `buildForestCarousel(runtime,true)` and its applied recipe; Update changes reach by .5, 1 and 1.5 mm. Phase spinner Updates add .2 mm height; phase forest Update adds 1 mm reach. “Cold” means first use of that configuration in the diagnostic process, not a blank browser or cold WASM; earlier workloads may already populate shared caches. Runtime/font initialization is outside timed builds. Recorded comparisons use unchanged assembly layout; print generation is a separate phase sample.

Raw final measurements and geometry hashes: [planetary-generation-20261208.json](performance/planetary-generation-20261208.json). The earlier assessment remains [the verification roadmap](layerling-verified-optimization-roadmap.md).

Stop here after focused checks. A later higher-risk optimization could retain scoped native intermediates through adjacent mechanical operations to avoid repeated reconstruction. That needs explicit lifetime/coordinate-equivalence design; no persistent live-handle cache or weakened collision checks are justified by this pass. Browser worker-transfer/viewport costs and end-to-end interaction latency remain unmeasured.
