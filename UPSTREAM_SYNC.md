# Synchronizing Max's Playground with upstream Layerling

## Current integration: 2026-12-03

- Integration branch: `integration/upstream-20261203T132727`.
- Reviewed and pushed checkpoint: `7fd4bbd2eb4559201d423a3df7a83e3d92755e54`.
- Pushed backup: `backup/pre-upstream-20261203-checkpoint` at that checkpoint.
- Incoming upstream: `0d6c197418c0c135944398940aea9e778c5490b4` (1.191.0).
- Merge base: `1a77182464239287f8854a2ebaba2929f2048c0e` (1.182.1).
- Divergence before integration: 14 local and 346 incoming commits. The prior
  integration's recorded ancestry avoided the earlier content-base repair.
- The existing sync script created the integration branch and started the merge;
  rerere remains enabled, with automatic staging disabled. There were 42
  conflicted paths. Translation conflict blocks were combined only after
  verifying their key sets were disjoint. An identical Brazilian Portuguese
  duplicate introduced by an automatic merge was removed without losing text.
- Max's Playground branding, custom styles, feature gallery and documentation
  remain. Worker task types include both the custom terrain/shadowbox tasks and
  the new mesh-offset, overhang and mold-analysis tasks.
- Persistent sketch constraints, variable dimensions, associative mirror/offset
  references and sketch text coexist with upstream's curve-handle repair,
  dangling-line filtering, small-selection resize and swept-section end size.
  The inspector retains variable bindings with new mixed-value/percent editing.
- Custom SVG lofts retain their boundary-preserving cap triangulation; ordinary
  sections use upstream's new closed-cap implementation. Native lids keep the
  new sloped sliding-lid path and hinge work, with assembly placement preserved
  for the shadowbox. These adapters keep the default native-tool behavior.
- Project serialization retains custom validation, variables, references, frame
  assets and shadowbox recipes, with upstream font repair and text/font coverage.
- 3MF keeps custom registered assemblies and upstream per-colour materials and
  paint ordering. Assembly IDs are allocated after all body/material resources.
- All 38 recorded custom generator/inspector modules match the checkpoint
  byte-for-byte. Existing clip, rail, corner-block, backing, stand and shadowbox
  geometry settings were not retuned for the integration.
- Dependencies now follow the incoming lockfile: brepjs 20.29.0 and occt-wasm
  5.24.1. Installation used a writable temporary npm cache; no cache ownership or
  global permission changes were made. Graphite CSS was regenerated from the
  reconciled stylesheet; guide and runtime/font assets regenerate through build.
- Incoming bit-exact hole-fill/vase fingerprint tests failed on this Mac under
  both Node 22 and Node 26; the hole-fill failure was reproduced with untouched
  upstream sources. Test-only fingerprints now canonicalize signed zero and
  sub-nanometre coordinates. Golden values were independently regenerated using
  the pre-optimization hole filler at 1.182.1 and vase implementation before
  `3419d82c4`; all optimized answers agree. Counts, topology and triangle order
  remain exact; production geometry was not changed to satisfy fingerprints.
- The three custom catalogue entries now explicitly start unlocked and visible,
  matching upstream's compact-shape contract. Registered 3MF assemblies have a
  regression assertion for unique resource IDs with multiple colour groups.
- Baseline before integration: typecheck, all 8,219 tests across 860 files and
  production build passed. Post-integration validation is recorded below.
- Source resolutions are complete; staging, rerere recording, merge commit and
  push remain a final Terminal step because this session cannot write `.git`.

## Previous integration: 2026-11-29

Historical record: completed as merge commit `007ef8b1c65375c1604f76c7bad5b7eb73d62711`. The pending steps below describe that earlier session. Use the December 3 finalization block for the current merge.

- Integration branch: `integration/upstream-nov29`.
- Preserved checkpoint: `506a8dea81653e62ed15ede0d8f2f99577931253`.
- Incoming upstream: `1a77182464239287f8854a2ebaba2929f2048c0e` (1.182.1).
- Actual merge base: `33c6712cc39cdf2a2b687eb6f3dda6938c150a41` (1.166.0).
- The checkpoint already contained an unrecorded import of 1.172.0,
  `2a7fe371a`. Of 329 conflicted paths, 273 were byte-for-byte identical
  between the checkpoint and that release. For those paths, the incoming
  version incorporates only subsequent upstream changes. The remaining 56
  were reconciled with a content three-way comparison against that release;
  17 required manual reconciliation. No history was rewritten.
