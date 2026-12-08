# Upstream synchronization

Routine instruction: **“Run our upstream-sync workflow; resume any existing run,
reuse verified validation receipts, preserve Max’s Playground and push the result.”**

From the repository root, in Terminal:

```sh
node scripts/upstream-sync.mjs run
```

`run [upstream/main]` checkpoints current work, pushes the original branch and a
backup, fetches upstream once, pins its immutable commit/version, creates an
integration branch, merges, validates, commits and pushes. It verifies merge
parents, target ancestry, destination, remote/local agreement and a clean tree.
It stops on unfamiliar conflicts or failures. It never resets or force-pushes.
After dependency/runtime updates, restart any already-running dev server and reload
the editor before testing. Next reads the OCCT runtime version at startup; a stale
server can request a removed runtime and make valid SVGs fall back to meshes.

Review your pending files before starting: legitimate untracked files are included
in the checkpoint; obvious credential filenames stop automatic checkpointing.

## Resume and finalize

- `node scripts/upstream-sync.mjs resume`: continue the saved target and stages;
  never fetch a newer release during an active run.
- `node scripts/upstream-sync.mjs report`: compact status and log locations.
- `node scripts/upstream-sync.mjs validate`: sanity checks and missing/stale
  validation stages only. Can adopt an existing in-progress merge.
- `node scripts/upstream-sync.mjs finish`: verify evidence, record rerere, stage,
  commit, push and verify. **Never runs application validation.** Missing, failed,
  incomplete or stale evidence blocks finalization.
- `node scripts/upstream-sync.mjs permissions`: harmless Git metadata write probe.

Git metadata is read-only in the current Codex sandbox (verified December 3).
Do not change sandbox protections. Run the consolidated `run` command in Terminal;
if work is already in progress, use `resume`. Codex can edit conflicts and run
`validate`; Terminal `resume` reuses matching validation and completes Git work.
No separate commit/push command sequence is needed.

## Validation evidence

Ignored `.upstream-sync/` contains persistent state, receipts, logs, local rerere
backup, upstream baseline cache and `summary.json`. Preserve this directory when
moving an interrupted workspace. Receipts record source hashes, staged/unstaged
audit data, checkpoint/target/ancestry context, dependency lock and installed
package/runtime hashes, Node/npm/platform/configuration, commands, worker count,
stage status/exit codes, logs and generated artifact hashes.

Staging identical content does not invalidate validation. Expected generated files
are output evidence, not source inputs; normal build output cannot invalidate its
own receipt. Missing or changed artifacts invalidate the build stage. Source,
policy, dependencies or environment changes conservatively invalidate applicable
validation evidence. Documentation-only edits to this file do not rerun the app.
Receipts are local trusted execution records, not cryptographically signed claims.
Old console logs alone cannot be converted to a passing receipt.

Sanity checks run first, including staged **and** unstaged whitespace, markers and
protected-module hashes. Then typecheck, the existing catalogue/export regression
tests, full tests and the production build run sequentially. Full validation uses
**two workers**; configure with `UPSTREAM_SYNC_TEST_WORKERS=1` (allowed range 1–32).
Detailed output stays in log files. The command timeout defaults to two hours and
can be changed with `UPSTREAM_SYNC_COMMAND_TIMEOUT_MS`.

A completed run failing only individual test timeouts retries just those files
with one worker and verifies every failed test passed. Incomplete reports, skipped
or unfinished tests, process failures and unsuccessful retries cannot pass.
Unchanged failed stages stop on resume instead of repeatedly rerunning. After
investigation, `retry-stage tests` (or typecheck/targeted/build) clears that stage’s
evidence and requires a fresh successful execution; it does not bypass validation.

## Conflicts and custom functionality

Git rerere is enabled, with automatic staging disabled. Known resolutions still
pass markers, protected-module checks and validation before acceptance. Novel
conflicts require review. Finalization runs `git rerere` **before** staging so
resolutions are recorded even when the Git work happens in Terminal. Git’s cache
survives sessions in this checkout; `.upstream-sync/rerere` is a local backup tied
to the origin URL. A new clone does not obtain it automatically. Copy only trusted
state/cache when moving environments; never blindly accept changed semantics.

`scripts/upstream-sync.protection.json` is the single protection inventory.
Standalone custom generators/inspectors/constraints/variables/variants are hashed
against the starting checkpoint. Shared integration points may change but cannot
silently disappear. To acknowledge a deliberately reviewed custom-file edit:

