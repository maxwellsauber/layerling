# Layerling UI/UX guidelines

Living defaults for this fork, reviewed December 5, 2026. Load only relevant
guidance when useful; use the [development map](development-map.md) to find
implementations. These are guidelines, not a new design system or an approval
process. Explicit task instructions override defaults. Improve a pattern when
there is a concrete reason; explain the tradeoff and update this document if the
lesson generalizes.

## Design decisions

| Guideline / basis | Preferred approach | Why | Existing reference | Exceptions / limits |
| --- | --- | --- | --- | --- |
| Native integration — recurring | Use the existing inspector frame, controls, theme and editor lifecycle before creating a new visual treatment. Compare with a neighboring native tool, not only another new generator. | A tidy feature can still feel like a separate application; repeated custom skins cause corrective rewrites. | [Panels and controls](development-map.md#panels-and-controls): Face tool, frame/shadowbox inspectors and mechanism controls. | A genuinely different interaction may need a new component. Reuse the surrounding shell and tokens; introduce only the missing behavior. |
| Task-based organization — recurring | Start with useful basics; group advanced fields by the user's task. Show motor, bearing, connector or source settings only when relevant. Open the main task rather than burying it in closed accordions. | Large undifferentiated stacks and irrelevant disabled controls hide the next action. | Cranky task tabs, source-first Artwork, Print layout/export; conditional controls in Display Frame and Shadowbox. | Small tools may need one section, not tabs. Five tabs and their current names are feature decisions, not a universal template. Keep necessary error/recovery information visible. |
| Persistent update action — explicit current requirement, also supported by native precedent | When a tool has an explicit Update/Apply action, keep that primary commit action at the bottom of its active panel, outside the scrolling body. Make its target and pending/busy/error state clear. | Users should not hunt through settings to apply them or lose the action when a panel is long or moved low. | `MechanismUpdateFooter`; native `MovableToolPanel` footer/kept-height behavior. | Local actions such as Add attachment belong beside their inputs. An automatically updating tool need not gain an Apply button merely for consistency. |
| Update policy — contextual preference | Prefer automatic updates for inexpensive, valid, reversible edits when they make iteration easier. For expensive/coordinated rebuilds or deliberate transactions, use explicit Update with draft retention and meaningful status. Preserve the established tool behavior unless changing it intentionally. | Max has requested both live frame updates and deliberate mechanical updates. Neither “always auto” nor “always Apply” describes the preference. | Display Frame's debounced updates; Shadowbox's update-on-change option; mechanical inspectors' explicit commit. | Auto mode needs cancellation/stale-result protection and should preserve the last good geometry. Explicit mode must account for blur-committed numeric fields and avoid inert first clicks. Do not add an auto-update toggle to every tool by default. |
| Hierarchy, spacing and alignment — recurring / engineering | Reuse native button, field, selected-state and help treatments. Keep numeric values compact; let long source names/options use a full row. Remove redundant headings and competing primary actions. Put detailed explanations in contextual help. | Scanability and clear actions matter more than a separate feature-specific visual identity. | Shared `TerrainFields`, native quick actions/tabs/footer; latest mechanism refinement. | Keep consequential limitations, units and actionable errors visible. Do not shrink text or hide errors just to shorten the panel. Check light/dark/Graphite and narrow panels. |
| Useful defaults — recurring, values feature-specific | Start with a workable, simple configuration and a clear empty state. Use print feedback to inform the relevant model defaults, not scattered UI constants. Preserve existing saved settings when defaults evolve. | Users want to make and tweak a working object without choosing every parameter first. | Model defaults, manufacturing profiles, versioned serialization; source chooser empty state. | Printer/material/hardware fit is contextual. Planetary flank values, coarse screw choices, support style and Z distance are not global defaults for unrelated tools. See feature notes for exact recipes and evidence. |
| Names and feedback — engineering, reinforced by reported confusion | Use recognizable tasks and physical component names. State what changes, what stays fixed, and whether a value/view is proposed or applied. Give a direct route from a generated child back to its owning assembly. | Standard shape options on a generated child do not explain where the generator settings went. A renamed number alone does not show an axial design change. | Assembly return context; axial comparison/see-inside views; native status/help and motion guides. | A coordinated child must not receive a misleading independent generator. Detached geometry without recipe metadata cannot automatically recover its controls. |
| Preview and geometry ownership — recurring | Keep visual inspection distinct from production geometry. Retain unrelated objects, IDs, placement, source links and history. Regenerate only the intended owning object; make detach and replacement effects explicit. An action on selected gears upgrades those gears; a separate copy must be named as a copy or example. | “Don't break my workspace” recurs; examples, previews and rebuilds must not unexpectedly replace the user's work. | [State and lifecycle](development-map.md#state-and-lifecycle); motion store, placement helpers, bundle Done and example insertion. | A user-authorized edit may intentionally alter the scene. Explicit regeneration can replace manual generated-part edits; say so. Viewport isolation is not evidence that exported geometry is correct. |
| Manufacturing workflow — recurring | Use native geometry/export paths, distinguish assembled and print layouts, ground/arrange independent accessories appropriately, and keep truly registered mechanisms together. Make manual slicer setup explicit. | A visually convincing assembly is not necessarily an arrangeable, supported or editable print package. | [Geometry and manufacturing](development-map.md#geometry-and-manufacturing); Shadowbox manufacturing exports and Cranky print-copy export. | Export formats carry different metadata; verify the actual artifact. Do not claim a valid slicer process profile from a geometry-only 3MF or measured free play from sampled intersections. |
| Feature progress and reuse — recurring | Favor working, reusable capabilities and bounded validation over elaborate one-off calibration workflows or broad refactors. Extend existing geometry/data patterns before inventing a new framework. | Repeated discovery and polishing of test artifacts consume development time without advancing the intended object. | [Lessons and constraints](development-map.md#lessons-and-constraints); shared lid, thread, easel, gear and worker implementations. | Targeted specimens, real-kernel regressions and broader tests remain appropriate when they resolve actual uncertainty. Reuse should not force a component beyond its semantics. |

## Evidence and interpretation

- **Direct conversation, December 3–5:** repeated requests for quick visible
  features, fewer/uncluttered controls, actual buttons, native integration,
  preserving the workplane, inserting examples into the design, and practical
  exports. December 5 explicitly requires a bottom-affixed Update action and
  comparison with the overall Layerling experience.
- **Different update contexts:** earlier frame requests asked for update on
  change; the current mechanical UX explicitly retains Update. Display Frame
  and Shadowbox implementations corroborate that alternatives already coexist.
- **Repository continuation notes:** [planetary status](planetary-status.md)
  records controls, print feedback, export limitations and the two UX passes;
  [shadowbox notes](svg-shadowbox.md) record native integration, retained fit
  datums and production exports; [symmetry notes](sketch-symmetry-status.md)
  record reuse and a separate tessellation defect. These are implementation
  evidence, not complete transcripts of all earlier requests.
- **Git precedent, not attributed to Max:** `8c7b12004` keeps native tool buttons
  visible when panels move low; `e55f61e6d`, `b8eab2975`, `25272d26c` and
  `1dcc67352` show associative offsets, linked symmetry, retained modifiers,
  constraint names and presets. They support the architecture, not invented
  user quotations.
- **Scoped decisions:** Sasquatch decoration, a particular crank arrangement,
  a 0.16 mm nominal flank default, Tree supports/0.30 mm top Z, and a cartridge
  test layout belong to their feature/print context. The later report that a
  thinner print felt loose is not a measured clearance or permission to tighten
  every default. Exact current values and uncertainty stay in feature notes.

## Keep this lightweight

This is accumulated knowledge, not an additional workflow. For a small known
change, use the mapped component directly; no comprehensive audit, formal plan
or historical review is needed. For unfamiliar/substantial UI, consult the few
relevant entries and compare the affected native interaction. Scale verification
to acceptance criteria and stop after they pass; repeat only for new changes,
failures or unresolved risk.

Update an existing entry only when new knowledge meaningfully transfers or
feedback recurs. Keep isolated fixes/recipes in feature notes. Do not re-review
historical conversations already consolidated here. There is no mandatory
proposal, audit, checklist report or separate standards-maintenance task.
