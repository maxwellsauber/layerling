# layerling-git

Max's Layerling fork. Preserve existing tracked/untracked work and the user's
live design. Current source and user instructions take precedence over notes.

## Reuse accumulated knowledge; do not add ceremony

- Use [development-map.md](docs/development-map.md) for known components and entry
  points; load [ui-ux-guidelines.md](docs/ui-ux-guidelines.md) only when relevant.
  Feature notes linked there own current recipes, limitations and unfinished work.
- Scale discovery, planning and checks to the task. Small known changes do not
  need a UX audit, a written plan, broad searches or another history review.
- Reuse native UI, geometry, workers, history, persistence and exports. Keep the
  user's explicit Update action pinned to its panel bottom where applicable.
- Check the changed behavior and stop once acceptance criteria pass. Broaden only
  for a new risk, change or failure. Docs-only edits need docs checks, not app tests.
- Update existing guidance only for meaningful reusable lessons or recurring
  preferences; replace stale entries rather than duplicate them. Isolated facts
  belong in feature notes. Guidelines are helpful defaults, not approval gates.
- Do not alter the live workplane as a test fixture or run synchronization,
  commits or pushes without task authorization. For authorized sync work, use
  [UPSTREAM_SYNC.md](UPSTREAM_SYNC.md).

- During upgrades, retain completed validation evidence. Confirm suspected stale
  tests against the checkpoint and documented intent; change expectations only
  with authorization. Use the sync workflow's filtered recovery and incremental
  reports, and keep runtime baselines separate from performance optimization.