```sh
node scripts/upstream-sync.mjs accept path/to/file 'Reason for this reviewed change'
```

Acceptance binds that exact content hash; later changes stop again. Deleted
protected modules cannot be accepted this way. Existing `ag9Catalog`, `nameTag`
and `threemfExport` tests protect catalogue/assembly compatibility, including the
three custom generators’ explicit `locked: false` / `hidden: false` defaults.
Add mappings to this inventory when introducing new standalone fork modules.

## Investigating failures

```sh
node scripts/upstream-sync.mjs targeted tests/unit/failing.test.ts
node scripts/upstream-sync.mjs baseline tests/unit/failing.test.ts
```

`baseline` archives the pinned upstream into a temporary directory, installs that
commit’s lockfile independently and runs **only** the specified tests with one
worker. Complete results are cached against the commit, environment and test list.
Compare failing assertions explicitly; inherited failures are reported, never
silently waived. Baseline dependencies may require network access. Temporary
baseline directories are retained for inspection; remove them manually when done.

Do not change goldens just to pass or broadly relax tolerances. The successful
1.191.0 integration already resolved Mac floating-point fingerprint differences:
hole-fill fingerprints canonicalize signed zero/sub-nanometre values with
independent old-implementation goldens; vase coordinates use 1e-8 mm precision.
Counts, indices, triangle order and topology remain exact. Production geometry was
not changed. Consult Git history for the full investigation rather than repeating
it. Three resource-related timeouts passed in isolation and in the two-worker run.

## Recovery and measurements

State is saved around commands. Resume rechecks branch, source, target and receipt
inputs. Interrupted stages rerun; completed matching stages do not. Live-process
locks prevent concurrent syncs; dead same-host locks recover automatically.
Different-host locks require inspection. Never delete state, reset a merge or
remove retained changes without reviewing them. A crash after Git commits but
before state saves is recoverable only when exact expected parents and commit
subject match; otherwise stop and inspect.

`summary.json` records version/commit, elapsed time, automatic/unfamiliar conflict
counts, full/targeted/build executions, reused stages, timeouts, Terminal handoffs,
result and logs. It does not estimate tokens or Codex allowance.

Tooling-only verification (temporary local Git repositories, no real upstream):

```sh
node --test tests/maintenance/upstream-sync.test.mjs
```

Baseline: merge `61f1ca890bca47c6e44a0577719dd9d2cad35b99` integrated Layerling
1.191.0 at `0d6c197418c0c135944398940aea9e778c5490b4`; checkpoint
`7fd4bbd2eb4559201d423a3df7a83e3d92755e54`. All 9,279 tests/989 files,
typechecking and production build passed before these maintenance changes.
No additional upstream synchronization or full application validation was needed
to implement this workflow.

Maintenance verification: 12 temporary-repository tooling tests passed (about
35 seconds); syntax and whitespace checks passed. No application tests or build
were run. Dedicated tests for known-rerere replay and upstream-baseline cache
reuse remain follow-up coverage; unfamiliar conflict/resolution recording,
receipt reuse/invalidation, timeouts, interruption and push recovery are covered.

## Lessons from the 1.195.0 upgrade

- Test commands now write incremental `.progress.jsonl` events beside final JSON
  reports and per-file progress lines in their command log. Read the last event
  for completed counts/elapsed time; silence from the final JSON reporter alone
  is not a hang. Check worker activity only when progress is genuinely suspect.
- Complete targeted coverage is reused by the standard full validation stage:
  already-validated unit files are excluded from its remaining run. Their evidence
  stays attached to the targeted receipt. Source/runtime changes invalidate reuse.
- For confirmed, authorized obsolete expectations, change only expected literals,
  then run `node scripts/upstream-sync.mjs repair-expectations`. It compares inputs
  and the environment against the failed receipt, recovers original tests from
  the checkpoint with hash verification, rejects fixture/logic/production edits,
  reruns exactly the failed names in their files and records both reports. Then
  `validate` continues with the retained passes and remaining suite/build. A retry
  failure, missing/ambiguous test, incomplete report or runtime change blocks reuse.
- Do not waive pre-existing failures or alter production behavior to make tests
  green. Check checkpoint code and continuation notes first. Obtain authorization
  for stale expectation corrections; investigate upstream-specific failures against
  the pinned target. A passed code-path check is not a physical-print guarantee.
- Record dependency/runtime baselines (this upgrade: OCCT 5.24.1 → 5.26.0,
  brepjs 20.29 → 20.31) before assessing performance. Restart the dev server after
  runtime installation; it captures OCCT paths at startup. Preserve the live scene.
  Animation optimization and before/after performance measurement are separate work.