- This content-base repair was specific to this integration. Do not assume
  a future checkpoint matches a release: verify blob identity before batching.
  Once this merge is committed, Git will know the upstream ancestry, avoiding
  this repeated conflict set on future updates.

## Preserved functionality and reconciled changes

- Max's Playground branding, galleries, themes and custom documentation remain.
- Sketch constraints, offsets, associative mirrors, variables, linked extrudes,
  text and custom loft outlines remain. Upstream's one-shot parallel/square
  tools coexist with persistent constraints. Variable Y positions remain relative
  to the correct plate in upstream's new multi-row layout. Implicit axis snapping does not
  feed constrained drag previews back into the solver; unconstrained sketches
  retain upstream alignment snapping.
- Terrain, geographic data, acrylic/case tools and display-frame generators
  remain. Production clip, socket, corner-block, backing, mounting and stand
  geometry was not changed by this integration. H2D remains the display-frame
  export choice. Existing frame export fixtures now select a bed large enough
  for their parts, rather than failing the printer's size validation.
- Geometry-worker imports, exports, typed transfer, caching, simplification and
  upstream memory improvements remain; terrain is an additional task in that
  same worker, with its existing fallback and cancellation.
- Upstream's chunked 3MF writer and filament ordering retain registered terrain
  assemblies. The closed-mesh vertex identity guard remains, protecting thin
  terrain inlays from accidental welding.
- Version 5 LYL picture assets coexist with frame-content nodes, project
  variables, sketch references and relationship validation. Frame source
  geometry remains in asset nodes, rather than duplicated inline metadata.
- New surface textures and upstream geometry/tools remain.
- Pattern geometry had two independently developed `chamfer` settings. Upstream
  keeps the planar print chamfer; our full-depth relief taper is `wallTaper`.
  Older Playground settings containing our motif fields migrate their original
  `chamfer` into `wallTaper`. The UI exposes both without duplicate field IDs.
- Existing translations are retained. Missing custom-control entries explicitly
  use English fallback text pending translation; unrelated incomplete upstream
  catalogues are not filled out or claimed as newly translated.
- Custom decimal inputs use the existing measurement parser, matching upstream
  decimal-comma/fraction conventions. Smoke-test files use the OS temporary
  directory rather than assuming a Unix path.

## Repeatable workflow

Use Node 22.18 or newer and the repository's installed dependencies.

```sh
node scripts/upstream-sync.mjs report
node scripts/upstream-sync.mjs start upstream/main
```

`start` refuses a dirty tree or an active merge, enables rerere with automatic
staging disabled, fetches upstream, creates dated local backup/integration
branches, and starts a non-fast-forward merge without committing. It does not
push, reset, force-update or blanket-resolve conflicts. Existing checkpoints
must be committed before running it. Push the backup branch explicitly if an
off-machine copy is wanted before integration.

While a merge is active:

```sh
node scripts/upstream-sync.mjs report
```

The report shows both tips, their merge base, divergence, unmerged index paths
and remaining source markers. Give an agent those facts and only the relevant
file diffs/conflict blocks. A clean source file can still be unmerged in the
index until staged; do not redo its resolution just because `git status` says
`UU`.

1. Compare `git diff <base> HEAD -- <path>` with the incoming equivalent.
2. Batch documentation or translation paths only with an explicit content
   justification; keep custom pages and translation entries. Never accept all
   application conflicts from one side.
3. Reconcile workers with both task sets, serialization with migration and asset
   sharing, and exports with assemblies, colours and print orientation intact.
4. Regenerate derived outputs using their generators (`npm run theme:graphite`,
   `npm run guide`, and runtime/font copy scripts through `npm run build`).
   Retain source assets and fixtures; exclude transient output.
5. Run targeted tests first, then the full suite, typecheck and production build.
   Compare failures with the pre-integration checkpoint; fix integration defects
   and update stale assumptions rather than deleting coverage.
6. Inspect the resolved diff. Commit the merge itself so the incoming tip becomes
   part of ancestry and rerere records the conflict resolutions.

```sh
node scripts/upstream-sync.mjs validate
node scripts/upstream-sync.mjs finish
```

Full synchronization validation caps Vitest at two workers to bound concurrent
CAD/WASM memory use; ordinary `npm test` is unchanged. Override when appropriate
with `UPSTREAM_SYNC_TEST_WORKERS=1` (or another integer from 1 to 32).

`finish` validates again, records rerere, stages, checks staged whitespace, and creates the merge commit.
It deliberately stops on any failed check. It does not push or switch back to
another branch. After reviewing the commit:

