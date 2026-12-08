# Mechanical performance closeout

December 8, 2026. Mechanical optimization is **closed** until a demonstrated
user-facing need warrants another bounded investigation. No frame implementation
has begun. AGENTS.md was not expanded or changed.

## Final review

Reviewed the complete production diff and both regression files. Production
changes are limited to three functions in three files:

1. `shadowbox/mountObject.ts::mountObjectSolid`: native imported world-coordinate
   reader plus direct typed-buffer filling. Full deformation fallback, Float32
   coordinates, mirrored winding, welding and solid validity checks remain.
2. `planetary/crankMount.ts::kitMesh`: one preallocated triangle output array.
   Connectedness checks, returned geometry and ownership remain unchanged.
3. `planetary/carrierDisplay.ts::addCarrierDisplay`: lazy stationary-body reuse
   for one clearance pass, with `finally` disposal on success/failure. Every
   collision pair, pair order and .03 threshold remain. No global live-solid cache.

The code and new tests have no outstanding issue identified by this review.
Changes are uncommitted because Git metadata is read-only in this environment.
No server, live workplane, dependency, configuration, tolerance, motion rule or
export contract was changed. Final source matches the completed validation inputs.

## Preserved evidence

| Change | Observed result | Evidence and checks |
| --- | --- | --- |
| Mesh conversion | Changed-reach forest Update median 6.338 → 5.427 s; basic Cranky .539 → .323 s | [Report](planetary-performance-2026-12-08.md), [raw results](performance/planetary-generation-20261208.json); 123 focused tests, typecheck; 15 paired geometry matches plus recorded phase comparisons |
| Scoped stationary bodies | Mounts 443 → 428; warm forest 5.460 → 5.239 s; isolated Update repeat 5.264 → 5.104 s | [Report](planetary-scoped-solids-2026-12-08.md), [raw results, including outliers](performance/planetary-scoped-solids-20261208.json); 25 focused tests, typecheck; 21 paired geometry matches and failure-cleanup tests |

These experiments have separate baselines. Percentages must not be added, and
absolute times from different runs do not establish cumulative improvement.
The two test batches overlap; 123 + 25 is not a count of unique tests. Measurements
are isolated builder latency, not browser click-to-display latency or a physical
print certification. All experimental harness files were removed; regression
sources and numerical results remain.

Final validation reused those successful checks: production/test code has not
changed since they passed. Closeout adds fresh source-identity, checkpoint-patch,
JSON/result consistency, Markdown link and whitespace checks. No full suite,
production build, benchmark rerun or typecheck rerun was needed for docs-only
closeout. [Validation receipt](performance/mechanical-closeout-20261208.json)
records the final file hashes and evidence.

## Remaining recommendations

- Reopen mechanical work only with an actual slow user interaction, its applied
  recipe and an observed end-to-end delay. Measure the implicated phase only.
- Native reconstruction/welding and exact CSG remain substantial. Earlier CSG
  bodies cannot simply replace reconstructed meshes: Float32 quantization,
  recentering and placement are part of current consumer inputs. Wider retention
  needs separate lifetime and geometry-equivalence work.
- Heavy source attachment reuse and cam-only/spare export trimming remain leads,
  not an active queue. No extra worker pool, cache framework or broad refactor.
- Next distinct objective: [upstream picture-frame decoration](frame-decoration-handoff.md).
  It has a compatibility/feature handoff, not an implementation in this session.

## Exact Terminal commands: two separate commits

The first commit stages the preserved mesh-conversion patch directly into the
index, leaving current working files intact. The second stages the later scope
change and final documentation/evidence. Commands name all intended paths and
push only to `origin` (Max's fork), on the existing integration branch. The
subshell stops if the branch/HEAD changed, the index is already staged, or a step
fails. It does not switch branches, reset work, force-push or rerun sync. If a
partial run stops after a successful commit, inspect Git state before resuming;
do not blindly rerun the whole block.

```bash
(
  set -eu
  cd /Users/max/Desktop/layerling-git
  test "$(git branch --show-current)" = "integration/upstream-20261208T125031571Z"
  test "$(git rev-parse HEAD)" = "59dbbf98843f7bf159fc1b4f9188086db7e6264d"
  git diff --cached --quiet

  git apply --cached --check docs/performance/checkpoints/mesh-conversion-validated-20261208.patch
  git apply --cached docs/performance/checkpoints/mesh-conversion-validated-20261208.patch
  git diff --cached --check
  git commit -m "Reduce mechanical mesh conversion allocations"

  git add -- \
    apps/web/src/lib/planetary/carrierDisplay.ts \
    tests/unit/planetaryScopedSolids.test.ts \
    docs/planetary-status.md \
    docs/layerling-verified-optimization-roadmap.md \
    docs/planetary-scoped-solids-2026-12-08.md \
    docs/frame-decoration-handoff.md \
    docs/mechanical-performance-closeout.md \
    docs/performance/planetary-scoped-solids-20261208.json \
    docs/performance/mechanical-closeout-20261208.json \
    docs/performance/checkpoints/mesh-conversion-validated-20261208.json \
    docs/performance/checkpoints/mesh-conversion-validated-20261208.patch \
    docs/performance/checkpoints/scoped-stationary-solids-20261208.patch
  git diff --cached --check
  git commit -m "Reuse stationary solids during mechanical clearance checks"

  git push -u origin HEAD:integration/upstream-20261208T125031571Z
  git log -2 --oneline
  git status --short
)
```

No commit or push is claimed until these Terminal commands succeed. The original
checkpoint patch and manifest remain unchanged, so the first successful
optimization has an independent recoverable snapshot as well as its intended
separate commit.

## Fresh conversation

Use **NEW CODEX CHAT** for the next feature objective. Paste:

> Continue in /Users/max/Desktop/layerling-git. Read AGENTS.md and
> docs/frame-decoration-handoff.md. Mechanical performance work is concluded;
> preserve both optimizations and do not resume it without a demonstrated need.
> Verify current Git state rather than assuming the Terminal handoff was run.
> Begin a focused compatibility assessment for reusing upstream picture-frame
> moulding profiles and decorative edges in our existing frame systems, then
> recommend the smallest integration. Do not change frame code yet. Use port
> 3003 if needed, leave 3001 alone, and preserve my live workplane.