- If the sandbox cannot write the normal npm cache, use a writable cache such as
  `npm_config_cache=/tmp/layerling-upstream-npm-cache` with the same sync command;
  do not change system ownership or weaken sandbox protections.

Recovery permits reviewed changes to the sync tooling and these guidance files,
not arbitrary application/configuration changes. The tooling itself receives
focused maintenance checks. Finalization still requires passing comprehensive
coverage, typecheck and build evidence, and never bypasses Git permissions.

Upgrade timing reference on Max's machine (two workers, OCCT 5.26.0): initial
targeted unit batch 354 tests / 723.9 s; remaining unit suite 9,997 tests /
608.3 s. These are observed wall times, not timeouts or performance promises.
Use incremental completed-test counts before suspecting a slow native-geometry
worker. The unit Vitest configuration does not collect `.e2e.ts` files: run
relevant E2E files explicitly with `npm run test:e2e`; preserve that separate
report. A production integration fix invalidates conservative source receipts;
filtered expectation recovery must never be used to conceal that change.

## Current handoff: 1.195.0 integration (December 8)

- Checkout: `/Users/max/Desktop/layerling-git`, branch
  `integration/upstream-20261208T125031571Z`. Upstream pinned to
  `f946374c15ca743736f649f6b52769ad655892fb` (v1.195.0); checkpoint
  `4c4c4a94669533f384a7bd1376c6e78ccb8bf207`. The pre-upgrade backup branch
  `backup/pre-upstream-20261208T125031571Z` was pushed before integration.
- Installed/runtime baseline: Layerling 1.195.0, OCCT 5.26.0, brepjs 20.31.0.
  Resolved 32 unfamiliar merge conflicts while retaining custom tools, variables,
  constraints, generators, workers and mechanical export assembly grouping.
  Custom inspectors use native lazyPanel behind synchronous shape guards, so
  ordinary inspectors remain immediate. Shared patties fitting respects the
  actual alternation mode; custom terrain resources retain compact history.
- Final validation: typecheck and 354 targeted tests reused verified receipts;
  remaining 9,997 unit tests passed (429 s), excluding the 36 targeted files.
  Production build and required artifact verification passed. Separate export/
  mirror E2E checks passed 11 tests; sync maintenance checks passed 16 tests.
  The interrupted earlier run had no final report and was not claimed as passed.
  Exact paths/hashes/status are in `.upstream-sync/receipt.json`; detailed conflict
  and recovery evidence is in `.upstream-sync/resolution-notes.md` and `logs/`.
- Three authorized stale expected literals were corrected: two gap expectations
  .16→.15 and forest scenery base→backdrop. Exact three-test recovery preserved
  351 original passes. The separately authorized mirror diagnostic uses the
  existing translated selection message. No tests were weakened.
- Development server: **port 3003**. HTTP 200 and the existing Chrome home page
  displaying v1.195.0 were verified without opening or altering a design. Leave
  port 3001 alone. No live workplane regeneration or animation optimization.
- Git metadata is read-only in this Codex sandbox. Integration is validated but
  commit/push require Terminal: `LANG=C.UTF-8 node scripts/upstream-sync.mjs finish`. This
  records rerere, commits, pushes and verifies without rerunning validation.
  After it returns, inspect `summary.json` for `result: done` and the commit ID;
  do not describe commit/push as completed until those checks succeed.
- Feature context remains in `docs/development-map.md`, `docs/planetary-status.md`,
  `docs/planetary-roadmap.md`, `docs/sketch-symmetry-status.md` and
  `docs/svg-shadowbox.md`. Physical-fit/manufacturing limitations and remaining
  feature work remain there; this upgrade makes no new print-performance claims.

Fresh-session instruction: Read AGENTS.md, this current handoff and
`.upstream-sync/summary.json`; verify final Git state before claiming the upgrade
finished. Use port 3003, preserve the live workplane, and consult only the relevant
feature notes for the next user-requested task. Reuse valid receipts; do not run
another upstream fetch, broad audit or feature batch merely to recover context.

Terminal handoff locale: validation used `LANG=C.UTF-8`; interactive Terminal
used `en_US.UTF-8`. This sole environment difference correctly invalidated all
receipt keys. Set `LANG=C.UTF-8` for the finish command only to match the verified
environment, without editing receipts or weakening checks. No retesting is needed
when source, dependencies and all other recorded inputs still match.