```sh
git show --stat HEAD
git push -u origin HEAD
```

Keep feature files modular, keep generated changes separate from hand edits,
and make actual merge commits instead of copying upstream trees into a local
commit. These reduce both repeated conflicts and the context an agent needs.

## November 29 restricted-session steps (historical)

Source editing is allowed in this session, but `.git` writes and one protected
instruction directory (`.agents/`) are not. All source conflicts can be resolved
without staging each individually. The protected MCP instruction file is
identical to upstream 1.172 in the checkpoint and should match its resolved
copies in `docs/skills/` and `.claude/`; copying the resolved canonical file is
sufficient. No global sandbox change is needed.

Once validation below is complete, run this block from the repository root to
resolve that protected copy and finish the already-reviewed merge. Stop if any
command fails:

```sh
(
set -e
cp docs/skills/layerling-mcp-skill/SKILL.md .agents/skills/layerling-mcp-skill/SKILL.md
npm test -- tests/unit/layerlingMcpSkillFile.test.ts
git diff --check
git rerere
git add -A
git --no-pager diff --cached --check
git commit -m "Merge Layerling 1.182.1 and preserve Max's Playground features"
git status --short
)
```

Then review and push the integration branch with the commands above. No reset,
force push, rebase or upstream-branch modification is needed.

## November 29 validation record

- Production build (`npm run build`): passed after the final plate-position adapter fix.
- Typecheck (`npm run typecheck`): passed; production build also performed its type check.
- Full unit suite: 851 files passed, 1 failed; 8,068 tests passed, 1 failed.
  The sole failure is `layerlingMcpSkillFile.test.ts`: the protected `.agents`
  copy still contains conflict markers. Both resolved copies were verified
  byte-for-byte against the incoming protected file. The Terminal block above
  fixes that copy and reruns this test before committing.
  Follow-up: the protected copy is now resolved; its consistency test and the
  affected group fixture suite pass (25 tests).
- The final multi-row variable adapter regression and related tests: 23 passed.
- Selected integration suites: 101 tests passed across linked extrudes,
  pattern controls, surface textures, shell grids, sketch text, CAD extrusion
  and lofts. Targeted export, taper migration and constrained drag checks passed.
- Custom terrain, frame, enclosure and constraint implementation modules were
  checked against the checkpoint: their production geometry is unchanged.
- Worktree whitespace check: clean. Restage the fixture EOF cleanup and BREP
  attribute rule before checking the index.
- Synchronization script syntax and read-only report: passed.
- No staging, merge commit or push was performed in this restricted session.
  The user staged all resolutions; zero unmerged index paths remain. The merge
  commit is still pending. OCCT BREP fixtures retain their generated spacing
  through a `.gitattributes` whitespace exemption.


## December 3 validation and finalization

Validation completed successfully with `node scripts/upstream-sync.mjs validate`:

- Typecheck: passed.
- Full unit suite: **989 files, 9,279 tests passed**, with two workers.
- Production build: passed, including runtime/font copies and **442 guide pages**.
- Graphite stylesheet regeneration: passed.
- Source whitespace and conflict-marker checks: clean.
- Custom-source preservation: all 38 recorded modules match the pushed checkpoint.
- The first full pass exposed the catalogue contract and platform-sensitive
  fingerprint issues described above. After fixing them, a subsequent run had
  three wall-clock timeouts; all 38 tests in those files passed on an isolated
  rerun. The final complete two-worker validation had no failures or timeouts.
- No temporary files or untracked build output remain in the repository.
- The final Terminal run repeated validation successfully and recorded rerere.
  Its staged-whitespace gate caught one upstream extra blank line at the end of
  `tests/unit/ag7LayerCheck.test.ts`; the source EOF has been normalized. Restage
  that file and this record, then recheck staged whitespace before committing.
  No executable test content changed, so the validated results remain applicable.
- Git still lists 42 unmerged index paths because this session cannot stage;
  their source contents are resolved. The merge commit and integration-branch
  push are pending the Terminal block below. Checkpoint and dated backup pushes
  were verified on origin before resolving the merge.

Run from the repository root:

```sh
(
set -e
cd /Users/max/Desktop/layerling-git
node scripts/upstream-sync.mjs finish
git --no-pager show --no-patch --oneline HEAD
git push -u origin HEAD
git status --short
)
```

`finish` repeats the complete validation, records rerere, stages the resolved
files and creates the actual merge commit. The source files can be resolved
while the index still lists `UU`; that does not mean their content needs resolving
again. This branch is not promoted to another branch automatically.
