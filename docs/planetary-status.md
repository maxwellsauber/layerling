# Planetary Gear System — December 5 continuation

Specification: [planetary-roadmap.md](planetary-roadmap.md). This is a working,
exportable milestone, **not completion of that entire specification**.

## December 7 — replaceable D columns and ten-feature Afterparty batch

Columns now detach from a **separate bolted mounting flange**. Each has a 10 mm
D locating peg (2.2 mm insertion; 0.25 mm radial socket allowance), a broad shoulder,
two tangential M4 × 7.6 foot screws and gussets. The existing M4 × 10 deck screws
remain. The flange uses one recessed native M3 × 5.2 screw per column, with a
continuous narrow seating skirt; these are printed threads, not a commercial metric
hardware guarantee. All pieces have independent print roles and assembly steps.
Concentric **inner-ring** cages raise the flange 24 mm on a separate mounting drum
to clear outer planet sockets/figures; the normal outer-ring showcase stays open.
This changes the full cage interface and requires a coordinated rebuild/reprint.

Concentric cage gear clusters now print inverted on their shared original top
faces. Planet ornament keys become **separate screw-in M4 × 6 posts** with the same
8 mm keyed socket/cross-screw interface. Fit them after printing; a post must be
clocked to its cap's cross screw before that screw is installed. No gear shortening,
scaling or permanently supported gear pedestals. Columns, flange and posts export
inverted separately. Other accessories still need slicer review; this does not
certify a whole support-free kit or printed fastener strength.

The next ten bounded features are implemented:

1. **Slow rise / quick return** face cam (70/30 timing).
2. **Triple bounce** face cam (three strokes per selected ring turn).
3. **Cycloidal rise / dwell / fall** face cam (zero endpoint acceleration on ramps).
4. **Heartbeat** face cam (a full pulse followed by a smaller pulse).
5. **Displacement curve** in Drive, using the exact groove/preview law.
6. **Crank position scrubber** in Motion, preserving accumulated input turns.
7. **±15° input jog buttons**, pausing playback without CAD regeneration.
8. **Choreography recipes** in Drive (Woodland wave, Sasquatch rave, Double take,
   Slow reveal), setting physical cam and twin rocker timing while retaining scenery,
   phase, selected ring and fit. Update stays pinned.
9. **Replacement-part 3MF export** in Print: columns/flange/fasteners, waving arms,
   grip, or removable ornaments/posts; uses the applied recipe and a worker print copy.
10. **Six-face-cam assortment 3MF**, built in the native worker without regenerating
    six entire shows. All have 8 mm stroke / 0° index and share the face-cam interface.

Quick-return, triple-bounce and heartbeat are limited to 4–8 mm stroke. Other
profiles retain 4–16 mm. All face profiles share the existing deck/raised follower;
eccentric versus face families still need matching deck, guide and carriage.
Different routines are alternatives, not simultaneously driven independent cams.
Curve previews are displacement, not pressure-angle, friction or load predictions.
Collection parts are independent and may need rearranging across plates; no printer,
layer height, seam or slicer process profile is embedded or changed.

**Print → Example gallery → Insert Sasquatch Afterparty · full show** creates a
fresh 100/160 mm concentric show with under-base hand input, outer-ring D-column
cage, heartbeat cam, opposed articulated hands, both dancer sets, stationary center
tree and scenic woodland backdrop. Sources remain separately editable. This inserts
beside existing work rather than silently replacing it. The other ten-feature
choices remain available in its native inspector.

Validation: both cage ring choices passed assembled geometry, 13 distributed motion
poses, common gear print floor, independent columns/3MF counts. Nine choreography
checks passed, including six connected grounded cams and a 6 mm follower at 19
positions in each groove. The full Afterparty passed nine assembled poses, .lyl
roundtrip, twelve separate posts and all four replacement exports; isolated post
fit passed too. Existing inspector suite: 39 passed, one new fixture corrected,
then both new control cases passed (40 distinct cases total). Typecheck and diff
whitespace check passed. Source snapshots/placement remain native; no new engine,
process preset, sync, commit or push. Physical print fit, thread life, torque and
continuous swept clearance remain unverified. Random-seam print feedback is pending.

**Live result:** inserted once through the native Print gallery into **Crank job
12/5 on port 3001**. Root count 1 → 4: the original forest is unchanged, plus the
new Afterparty assembly and its two editable artwork sources. Selected the new
show alone, observed **Up to date**, centered it and started **Run crank**. Both
articulated hands, both concentric dancer sets, the tree/backdrop and under-base
hand drive were observed. Drive shows Outer ring, Heartbeat, 8 mm stroke, opposed
dancers and the displacement curve. Left it selected/running in the Drive tab.
Objects/Variables panels were closed. No existing objects were deleted or rebuilt.

## December 7 — concentric show, ring selection, profiled cams and assembly guide

Completed all five requested integrations. **Drive → Drive input → Set up full
Sasquatch show** prepares the selected recipe; the pinned **Update assembly**
applies it in place. The preset uses 100/160 mm concentric stages, an under-base
hand input, an outer-ring cage at 80 mm rise, an 8 mm-stroke rise/pause/fall/pause
face cam and two opposed waving figures. Existing fit settings and artwork copies
are reused. It does not insert a second example or change printer profiles.

**Upper stage drive ring** selects inner/outer on concentric builds. The actual
cage/pillar/deck geometry belongs to that ring, and its real gear ratio drives
preview and inspection. The control shows signed stage RPM and crank turns per
stage turn. To avoid the rotating outer cage striking the former upper pinion,
concentric cage builds mirror the intermediate ring's native drive flange below
the gear plane and move its matching pinion there. The whole mechanism rises by
the exact lower-drive clearance; upper support/hand datums remain consistent.
Original concentric builds without an upper story keep their previous geometry.
This is a complete coordinated reprint, not an interchangeable cage-only upgrade.

**Cam motion profile** adds Rise/pause/fall/pause and Double bounce alongside Smooth
eccentric. These are real 84 mm grooved face cams: the sampled polar displacement
curve receives constant-normal-width offsets, and both groove walls drive the
matching 6 mm carriage pin. The two pause intervals are quarter turns; the double
profile has two sinusoidal reciprocations per stage turn. This is a sliding pin,
not a rolling bearing follower; friction, pressure angle/load capacity and wear
need physical testing. Stroke still spans 4–16 mm and phase is six-position indexed.

Face cams use a flat-bottomed puck, wider recessed deck pocket and raised/open-end
follower guide. Changing between eccentric and face families requires the matched
**deck, guide and carriage**. Within a family the keyed cam can be swapped alone.
Face cams omit the eccentric journal cap and park the upper rotating badge for
clearance, retaining its recipe. On small stages, pillar/screw radius moves outward
to clear the larger puck. Cam-only export names include the motion family.

The existing **Artwork** source picker now includes **Stationary backdrop** and
**Second articulated figure**, alongside fixed center/base, both ring/planet sets,
rotating deck and guided output. Backdrop placements are local to the actual rear
frame, so concentric sizing no longer strands scenery at the former inner radius.
Known unedited legacy forest scenery positions migrate to this target; custom
base attachments retain their coordinates. The second figure can have its own
linked source; without one it reuses the first. Broken links can explicitly use
**Use saved artwork for missing sources**, preserving snapshots and detaching only
unresolved sources. There is no silent deletion or automatic detachment.

**Motion → Assembly guide** provides seven step choices (with under-base drive),
previous/next, matching fastener instructions and Complete mechanism restoration.
It pauses playback, separates upper physical parts and dims unrelated parts using
cloned viewport materials. Production geometry, source shapes and export placement
stay immutable. Print-kit instructions also include the same step descriptions.

Reuse: `sideDriveStoryMeasures`/`upperStoryAngle` share selected-ring datums and
kinematics; `camDisplacement` shares physical groove/preview pose; the original
worker, source picker, history, ID retention, .lyl and 3MF paths remain authoritative.
`sideDriveAssembly.ts` owns the step/fastener reference. `kineticShowcase.ts` is a
recipe preset for the selected object, not an import pipeline.

Validation: both concentric cage ring choices passed native geometry and distributed
motion checks; both face profiles passed matching-follower checks; a combined show
passed 21 sampled poses, .lyl roundtrip, immutable source and preview, reversible
assembly fading/explosion, grounded independent print parts and 3MF quantities.
Typecheck passed. These five tests do not certify continuous clearance or physical
fit, hand comfort, screw strength, printed friction or durability.

**Live result:** the existing forest in **Crank job 12/5 on port 3001** was upgraded
through its native panel and observed **Up to date**. The design had one root object;
it was replaced in place. Deleted source objects had left broken links, so the
explicit saved-artwork repair was used before regeneration. Both concentric stages,
the broad outer cage, pause cam and opposed hands were observed running. The cam
assembly step was visually checked, then Complete mechanism and playback restored.
No synchronization, commit or push. Random-seam print results remain pending.

## December 7 — under-base forest transmission and twin articulated dancers

**Drive → Crank and guard → Crank arrangement** now selects Direct side drive or
Under-base gear train. The latter adds four equal module-1.2, 20-tooth spur meshes
with three idlers, extending the hand axis 96 mm from the original side shaft.
Input speed/direction at that shaft remain 1:1; the original external pinion then
drives the forest ring. The stationary sun/tree, lower dancers, cage and cam remain
on the same recipe. All upper datums rise together by 22 mm. This is an adaptation
of the carrier's outside-input arrangement, not a switch to a sun-driven carrier.

The lower wheel is a **separate D-keyed part and native M4 × 10 cross screw**, so
it can be installed before lowering the side shaft through the original base.
The outboard shaft has lower/upper journal support, separate upper support and
screws, and reuses the native crank/nut/free grip. Use at least an 8 mm input journal
(printed/608 presets); no motor version of this extension is claimed. Complete
chassis/drive reprint required. The wider chassis may need a larger bed or careful
orientation; never scale the kit to fit.

**Drive → Upper story → Articulated waving hand → Second dancer timing** offers
one dancer, two together, or two opposed. A shared carriage drives two physical
slotted rockers; changing the second drive pin/slot from below to above its pivot
reverses its wave. This is a two-position timing choice, not arbitrary independently
adjustable phase. Both figures reuse the linked guided-dancer artwork. The upper
orbiting badge is parked with twins to clear the second figure; its recipe is
retained and restored with one dancer. The center tree, six lower dancers, backdrop
and cage stay. Reprint the matched carriage and second rocker for timing changes.

Reuse entry points: `sideDriveTransmission.ts` adds the transfer using native
involute gears and printable fasteners; `wavingArm.ts::secondWavingArm` extends the
existing guide/carriage. Preview, sampled inspection, integrity, native .lyl and
print export share their semantic roles. Under-base idlers alternate rotation;
the first/fifth wheels turn together. The second shoulder preview follows the same
opposition law as its actual pin. Both arm/cap sets export flat and independent.
Native pinned Update is unchanged. Archive parts/instructions describe the new
assembly order. Existing assemblies keep direct input and one dancer until edited.

Validation: five focused cases passed across targeted runs: direct twin timing in
both modes; bare and full-forest keyed under-base drives; and a combined maximum
stroke/120° cam/opposed-twin assembly covering distributed pose checks, immutable
preview, opposite idler/rocker directions, .lyl roundtrip, independent grounded
print parts and 3MF quantities. Typecheck and diff whitespace checks passed.
Physical fit, torque, friction, fastener strength and durability remain unverified.
Sampled interference tests do not certify continuous clearance or hand comfort.

Live UI access was interrupted by simultaneous Chrome interaction; no under-base
or twin configuration was applied to the user's existing workplane this turn.
Select those two controls and use the pinned Update to upgrade it. No duplicate
example, upstream synchronization, commit or push was performed.

**Print feedback recorded:** Max reported a recurring tight spot around 1¼ crank
turns, also felt while turning the planetary assembly alone. Aligned seam markers
were visible in slicer screenshots. An otherwise-identical random-seam print was
sent to the printer; results are pending. Seam buildup is a hypothesis, not proof
that geometry is correct, and no tolerance change was made on this evidence.

## December 7 — live forest update follow-up

Native Update on port 3001 enabled the indexed 12 mm cam and waving hand on the
existing forest (21 → 23 root components; design count remained 18). Its existing
clicker exposed a lost contact-track marker when rebuilding the cage, causing a
false incomplete-kit status and disabled playback. The cage now retains that
marker on both the ring leaf (bounded designed-contact checking) and ring group
(structural completeness). A focused clicker + cam + waving-hand regression passed.
The corrected final rebuild could not be applied after browser control timed out
and simultaneous app changes resumed. The live shape has wave/cam settings and
new geometry, but still needs native Update with this compatibility fix before
claiming a complete/playing assembly. Other design objects were preserved.

## December 7 — interchangeable cams and articulated waving hand

Completed the next feature batch in code. **Drive → Upper story and dancing
mechanism → Interchangeable indexed cam cartridge** enables a shared keyed seat,
two recessed native M3 screws and a replaceable eccentric puck. Stroke presets are
4/8/12/16 mm; custom follower stroke spans 4–16 mm. Six physical 60° phase indexes
change the timing relative to the rotating deck. All presets use the same sinusoidal
motion law, not dwell or noncircular cam profiles. Existing recipes retain their
integral cam until explicitly upgraded; the full forest gallery example defaults
to the 12 mm cartridge and waving hand.

**Articulated waving hand** adds a positive-drive slider pin and slotted rocker on
a fixed journal. The linked guided-dancer source becomes the fixed figure beside
the moving hand; its removable moving badge is parked while waving is active.
Disabling restores the normal guided dancer. The same cam settings drive geometry,
preview and sampled inspection. The lower tree, dancers, backdrop and cage remain.
The original integral cam and slider-crank modes remain available.

**Print → Interchangeable cam → Export selected cam only 3MF** exports one grounded
puck, using the existing worker/export paths and stale-source guards. The first
upgrade needs the new deck, universal follower, cam and retaining screws (plus
wave parts if enabled). Later stroke changes can reuse that interface and print
only a replacement cam. Phase can also be changed by physically reindexing the
puck. Full-kit exports keep independent parts; the rocker/cap lie flat. No slicer
process profile is embedded.

Entry points: `camCartridge.ts` owns the common interface and presets;
`wavingArm.ts` owns the slotted rocker; `carrierDisplayModel.ts` owns the cam-aware
pose. `sideDriveStory.ts`, preview/analysis/integrity, native .lyl serialization and
`exports.ts::sideDriveCamProject` share those options. Upper-story generation
revision is now 4. Keep `'use client'` before imports in inspector components.

Validation: six focused cam/wave cases passed across targeted runs, covering
minimum/maximum stroke, nonzero phase, sampled collisions, connected printable
parts, .lyl roundtrip, immutable preview source, grounded print parts, and one-part
cam/full-kit 3MF quantities. Physical friction, screw strength, wear and hand comfort
remain unverified; sampled clearance is not continuous collision certification.
The resumed legacy upper-story suite passed all five cases (rotation-only, integral
cam, slider-crank, print export and persistence/preview). Typecheck and
`git diff --check` passed.

**Live handoff:** the interrupted browser session last reported the existing forest
as 21 parts with a missing/detached-parts warning. Its exact edits have not been
resolved. During the resumed session Chrome was in active use and rejected the tab
action because the user changed the app. No assembly rebuild or insertion was
performed during this resumed session. Inspect those existing parts before native
Update; regeneration replaces manual generated-part edits. Do not claim the new
wave mechanism has been visually verified on the user's live workplane.

## December 6 — integrated forest upper story and dancing mechanism

The forest now supports its own driven cage and second-story deck, retaining the
lower fixed tree, six spinning/orbiting dancers, mountains, pines and title. This
is one Cranky recipe and one hand input: pinion → driven ring → pillars → upper
deck → eccentric cam or crank pin → captured follower/connecting rod. It is not a
second independent carrier gearbox or an additional reduction stage. The previous
carrier/cam assembly and its two-stage options remain separate and unchanged.

**Drive → Upper story and dancing mechanism** enables/disables the cage, sets
65–100 mm rise and chooses rotation-only, cam or slider-crank. **Artwork** includes
upper rotating-stage and upper guided-dancer targets, with the normal linked-source,
rotation, scale, replacement and removable-socket controls. Rotation-only parks the
guided dancer. Link mode parks the orbiting upper badge because the connecting rod
crosses its path; switching back restores it. Dormant recipe attachments are retained.
The upper fixed rear frame follows cage/guide height; standalone backdrop dimensions
are hidden while this structural frame is enabled. Lower scenery remains editable.
Native Update stays pinned; options persist in .lyl and regeneration keys.

Default full example now enables an 80 mm-rise cam story. Enabling uses module 2,
40-tooth external pinion, 20 mm crank radius and at least 100 mm ring diameter for
hand clearance. Lower gear gaps/helix, artwork sources and unrelated objects are
preserved. Single planetary stage only for this extension; incompatible concentric
or input-clearance settings are rejected rather than simulated independently.

The upper deck is a **separate 5 mm plate**, retained by one recessed native M4 screw
per pillar, not a supported roof fused over a moving print-in-place gear cluster.
Cage pillars have modeled ≤45° hull lead-ins from the outer ring wall. Recessed
hex-head pockets account for across-flats/circumradius. Thread cutters share the
actual screw-seat datum/phase. Assemble lower gears/tree before closing the deck;
fit follower/rod, separate fixed guide and dock screws, then journal caps. The cam
cap rotates with its journal to preserve thread phase. Reprint the complete kit.
This is not a fixed protective guard or a certified load/comfort/printability design.

Reuse: `sideDriveStory.ts` integrates `carrierDisplay.ts`'s cam/guide geometry with
an optional supplied deck and dimensions. The shared slider-crank roof starts
farther from the rotating pin to remove a real corner collision. Existing workers,
native part roles, scene updates, motion store, inspection and exports are reused.

A live visual check exposed elevated bundles stretching empty space beneath their
parts. `bundleAtDatums` in `placement.ts` now preserves measured XYZ bounds and the
bottom elevation of the ring/deck, upper follower and stationary tree subassemblies.
A viewport-versus-production height regression passed. Generated nested body IDs
are distinct from container IDs; `retainSideDriveIds` also repairs legacy duplicates
while retaining the root and established unique identities. Revision 3 marks the
last identity cleanup for regeneration.

**Live status:** native Update upgraded the existing forest in **Crank job 12/5**
from 13 to 18 top-level generated components; scene count stayed 18. The final
placement-corrected cam version was observed **Up to date**, centered and running,
with both upper figures seated correctly. Search was cleared and Objects closed.
Afterward the development overlay identified duplicate legacy IDs; that fix is now
in code, but the last identity-only rebuild could not be applied: native Chrome
returned `cgWindowNotFound`, and the connector still targets unreachable port 3000.
When accessible, dismiss the development notice and click **Update assembly** once
on the forest. Do not insert another example or replace the project.

Validation: 24 focused upper-story/carrier/forest tests passed before the datum fix.
After it, all five upper-story checks and five physical forest checks passed; one
old scenery helper test exceeded its 5 s timeout while unnecessarily constructing
a full mechanism. It now tests the pure helper and passed. Strengthened export
checks passed for grounded, independent upper plate, six screws and 3MF build items.
Native save/load, same-input preview, rendered/production height and identity repair
checks passed at handoff. Typecheck and diff checks were completed. These are sampled
geometry/software checks, not measured play, physical fit, torque, wear or durability.

## December 6 — woodland backdrop restored to the forest

Max wanted the forest carousel dressed with the scenery from the earlier display,
not a bare standalone stage. The default forest example now includes a fixed
140 × 100 × 4 mm backdrop, mountain relief, two side pines and the Forestry title.
The stationary center tree, six individual dancers, outside crank and their settings
are retained. This adds scenic dressing, not a cam/link mechanism to the forest.
The original carrier/cam display remains a separate existing assembly.

`forestScenery.ts` adds these four ordinary stationary-base artwork snapshots
idempotently through existing geometry. They are independent editable attachment
recipes; existing linked dancer/tree sources remain linked. Artwork source replacement
can link different scenery. No extra source objects or new scene copy are required.
Existing drives can use **Artwork → Stationary display backdrop → Add woodland
backdrop and scenery**, then the pinned **Update assembly**. Existing attachments
and customized scenery with the same semantic IDs are preserved. Plain backdrop
controls still work. All scenery is fixed to the native base/backdrop body.

Updated the existing forest in **Crank job 12/5** through that native action and
Update, not another insertion/import. Inspector confirmed **Up to date**; top-level
object count remained 18, including both older assemblies and all sources. Cleared
search, closed Objects, centered the forest and restarted playback. Six focused
forest tests passed, including distributed sampled motion clearance with scenery,
project/independent-print export, source preservation, stationary preview and
idempotent scenery addition. Typecheck passed. Printing and arbitrary revised
artwork still need physical inspection; no slicer process profile is embedded.

## December 6 — Applied Sasquatch Forestry: carousel and formations

Completed the first two forest features: a stationary crossed-pine centerpiece
and six upright, orbiting, independently spinning Sasquatches. This example uses
Cranky's existing fixed-sun / driven-ring mechanism, not the carrier deck. The
latter would require new through-deck drive shafts to spin individual figures.
No new gear solver, workers, history store or animation system was introduced.

`forestCarousel.ts` builds a 100 mm single-stage ring, 10 mm face, 0.15 mm normal
gap and 35° helix. Module 2 / 40-tooth external input moves the input axis to
94 mm; crank radius is 28 mm. A first sampled check caught a dancer/grip collision
with the smaller default pinion; the revised native pinion removes it. A radial
18 mm hand proxy remains outside the planet orbit plus a 12 mm component envelope;
this is a design allowance, not certified hand comfort or continuous clearance.

New artwork target **Stationary centerpiece · removable** mounts the usual 8 mm
keyed post on the stationary M6 sun retaining screw. The tree/socket and M4 cross
screw detach independently. Tighten the sun retainer before installing the tree;
remove the tree before undoing it. Inspect slicer orientation/supports for that
double-ended retainer. No claim of support-free printing. Existing sun/base targets
and saved recipes keep their behavior. Source refresh, IDs, save/load, native
preview and independent print-copy exports reuse existing paths.

Artwork repeated on all planets can be expanded into individual dancer attachments
with parallel, circular or alternating starting directions and optional every-other
planet occupancy. Each ordinary per-planet row can then change its source, rotation
or scale; alternating artwork uses those existing source-replacement controls.
These are starting orientations, not independent motion ratios or animation tricks.
The Update action remains pinned. Formation conversion requires Update to rebuild.

**Live result:** inserted once through the native carrier Print command into
**Crank job 12/5**, beside the existing work. Top-level count 15 → 18: one forest
assembly and two editable linked sources. Existing assemblies/artwork were retained.
Selected and centered the forest, confirmed **Up to date**, and started its native
motion preview. The object search was cleared and Objects panel closed afterward.
Insertion is also available from Cranky Print → Example gallery and planetary
example projects. No downloaded/imported mesh replacement or upstream operation.

Validation: all 11 existing side-drive artwork regressions passed; four new forest
checks passed for native assembly, distributed full-repeat collision samples,
source-preserving serialization/grounded independent 3MF items and formations.
An additional viewport test passed: planets orbit and spin, centerpiece stays fixed,
and saved geometry is unchanged. Typecheck and diff checks passed. Physical fit,
operator comfort, printed screw strength and durability remain unverified. The
remaining forest wish-list (counter-rotating forest rings, bobbing/articulated
dancers, chase gearing, swappable choreography cams, scenic stage/cover and combined
spectacular) is not implemented by this milestone; existing related modules are
building blocks rather than proof of an integrated forest scene.

## December 6 — reachable carrier-display crank

Max's screenshot showed the carrier/cam example's crank trapped inside its rotating
tower cage. Previous checks covered component interference but omitted the hand.
Carrier **hand-crank** builds with a display, artwork, motion module or two stages
now default to **Outside crank with hand clearance**. Plain knob gearboxes stay
unchanged; `outsideCrank:false` explicitly retains the old center-crank arrangement.
Old examples require native Update to rebuild; the new generation key invalidates
the former inside-crank geometry. No duplicate/example import is needed.

The input is outside the cage on +X. Four equal native spur meshes under the base
transfer hand input to the sun **1:1, same direction**, so all existing carrier,
intermediate-stage and cam/link motion ratios remain valid. Three idlers run on
stationary journals with stationary retaining caps. The sun journal drops through
the housing into a separate D-keyed wheel; a native cross screw retains it. The
outboard shaft has two journal seats, axial shoulders and a removable two-screw
upper support, keyed removable crank, 18 mm spinning grip and M6 × 8 grip cap.
The whole upper mechanism is raised 22 mm to accommodate the transmission.

Input offset is calculated from crank radius and cage/stack size, allowing an
18 mm-radius hand envelope plus at least 10 mm radial margin. A conservative
full-turn annular hand volume checks other parts in the grip's height range;
self-contact with the user's own crank/grip is excluded. This is a design
allowance, not an anthropometric safety certification or a guarantee for every
hand/pose. Arbitrary artwork and actual use still need inspection. The default
90 mm, 30 mm-radius single-stage display places the input axis at 134.4 mm.

Native UI/worker, part roles, ID retention, save/load, ratio preview and independent
3MF/STL exports are reused. Rebuild the **complete kit**; this is not a longer arm
that fits the former base. The exposed transmission adds parts and footprint;
check print-bed fit and support access. Bare outside-crank gearbox has 37 parts;
the supplied cam/artwork scene has 52. Under-base fasteners may need a small
spanner. Install the keyed wheel/sun and cross screw before the idlers and caps,
then the input shaft, removable support and crank. No motor changes.

Validation: the four hand-drive tests cover native geometry, sampled full-turn
interference, off-axis preview and save/load plus independent 3MF items. They
passed together with the linked Sasquatch scene test (5 focused tests). The wider
integration run passed 62 tests; its one scene-generation timeout was raised from
5 to 30 seconds and passed in that focused rerun. Typecheck and diff checks passed.

Updated the existing **Applied Sasquatch Mechanics · carrier and cam** bundle in
**Crank job 12/5** using native **Update gearbox**. It went from 38 to 52 parts;
the scene retained its 15 top-level objects, linked artwork and other assembly.
The inspector confirmed **Up to date**, and the outside input was visible beside
the cage. No example copy or project import. Physical print, operator comfort,
torque, wear and lifetime remain unverified.

## December 6 — carrier/cam example discoverability

The carrier/cam insertion command was initially available only inside the separate
Carrier Gearbox inspector, despite guidance directing Max to the current Cranky
assembly. Added the same **Insert Sasquatch carrier and cam example** command to
**Cranky → Print → Example gallery** using the existing worker/import/history
callback and selection/unmount guards. The explanatory text distinguishes this
carrier-output example from the current carrierless Cranky mechanism. No automatic
insertion, copy or modification of the live scene. Focused callback/source
preservation test and typecheck verified at handoff.

## December 6 — defaults applied and live assembly updated

Max explicitly authorized updating the live assembly. Used the existing Chrome
editor at localhost:3001, project **Crank job 12/5**, project ID
`project-0df01ddb-d569-4643-b3fc-145ed0ab4578`. Selected the existing **Planetary
Gear System** bundle in the Objects panel, applied the native tighter-fit command,
confirmed reinforced grip and ramp were enabled, and clicked **Update assembly**.
The inspector returned **Up to date**, showing 0.15 mm normal gap and 35° helix.
The existing 70/120 mm diameters, 10 mm working height, six planets per stage,
45 mm crank radius, 30 mm grip height and 0.25 mm running clearance were retained.
No example/project import, duplicate, deletion, new workplane or live scene test
fixture was used. Native Update/history/placement/artwork retention paths apply.

New Cranky defaults now include 0.15 mm shared normal gap, 35° planetary helix,
zero added axial relief, reinforced grip and upper-ring ramp. Ordinary standalone
planetary defaults are unchanged. Existing unrelated assemblies/custom recipes
are not silently converted. The previous opt-in-only fit wording below is historic.

Layerling MCP could not reach port 3000; native Chrome UI was the successful
fallback. Typecheck and all 26 focused side-drive default/geometry regressions passed. Physical validation remains outstanding. Reprint
matching taller drive-stack parts and the reinforced arm/grip/cap, as documented
below; old printed mating parts must not be mixed with the new interface.

## December 6 confirmed fit feedback — planets and grip screw

Max clarified that both radial and axial play are at the **planetary stars/gears**,
not the shaft/bushings or the grip. The fastener that fractured during tightening
is the bolt retaining the **free-spinning crank-end grip**. The video plays in the
user's sidechat, but the attachment tool returned an error and supplied no video
frames; no claim of having watched it or measured displacement is made here.
This resolves the ambiguous location recorded in the earlier follow-up below.

**Grip correction:** Cranky defaults to a reinforced grip: native M6 × 8 mm cap,
2 mm pitch, 14 mm head, 10 mm journal and 18 mm sleeve, replacing the M4 × 6 / 8 mm
journal / 16 mm sleeve combination. The receiver has 0.4 mm bottom clearance and
an open entry relief; the cap seats on the journal end, leaving the sleeve free.
Reprint the **crank arm, grip and grip cap together**. The new M6 cap does not fit
the old M4 receiver. Shaft/bushing running fit, shaft capture and grip axial gaps
are unchanged. Native threads, part roles/IDs, serialization, print arrangement,
parts list and swept footprint are reused/updated. Older recipes default to the
reinforced version on regeneration; explicit `reinforcedGrip:false` retains the
legacy interface. Stronger modeled geometry is not a verified fracture cure.

**Planetary correction candidate:** Gears → **Use tighter planetary fit · 0.15 mm /
35°**, then Update assembly. It sets the shared normal flank gap to 0.15 mm,
steepens the planetary herringbone from the usual 25° to 35° and removes added
axial relief. Both inner/outer planetary pairs inherit the setting; independent
sun/ring overrides are cleared. The shared side-input spur gap also changes with
normalGap. The existing inner tooth counts are pinned, gear height and module
remain native, and shaft/grip running clearance stays 0.25 mm. A helix-angle
field allows further adjustment. This is an explicit preset, not an automatic
change to the user's scene or global planetary defaults.

Flank gap and herringbone angle both affect axial freedom in the captured tooth
mesh. 0.16 → 0.15 alone is a small change; the steeper angle is the mechanically
relevant companion for axial retention. This is **not an independent axial stop**,
measured endplay, or guaranteed radial/axial play. Tighter flanks/steeper helix may
increase friction; physical reprint feedback remains necessary. No planets were
shortened/scaled and no new calibration print was added.

Validation: 63 of 64 drive/ratio/inspector tests passed on the initial run; the
remaining check expected the old 16 mm grip footprint. That expectation was
updated for the new 18 mm sleeve and rechecked. Targeted grip clearance and
preserved-counts/height fit tests passed after the receiver entry relief and
count-pinning refinement. The preset UI check and typecheck passed. Live workplane unchanged. No upstream work.

## December 6 follow-up — ramp default and pending video fit diagnosis

Max requested the 45° upper-ring ramp as the default. It is now the effective
default for concentric recipes with an omitted `upperToothRamp` field, including
older recipes when regenerated; explicit false remains a deliberate opt-out.
The recipe key invalidates the old flat-flange generation marker so Update is
available. The builder persists the effective choice. Existing live objects are
not silently rebuilt or moved. Regenerate the matching taller parts together.
This supersedes the opt-in-only wording in the earlier print-feedback section.

Additional physical feedback supplied in text: the screw retaining the handle
snapped while being screwed in; a tiny amount of radial play and substantial
axial play were demonstrated. Max suggested possibly 0.15 mm clearance. The video
was not present in the assistant-visible message; neither the exact fastener nor
which moving interface exhibits play is confirmed. Clarification requested:
shaft/bushings, rotating grip, or planetary gears. Do not claim video inspection,
a measured endplay, a confirmed fracture cause or a successful tolerance fix yet.

Current native side-drive facts for the next focused correction: the side shaft's
crank is held by a nut on an integral retaining thread; the separate end grip has
a native M4 × 6 cap in an 8 mm journal with a 6.4 mm-deep receiver. Journal/grip
clearance is shared at 0.25 mm radial by default, independently of 0.16 mm tooth
flank gap. Shaft collars have nominal 0.25 mm face gaps at each bearing; the grip
has nominal 0.20 mm clearances at each end. Bushing-seat motion can contribute
additional movement. These are design dimensions, not measurements of this print.
Do not reduce tooth flank gap to fix a shaft/grip fit or tighten a running joint
until it clamps. The locations were subsequently identified; the correction candidate and grip
revision are documented in the newer section above.

Focused default-upgrade inspector check and typecheck verified at handoff.

## December 6 print feedback — upper concentric drive teeth

Max's photo shows poor underside extrusion at the raised external tooth band on
the purple intermediate ring. Unsupported printing left strings/rough overhangs;
using supports spoiled the rest of the assembly. The screenshot identifies the
Cranky concentric side-drive recipe: 70 mm inner diameter, 120 mm outer diameter,
10 mm height, six planets per stage, 0.16 mm pair normal gap. Other settings are
not independently confirmed by this screenshot. This is physical print feedback,
not a measured clearance or diagnosis of every rough surface in the photo.

**Gears → Drive both concentric stages → 45° underside ramp on upper ring teeth**,
then **Update assembly**, generates a gradual annular lead-in from the existing
support wall. Both outside and inside overhangs are bounded by 45° frusta;
intersection with the native spur extrusion preserves tooth valleys. The complete
6 mm working band is retained above the ramp. Its mating upper pinion, upper
shaft support/guard and crank mounting elevations move up together. Tooth counts,
module, center distance, phase, backlash and planetary working heights are unchanged.
Default 70 mm / module 1.2 gives 5.8 mm ramp rise and adds 5.8 mm overall height.
This is not a globally scaled gear, shortened planet or a cosmetic edge break.

The optional `upperToothRamp` recipe flag is enabled for newly created drives;
old saved recipes retain existing mesh geometry until rebuilt; the follow-up above
now makes omitted settings default on during regeneration.
It is stored by existing serialization/worker/key/update paths. The change targets
the upper intermediate **ring flange**, not the separate compound input-pinion
underside or every overhang in the kit. Do not claim the entire kit is support-free.
Regenerate matching base/shaft/support parts as well: the drive stack is taller,
so do not mix the revised ring with the old-height kit. The revised ring still
needs a physical print check, particularly near the tooth
valleys and the annular lead-in. Live workplane unchanged.

Validation: 60 focused drive/ratio/inspector tests passed. A dedicated native-kernel
regression checks the ramp envelope and compares the full tooth band's geometry
against the original band shifted to its new elevation. The focused UI opt-in/regeneration test and typecheck passed. The native UI
test uses a 30-second timeout because it builds both real concentric recipes. No sync, commit or push.

## Latest batch — hand-cranked carrier displays (ten-feature first implementation)

The existing **Planetary Carrier Gearbox** now has native **Gears / Artwork /
Motion / Build / Print** tabs and the same pinned Update gearbox transaction.
No motor work. No automatic example insertion or live workplane edits.

| Requested feature | Implemented entry point / behavior |
| --- | --- |
| Carrier artwork | Artwork chooses an existing solid/sketch/SVG/text source. Copies stay linked; originals remain in place. Final carrier, intermediate carrier (two-stage builds), fixed backdrop top and guided follower stand are available targets. Local X/Y, scale, rotation, replacement, independent copy and source selection reuse native patterns. |
| Input/output clarity | Build → Highlight parts: Input, Output, Fixed or All. Per-instance material clones dim other roles without changing shared materials, geometry or exports. |
| Assembly guidance | Build has six selectable assembly steps, role highlighting and paused explosion, plus Return to assembled view. |
| Swappable artwork | Optional removable 8 mm across-flats keyed sockets reuse Cranky's actual post/pedestal/M4 cross-screw interface; ornaments and screws print independently. Joined artwork is also supported. |
| Coupled stacked stages | Gears → Output and connected stages → Two physically coupled stages. Lower carrier has integral radial braces, outside columns, a raised bridge and male key. The upper sun has a matching underside socket through a clear floor aperture. Three stationary columns, upper support arches and M4 frame screws hold both housings fixed. Arches sit above the intermediate badge sweep and below the upper carrier; the upper lid has matching clearances. |
| Coordinated outputs | Lower carrier drives upper sun, so intermediate and final outputs run at ratio and ratio-squared reductions from one crank. Both carriers accept their own linked figures. Intermediate artwork starts on the exposed outer bridge rim and is fitted small to clear the upper housing. RPM readouts and nested viewport bindings use the solved ratios; both carriers turn with input. No independent phase/direction selection. |
| Cam motion | Final output motion → Eccentric cam with captured follower. A 6 mm eccentric circular cam runs in a retained, slotted follower for 12 mm nominal linear stroke. A raised artwork stand moves with the follower. |
| Crank/link motion | Final output motion → Connecting rod and guided slider. A 6 mm crank radius, 32 mm rod, real journal bores/caps and captured guide produce 12 mm nominal stroke. Preview solves the actual closed-link equation. |
| Sasquatch scene | Print → Insert Sasquatch carrier and cam example explicitly inserts a new scene through native worker/project import/history. Includes rotating and sliding removable Sasquatch badges, mountains, pines, crank and fixed backdrop. Three linked editing sources remain separate from printable parts. |
| Print/build package | Print layout, Update, then Export build kit ZIP: independent colored 3MF objects, one STL per physical part, PARTS.csv, exact recipe and assembly/setup instructions. Nested stages flatten into independent build objects; neither gears nor entire stages get fused for slicing. |

**Architecture and fit:** Raised output decks clear the input knob/crank. Braces
are placed between planet journals; outside columns stay beyond the crank sweep.
The backdrop and base are fused to their stationary housing. The follower guide
is a separate connected body with a two-screw stationary dock: install the carrier
first, place the follower, slide the guide over it from its open end, and fasten
the guide foot. Overhead support clears moving artwork. The upper flange
keeps its central key aperture open after unioning support beams. Removable artwork
uses the existing native interface, not a new snap-fit. Cap/guide allowances remain
nominal geometry; there is no claim of measured free play, torque or durability.
Only one/two identical fixed-ring stages are supported in this implementation.
Tower/backdrop geometry is integral and may need substantial support; check your
bed size and support removal access. Arbitrary artwork can collide during motion:
neutral overlaps are rejected, but only the supplied recipes have sampled sweep
regressions. Source scale/placement and all angular poses are not exhaustively proven.
Assembly steps are instructional highlighting, not a collision-free assembly-path solver.

**Bambu warning:** no printer/material/process config is embedded. The build ZIP's
individual STLs provide a profile-free import workaround: import as separate objects
into a fresh plate with the chosen printer/process. STL loses colors; use PARTS.csv.
The invalid-config warning for generic 3MF is not claimed fixed inside Bambu Studio.
Manual starting setup remains Tree supports, 0.30 mm top Z, Monotonic top surfaces,
no ironing on running faces. No new slicer preset or physical test result is invented.

Implementation: `carrierDisplayModel.ts` (roles/poses/IDs/source refresh),
`carrierDisplay.ts` (decks, native mounts, guides and link), `carrierStack.ts`
(keyed coupling/frame), `carrierScene.ts` (explicit example), shared axial worker,
`AxialCartridgeControls.tsx` / `CarrierArtworkControls.tsx`, existing motion preview,
reference refresh, serialization and `exports.ts`. Native generated keys use compact,
float-stable source fingerprints. Stale worker results cannot overwrite changed sources.
Validation: 82 focused integration tests passed across six suites. After the
final assembly/clearance changes, all 13 native display tests passed, including
16-pose cam/link and scene sweeps, the interstage key, independently driven
figures, linked save/load/insertion and grounded 3MF/STL packaging. The focused
native inspector transaction/assembly/example check also passed. Typecheck and
whitespace checks passed. Intermediate badges are deliberately small and low;
upper support arches and the raised backdrop bridge clear that nominal sweep.
Arbitrary taller artwork still needs its own full-rotation inspection.
No full-suite,
physical print, torque test, live browser interaction, upstream sync, commit or push.

## Latest addition — gearbox hand crank and housing mounts

In the carrier gearbox inspector, **Input and mounting → Sun input → Hand crank
with spinning grip**, then the pinned **Update gearbox**, replaces the center
knob with an 8 mm keyed crank. Radius is adjustable from 20–60 mm (default 30).
A separate 16 mm grip runs on an 8 mm journal; a native M3 cap seats against the
journal end rather than squeezing the grip. The same M4 cap retains the keyed
crank on the sun. The grip follows the crank in preview; its free rotation about
its own journal is a physical freedom, not a simulated bearing dynamic.

Optional **Housing mounting ears** add two 4.5 mm mounting holes to the fixed
housing, at ±(gear ring radius + 15 mm). Supply mounting screws separately.
The crank assembly has 23 parts at the default six planets; knob remains the
backward-compatible default. Existing worker, recipe validation, local draft,
ID retention, save/load, motion and independent grounded 3MF paths are reused.
Changing inputs rebuilds the selected gearbox, not a new copy. Live scene unchanged.

Validation: 51 focused tests passed across carrier geometry, legacy cartridge
and inspector suites, including free grip clearance, housing bores, animation,
recipe round trip and 23-item print export; typecheck passed. A final focused
inspector check covers conditional crank radius visibility without scene mutation.
No physical print or load/torque/wear rating. Motor drive is still future work:
the removable keyed input is available, but a shaft coupling and stationary
bracket must match a chosen motor. Carrier artwork attachments and mechanically
coupled stacked stages remain subsequent feature sets.

## Latest feature — conventional carrier-output gearbox

**Shapes → Mechanics → Planetary Carrier Gearbox** creates a native editable
fixed-ring, sun-input gearbox with a real rotating carrier and hollow output
hub. Yellow input knob drives the sun; purple housing/outer lip stay fixed;
teal carrier turns at the solved reduction. This is a separate architecture,
not a stationary test lid or an automatic replacement of the live Cranky design.

The default is a 90 mm gear ring, 8 mm full spur face and six planets. Integral
7 mm planet journals run in the carrier, retained by six native M3 caps. A 10 mm
sun-input journal, keyed removable knob and M4 cap pass through the carrier's
18 mm outside-diameter / 4 mm projecting hollow output hub. Four 4.5 mm holes on
a bolt circle of `orbit + 7 mm` accept an output attachment. Three M4 screws hold
the fixed outer retaining lip. All 21 default parts export separately and ground
on the print bed; no calibration label or test packet is added.

The center of the stationary lid is removed so journal orbits are unobstructed.
Planet root wall and retaining-lip checks reject incompatible small recipes.
The carrier rides on a central sun thrust shoulder; its height includes the
planet gear's half-window settlement so it retains the configured clearance
above the stationary lip under gravity. Cap ends provide axial capture without
clamping the carrier. Open threaded entry relief prevents a coplanar meshed
cutter from leaving a sealed end-face sliver. These are geometric design
constraints, not measured free play or a load rating.

Controls reuse the existing native assembled-gear inspector/worker/serialization
path with optional `carrierOutput` metadata. Output RPM, see-inside, explosion,
reverse/playback, saved recipes and grounded independent 3MF parts are supported.
Update gearbox remains affixed at the bottom. Choose Separate print parts,
Update gearbox, then Export carrier gearbox 3MF. Native .lyl saving retains
the editable recipe and part IDs. The file embeds no slicer process profile.

Validation: 60 focused integration tests passed across carrier gearbox, existing
axial cartridge, inspector and library search suites. After the thrust-height
and threaded-entry correction, all six carrier geometry/preview/persistence/
export tests passed, including a nonzero local-axis frozen-matrix regression
and no carrier interference with its shafts, journals or caps. Existing
side-drive upgrade acceptance remains 37 passing focused tests. Typecheck and
whitespace checks passed. No full suite, live browser interaction, physical
print, synchronization, commit or push claimed. Live workplane unchanged.

Limits: unprinted prototype; printed friction, fit, torque, wear and escape/load
strength need physical evaluation. Ring held fixed / sun input only. Generic
source-artwork association to the new carrier, purchased carrier bearings,
motor input and physically coupled stacked stages are not implemented here.
The removable hand crank and housing ears are now available as described above.
The next feature set is physical coupling/stacking using this actual output,
not more calibration-cartridge polishing.

## Latest correction — add a drive to selected gears

Motion now offers **Add side crank to these gears / Add motor drive to these
gears**. These upgrade the selected root through the native worker and onUpdate
history path; they do not import another project. The former embedded builder
called the example importer, duplicating the whole kit and placing it beyond
scene bounds (including distant artwork). That obsolete entry path is removed.
Examples remain explicit new copies in Print.

The upgrade preserves the source tooth counts, supported native gear settings,
artwork links, root/component IDs and mechanical axis/rotation. It adds external
drive teeth and replaces the center with a keyed stationary sun. Physical fit
verification is not carried to the changed architecture. Unsupported dimensions,
separate crank-kit rotors and variable-bound gears report an error rather than
silently dropping settings. Independent source artwork stays in the scene.
Validation: 37 focused upgrade/inspector tests passed, the existing 22 side-drive
tests passed in the preceding integration run, and typecheck passed. No live
workplane changes, sync, commit or push. The real carrier output is now implemented in the latest feature above.

## Latest UX refinement — native Layerling controls

The second pass removes the separate mechanism visual skin. Cranky and ordinary
planetary tabs now use the same native `terrain-tabs shell-opening-options`
controls as the frame/shadowbox inspectors. Secondary actions inherit existing
`edge-modifier-quick-actions` styles; the pinned Update bar uses the native
footer and check/spinner icons. The redundant Cranky heading is removed.
There is one primary action: Update. Scoped styles cover layout rather than a
second set of button colors, borders and selected-state rules.

Dropdowns use a full row; numeric inputs remain compact. Artwork opens with its
source chooser first, gives a useful empty state, and expands one attachment
initially using a native named details group. Print owns the layout selector and
export together; its long default paragraphs are replaced by a short export
explanation and a manual slicer checklist (Tree supports, 0.30 mm top Z,
Monotonic top surface). Detailed manufacturing limitations remain in help.
Graphite's generated stylesheet was refreshed through its existing generator.
No tolerance/geometry/worker behavior changes in this refinement.

## UX foundation — coordinated assembly inspector

Cranky now opens with **Gears / Drive / Artwork / Motion / Print** task tabs.
The update action is outside the scrolling page, affixed to the bottom of the
inspector, including on long pages. Standalone planetary controls use
**Gears / Fit / Artwork / Motion / Print**, with the same explicit-update footer.
The axial cartridge also has a pinned update footer. Ordinary planetary settings
now wait for **Update gears** instead of regenerating after a debounce.

- Bottom actions: **Update assembly / Update gears / Update cartridge**;
  **Changes pending** with **Discard changes** for a local settings draft;
  **Update required** for stale/missing/generated-part state. Pressing Update
  on an unchanged model is a no-op. Leaving a numeric field commits its value;
  clicking Update can do that in one click because the action stays enabled.
- Cranky everyday gear sizing and normal flank gap are in Gears. Hand/motor
  input, crank dimensions, reduction and clicker are in Drive. Layout is in Print. Bearing
  and detailed fit controls are collapsed. Motor dimensions appear for motor
  input only. No new gear geometry or tolerance defaults in this UX pass.
- Artwork attachments and backdrop live in Artwork. Playback/inspection live in
  Motion. Print-copy/kit export, assembly instructions, example gallery and
  advanced fit tools live in Print. Only the relevant layout export is shown.
- While editing parts of a native mechanism bundle, **Back to assembly settings**
  finishes nested bundle edits through the normal Done/history path. It preserves
  current part geometry. Bundle Done now retains the mechanism recipe and
  generated-part roles, rebases the mechanical axis to the rebuilt group origin,
  and marks coordinated geometry pending regeneration. The UI explains that
  Update replaces manual edits to generated parts. Genuine ungroup/detach remains
  separate; already-detached models with no recipe cannot be reconstructed by
  this navigation feature.
- Drafts survive task-tab changes. Drafts remain local to the selected inspector;
  they are not saved design variants. Rebuilds retain existing native workers,
  component-ID/placement rules and protection against stale worker results.
- Cranky exposes supported coordinated gear fields; it does not attach an
  independent standalone planetary editor to its generated mechanism child.

Verification and final scope are recorded in the dated UX handoff below.
The user's Chrome workplane was not edited. Layout verification used a temporary
standalone rendering of the actual controls and stylesheet, then closed it; it
did not take over the open editor. No sync, commit or push.

## Latest morning additions — clicker and Sasquatch scenes

Cranky now has **Click or quiet** controls for a removable native flat-spring
module with a real 3 mm disengagement slide. Under **Stationary display backdrop**,
**Insert Sasquatch scene** uses the supplied running figure, mountains and pine
artwork on a removable-badge display. **Insert counter-rotating Sasquatches** adds
a true two-stage scene whose planet gears spin oppositely, with engraved motifs
that clear the upper drive pinion. Both examples start with the clicker quiet.
The speed table reports inner/outer planet spin separately from orbit.

These buttons insert beside the design only on user action. No live workplane
changes in the coding pass. No fit-default changes pending Max's print video.
Latest verification: 116 focused tests, endpoint/export follow-ups, seven real
kernel toolbar export tests and typecheck passed. Physical clicker fit, force,
sound and durability remain unverified. See the final dated checkpoint below.

## Morning review — Dec 5 feature continuation

The actual Cranky drive now supports source artwork, removable keyed planet/base
ornaments, real reduction choices, a fixed display backdrop, adjustable motor
mounting slots and print-copy export without disturbing the assembled design.
Ordinary handheld spinners gained soft scallops, spiral flutes and polygon grips.
No live workplane was replaced or modified; no sync, commit or push.

1. Select an existing native Cranky Side Drive. Expand **Stationary display
   backdrop** and click **Insert kinetic display example** to add a separate
   assembled demo beside the design in one undo step. It includes removable
   orbiting stars, a titled backdrop and editable native star/text sources.
   This is a useful display example, not a calibration print.
2. Select the new Cranky and click **Run crank**. Try the source artwork controls,
   **Speed and reduction**, and **Removable keyed artwork mount**. Apply drive
   settings after edits. Direct joined artwork supports rings/sun/planets/base;
   the removable interface currently supports front-mounted planets/base only.
3. **Export print copy 3MF** makes a clean print kit from the applied recipe while
   leaving the assembled project and preview pose alone. It omits manual mesh
   edits, keeps gear bodies registered and separates accessories/ornaments.
   Export the selected kit, not the separate example editing sources.
4. Ordinary **Planetary Gear System → Design → Outer grip** has three new styles.
   These use the existing debounced regeneration path rather than Apply.

The new interfaces, artwork and motor options are prototype geometry, not
physically printed/validated results. Nine distributed demo motion poses found
no collisions; sampled checks do not prove continuous clearance. Bambu's invalid
config warning is still unresolved. Geometry 3MFs embed no Bambu process preset;
check Tree supports, 0.30 mm top Z and top-surface pattern manually. Default
normal flank gap remains 0.16 mm based on Max's reported 0.18 mm loosening.

## Latest working checkpoints

- Standalone Cranky Side Drive library asset, direct native worker regeneration.
- Corrected dedicated and main-toolbar 3MF: independent accessories, registered
  planetary mechanism; Bambu interactive import verification still pending.
- Explicit crank print-test ZIP with recipe, assembly/BOM, setup checklist and
  blank results. No embedded slicer profile; Tree / 0.30 mm top Z is the requested
  test setup, not an automatically applied setting.
- Native captive-coupon insertion and actual shaft/grip fit specimens.
- Tested fit-profile evidence tied to its original recipe and dimensions.
- Optional projected drive/planetary/artwork footprints and selected-input full-repeat sampled inspection.
- Native editable axial-stop spur cartridge: independent design window, worker regeneration, fixed-ring/sun-input preview, print layout and test packet.

Detailed dated checkpoints and limitations follow. Earlier sections preserve
historical implementation context; later checkpoints supersede older boundaries.

## Current implementation

Shape Library → Mechanics & moving parts → Planetary Gear System. The inspector
uses existing Layerling/Terrain sections and five tabs: Design, Fit, Artwork,
Motion and Make. Native Gear remains unchanged.

- **Design:** bounded integer solver, tooth/module/ratio locks and candidate
  explorer; involute pressure angle, experimental round teeth; finger/solid/
  tapered pinch center; smooth/fluted rim; component colors without CAD rebuilds.
  The original default solution remains 33 sun / 18 planet / 69 ring, transverse
  module ≈0.895 mm. Finger openings now preserve the requested diameter instead
  of inheriting the generic Gear bore cap; generation requires a 2 mm radial
  tooth-root wall. Edge relief enlarges the opening only near the ends.
- **Fit:** separate sun/planet and ring/planet normal flank gaps; first-layer
  and upper edge radial relief; absolute millimetre clearances during parametric
  resizing. Native printer/material choices, nozzle/layer settings, user-tested
  flags and notes; saved local manufacturing profiles and recipe metadata.
  General viewport mesh scaling also scales clearances and is not calibrated resizing.
- **Artwork:** linked native sketch/SVG/text/solid/group geometry copied through
  the existing production mesh path; front/back/middle placement, translation,
  rotation and scale; union/subtract, individual/all planets, sun and ring targets.
  Supports inner and outer stage targets. Replace/select original source, detach
  snapshot, fit-to-envelope and remove. Source geometry remains editable and
  unchanged. Existing scene commits refresh changed linked sources. Missing
  sources retain the last valid output and report an unresolved reference.
  Disconnected ornaments and static intersections are rejected.
- **Motion:** play/pause, drive speed, reverse, reset, pointer drag/flick and
  keyboard dial; fixed sun/driven ring by default, or fixed ring/driven sun.
  Exploded inspection. All motion uses transient Three.js transforms in the
  existing viewport RAF; no per-frame CAD, history writes or export movement.
  Artwork follows its actual component. Closing the inspector restores the
  manufacturing pose. Two viewports do not double the simulation speed.
- **Concentric stage:** an optional outer planetary set shares a real compound
  body with the inner ring. There is one connected ring/outer-sun body, not two
  overlapping simulated bodies. Its native capped bore is explicitly cut to an
  annulus before union so it cannot fill the inner planets. Both stages have
  independent planet motion, and the outer ring has an explicit second speed
  input (0 = held fixed). Default two-stage example: 120 mm, 15 moving bodies.
- **Make:** CAD-solid mass, center of mass and reflected inertia estimates;
  native Manifold sampled-motion inspection; real captive 44 mm calibration
  specimens sweeping gap, helix or first-layer relief (up to eight), raised value
  tags, combined 3MF plate, individual files, settings and CSV results sheet.
  Global Variables bindings use the existing evaluator and Design Variants.
  Five editable native example projects: classic, orbiting artwork, kinetic
  text logo, variable product family, and concentric stage.

Default normal flank gap is **0.16 mm** for Balanced and Heavy rim, following
Max’s report that 0.18 mm loosened after several minutes of play. Easy release
remains 0.30 mm. New manufacturing profiles and example variables use 0.16 mm;
existing saved designs retain their settings.

## Manufacturing and export boundaries

Normal flank gap is **pair-total normal gap**, converted to native pair-total
circumferential backlash using the pressure-angle cosine. Independent pair gaps
change tooth compensation without changing the pitch center distance. Requests
that exceed the native backlash bound are rejected, not silently clamped.

First-layer relief diminishes over the first 0.6 mm; upper edge relief over the
last 0.6 mm. These are radial mesh treatments, not general CAD fillets. Herringbone
retention has sampled axial-obstruction coverage, not exhaustive tilt/escape proof.

Dedicated 3MF is one registered assembly with separate colored physical bodies.
Native `.lyl` preserves recipe, linked source snapshots as normal mesh assets,
component colors, variables/history and the true axis of asymmetric artwork.
Preview/explosion state is never serialized. Stale drafts cannot use the dedicated
export action; detected sampled collisions disable it. Other editor exports use
the last applied scene state. Back-face artwork is labelled an assembly and can
require separate assembly/supports. STL follows the editor's existing mesh path;
no exact STEP solids are claimed.

Mass assumes uniform CAD-solid density, not slicer infill. Reflected inertia uses
fixed inner sun/ring drive, with outer ring held fixed for a concentric set.
Motion inspection samples one inner-ring revolution (16 poses by default), not
all independent input combinations or a complete repeat cycle. No spin-duration,
friction, industrial contact-ratio or comprehensive manufacturing certification
is implied. Preserve meaningful topology/intersection checks rather than widening
numerical tolerances. Kinematics reference:
https://mechanics.ju.se/MachineElements/planetary-gears.html.

## Physical observations

Max reports the first single-stage spinner printed wonderfully on A1 “Prints
Charming” in matte purple. He reports the thicker/heavy-rim second print did even
better (screenshot: 70 mm diameter, 15 mm height, 0.2 mm normal gap). These are
qualitative user observations, not measured fit/spin data. New artwork, pinch,
round-profile, calibration and concentric configurations have not been physically
verified. Saved profiles are only marked tested by explicit user input.

## Performance and verification

Bounded caches reuse native tooth profiles (24 MB), placed part meshes (64 MB)
and compound bodies (12 MB). Repeated planets share one profile. Grip-only edits
reuse sun/planet meshes; attachment edits retain unrelated mechanical meshes;
colors and playback do no CAD work. Existing geometry workers, 250 ms debounce,
cancellation and stale-result guards remain authoritative.

Measured on this machine, Node v26.13.1, single-worker isolated run:

| Operation | In-process time |
| --- | ---: |
| Default first generation | 239.70 ms |
| Same inputs, warm caches | 0.36 ms |
| Gap edit | 238.27 ms |
| Fluted grip edit | 83.83 ms |
| Color only | 0.13 ms |
| Artwork on six planets | 986.16 ms |
| First 120 mm concentric generation | 2601.29 ms |

These exclude runtime startup, worker transfer, rendering and export. They are
observations, not latency guarantees. Detailed benchmark: `/tmp/planetary-benchmark.json`.

Validation: 176 targeted tests passed across 14 files in 24.87 s, with two workers:
planetary core/expansion/concentric/UI/examples/preview/persistence plus project
serialization, variables, variants, workers, catalogue and library regressions.
Log: `/tmp/planetary-regressions.log`. Follow-up checks: 20 tests across seven files passed (14.67 s), including
legacy project imports and existing variables/variants panels. The final linked-source
regression run passed all 23 expansion tests (19.17 s), including idempotent
unresolved references and source restoration. Logs: `/tmp/planetary-final-checks.log`
and `/tmp/planetary-reference-final.log`.
Typechecking passed; whitespace checks passed. Live localhost test design verified
native tabs, worker creation, a 15-body concentric assembly, independently driven
outer ring, reset and enabled export. No actual user design was edited. No full
application suite, production build or upstream synchronization was run.

## Preservation and next milestones

Standalone modules are under protected `lib/planetary/`; both inspector and spin
dial plus shared integration points/tests use the existing upstream protection
inventory. Earlier synchronization-tooling work is preserved. Source is saved in
the working tree; `.git` is read-only, so this session cannot commit or push.

Remaining roadmap work: independently adjustable retention within the original
herringbone architecture (the new axial-stop spur cartridge is a separate
assembled architecture); dedicated physical
attachment connectors/removable caps; richer perimeter/shaft/grip presets and
native surface-texture integration; bearings and hardware; stationary structures
and conventional carrier gearboxes; axial stacked and further independent stages;
tactile mechanisms; optical-layer demonstration; general swept envelope/escape
analysis and more complete contact-ratio/manufacturing checks. Direct downstream
bundle restructuring is not a supported parametric component editor; keep generated
component order/IDs intact for preview, or detach as ordinary native geometry.

Continue from these modules and tests. Do not reimplement the solver, tooth engine,
worker transport, serialization, variable evaluator or synchronization tooling.

## December 3 follow-up: exact finger openings

Completed the next bounded manufacturing fix while Max tests the concentric print.
The shared native gear mesh generator now accepts an optional minimum bore wall:
opted-in callers receive the exact requested diameter or a structural-wall error.
Normal Gear callers retain their original bore cap. Planetary suns opt in with a
2 mm radial wall; native tooth profiles, lofts and mesh export are reused. Added
`gearGeometry.ts` to the existing shared upstream protection inventory.

Verification: 38 tests passed across planetary core/concentric and native Gear
geometry/herringbone/round in 13.28 s; typecheck passed. New regressions measure
23 and 25 mm generated sun openings and check manifold status and full-height bore
clearance with solid intersections; native cap behavior and invalid walls are
also covered. Logs: `/tmp/planetary-bore-tests.log` and
`/tmp/planetary-bore-typecheck.log`. No production build or live scene edit.

Existing mesh snapshots/exports stay unchanged until regeneration. Regenerating
an older recipe may enlarge its previously capped finger opening; the earlier
physical print observations therefore do not verify this revised sun wall. The
file currently being printed is unchanged. Next actionable milestone: independent
axial/retention allowance, beginning with its geometry definition and a compact
physical calibration specimen before introducing a new Fit control.

## December 3 follow-up: axial interference baseline

Added Make → Axial retention probes → Check axial interference. It reuses the
existing worker transport and Manifold solids, sampling each inner/outer planet
against its own sun and ring at 0, ±0.1, ±0.25, ±0.5, ±1 and ±2 mm in the
manufacturing pose. Per-planet results show the first sampled obstruction in each
direction, including intersections at rest or no obstruction through 2 mm.
The 0.005 mm³ overlap threshold matches existing motion inspection. Raw probe
volumes remain in the returned result. This does not measure free play or prove
retention over tilt, rotation, all neighbors, artwork or a complete escape path.
Results are transient; no geometry, preview transforms or export positions change.
The existing calibration CSV now includes `axial_play_mm` for physical measurements.

Validation: 30 targeted tests passed across axial, inspector and expansion in
15.28 s. A subsequent inspector run including the new button/result regression
passed 5 tests in 1.50 s. Typecheck and whitespace checks passed. New axial tests
cover both directions, absent neighboring obstructions, immutable manufacturing
geometry and both concentric stages. Registered `planetaryAxial.test.ts` in the
existing protection inventory. Logs: `/tmp/planetary-axial-tests.log`,
`/tmp/planetary-axial-ui.log`, `/tmp/planetary-axial-typecheck.log`.
No full suite, build, live UI check or physical retention measurement.

Next: use these probes and physical coupon measurements to define an actual
independent axial-clearance geometry treatment. There is deliberately no new
clearance control yet: merely shortening or scaling planets would change tooth
phase/bed contact without establishing the intended running allowance.

## December 4 continuation: projected axial allowance

Implemented experimental Fit → Added axial allowance, 0–0.20 mm (legacy/default
0). This is an independently specified **added total axial design window**, not
independent physical freedom from radial/rotational backlash. At fixed tooth
phase, a displacement ±A/2 along a helix projects to ±A/2 tan(beta) on the pitch
circle. Native gear backlash B thins each tooth by B/2; adding A tan(beta) to
each mating body's native B provides the corresponding two-flank allowance.
Both mesh pairs receive the same addition after independent normal-gap allocation.
Native backlash bounds still reject infeasible candidates; the existing heuristic
retention reserve includes the extra clearance. This is a pitch-circle design
argument, not a full involute swept-envelope or contact proof.

No planet shortening, scaling, phase shift, bed lift, new tooth engine or new
worker path. Native geometry and existing cache keys consume the compensated
backlash. Optional recipe field uses existing serialization and propagates into
both concentric stages. Manufacturing profiles save/apply/validate it; edits clear
the tested flag. Calibration adds an A-labelled axial sweep, carries the base
allowance into other sweeps, and retains physical axial_play_mm CSV recording.
Use A=0, 0.10, 0.20 mm coupons with identical gap/helix/material settings and
measure axial movement, release, rotational lash and retention before marking
anything tested. Added allowance necessarily increases rotational backlash;
it does not promise improved spin or resolve the reported small radial play.

Physical feedback retained: first print successful; thicker/heavy-rim print better
at 0.20 mm normal gap, with small radial play still reported. No new quantitative
axial measurements or physical validation of this treatment were supplied.

Remaining: physically compare coupons; exact swept/tilt escape validation and a
retention geometry that decouples axial travel from flank lash remain open.
The existing axial probes report sampled overlaps only, never measured free play.
No live workplane edit, synchronization, commit or push.

Validation for this continuation: 48 tests passed across five focused files
(axial, core, inspector, persistence and expansion); typecheck passed and
`git diff --check` passed. Logs: `/tmp/planetary-allowance-tests.log` and
`/tmp/planetary-allowance-typecheck.log`. Existing protected modules/tests were
extended; no protection inventory or synchronization-tool changes were needed.
No full suite, production build, live UI or physical print validation was run.

## December 4 physical feedback: tighter default

Max reports the 0.18 mm flank-gap print became a little loose after a few minutes
of play. Interpreted his requested “1.6” default as 0.16 mm, consistent with the
UI units and prior 0.18 mm setting. New Balanced/Heavy rim designs, new fit
profiles and the example gap variable now default to 0.16 mm. Easy release stays
0.30 mm; saved recipes/profiles and the live workplane are unchanged. This is a
user-directed starting value, not physical verification of the new 0.16 mm fit;
no wear mechanism or measured free play is inferred.
Validation: 21 focused core/inspector/example tests passed; typecheck and whitespace
checks passed. Logs: `/tmp/planetary-default-tests.log`, `/tmp/planetary-default-typecheck.log`.

## December 4 physical feedback: decorated concentric assembly

Max supplied a photograph and reports the concentric assembly printed beautifully.
The pictured configuration has two concentric planetary stages, a shared
intermediate annulus, a center finger opening, recessed heart artwork on inner
planets and raised heart artwork on outer planets. This is user-reported physical
print success for that combination and its export-to-print path. It does not
establish the print's precise recipe, 0.16 mm default performance, measured axial
play, long-term wear, or free movement of every component. The design remains on
his live workplane; do not alter it to inspect or test new features.

## December 4 milestone: integral hand-crank drive

Motion → Hand crank adds an optional integral crank to the outermost ring.
Defaults: 20 mm reach beyond rim, 10 mm grip diameter, 18 mm grip height.
Reach is bounded 12–60 mm, diameter 8–16 mm, height 8–30 mm. The radial arm
is 4 mm thick and at least 10 mm wide, with 1.2 mm overlap into the ring's
outer rim. Arm and grip both start on the bed, outside the toothed annulus;
no bridge across moving gears, shortened teeth or new gear geometry is used.
The grip is rigidly joined, not a freely rotating knob or a bearing.

New `lib/planetary/crank.ts` reuses native box/cylinder solids, the existing
Manifold runtime, mesh helpers and worker generation path. It requires one
connected ring/crank solid and rejects manufacturing-pose intersections with
other bodies, including artwork. Component count and IDs stay unchanged.
Existing mechanical meshes/caches are reused. The asymmetric axis is retained
by existing placement, preview and serialization. Color follows the ring.
A separate hand-crank example is available from Make → Editable example projects.

Single stage: hold the sun and turn the ring crank. Concentric: the crank is
on the outer ring; hold the intermediate ring to drive the outer stage. The
inner stage remains free. There is no carrier, base, torque reaction fixture,
fixed-ratio output shaft, motor mount or removable crank in this milestone.
This does not turn the carrierless spinner into a conventional gearbox.

Preview crank drive uses existing transient transforms. A new outer-ring-drive
mode holds the intermediate ring and inner sun still and drives the outer ring;
its planets follow Willis kinematics. Sampled motion inspection uses that same
trajectory for concentric crank recipes, instead of incorrectly inspecting a
stationary crank. Other preview modes remain available. No preview state is saved.
The displayed swept outside diameter includes reach and grip. Arbitrary artwork
can enter this sweep; sampled collision inspection is still not exhaustive over
independent input configurations or all relative cycles. No actual hand/fixture
collision or load/strength certification is claimed. The crank adds imbalance.
Print the new single-stage example first to evaluate arm strength and grip comfort.

Native `.lyl` persists the optional crank recipe, and existing assembly 3MF
contains the crank as part of the driven ring. No additional moving part or
extra slicer component is fabricated. No physical crank test has been reported.
The earlier decorated two-stage print success does not validate this new feature.
Your live workplane was not inspected or altered. No upstream synchronization,
commit or push. New crank module is covered by the existing planetary directory
protection; its focused test is registered in the existing protection inventory.

Crank validation: 63 focused tests passed across eight files in 28.82 s
(core, crank, concentric, inspector, preview, examples, persistence and expansion).
Tests cover a connected bed-supported crank, minimum fluted rim/root connection,
unchanged gear meshes and IDs, single/concentric sampled motion, actual viewport
outer-ring transforms, worker-backed inspector interaction, native project and
3MF exports, example reload and invalid input rejection. An older expansion test
was corrected to assert preservation of the recipe's gap rather than the retired
0.20 mm default. Typecheck and whitespace checks passed. Logs:
`/tmp/planetary-crank-final-tests.log`, `/tmp/planetary-crank-typecheck.log`.
No production build, full application suite or live-browser validation was run.

## December 4 follow-up: insert examples into the current design

Make → Editable example projects now has Insert buttons for all six examples.
The worker still creates the native project package in memory; no download,
file picker or project replacement is shown. An editor callback imports the
package and uses native custom-shape placement/cloning helpers. New example
objects land 20 mm to the right of the existing scene bounds, grounded on the
base plane, with fresh IDs and selected together in one existing commit/undo
step. Existing geometry, workspace settings and project identity stay intact.

New `lib/planetary/insertExample.ts` remaps artwork source IDs and source keys,
preserves valid generated geometry keys, and gives incoming variables fresh IDs
and collision-free names. Product-family bindings retain 70 mm / 0.16 mm values
without reusing or overwriting the current design's variables. Existing variable
rewriting/evaluation is reused. Insertion guards against history-view/sketch edits
and project changes during import; the UI ignores a late worker result after
inspector unmount. Native editor history owns undo/redo, including variables.
Existing project assets are merged through native deduplication.

The insertion module is covered by directory protection; its focused test is
registered in the existing protection inventory. No changes to upstream sync
logic, commit or push. No actual insertion into Max's live workplane was made.
Current limitation: examples place on the base plane rather than a selected face
or rotated placement workplane. Generation/import still uses the existing native
package path in memory rather than introducing a second worker payload format.

Insertion validation: all 17 focused insertion/inspector/persistence tests passed
in 12.03 s. Covers all six examples, repeated insertion, placement, fresh IDs,
source associations, variable collisions and preserved values, editor callback
routing, cancellation on unmount, plus native project/3MF regressions. Typecheck
and whitespace checks passed. Logs: `/tmp/planetary-insert-tests.log` and
`/tmp/planetary-insert-typecheck.log`. No full suite, build or live UI edit.

## December 4 milestone: full assembled crank kit

Motion → Full crank assembly kit now creates a **separate** matching kit from
the current single-stage recipe. It uses a solid keyed sun; the original scene
object is not replaced. Kit reach (20–60 mm), grip diameter (14–16 mm), grip
height (8–30 mm), radial/key face clearance (0.15–0.40 mm) and sleeve total
axial clearance (0.20–0.80 mm) are editable before insertion. Defaults are
30 / 16 / 18 / 0.25 / 0.40 mm. Copied artwork uses independent snapshots;
new kit fit metadata is not marked physically tested. Make also includes
standard full-crank-kit and crank-kit-assembly examples.

Implemented physical parts:
- Existing eight-body planetary rotor, with a through hex socket in the sun and
  an external two-screw dock joined to the ring. Gear teeth remain native.
- A 6 mm thick base with four 5 mm fixing holes, a central support pedestal and
  keyed 10 mm-across-flats post. The stationary sun is positively keyed and
  retained by its large printed screw. The mechanism underside is 4 mm above
  the base; no moving ring or planet relies on rubbing on the base.
- Removable 4 mm arm, attached to the dock by two 6 mm printed screws. These
  give actual threaded engagement; the arm is not a visual overlap.
- Freely rotating sleeve on an 8 mm shoulder axle. A 4 mm printed cap seats
  on the shoulder, leaving the configured axial running gap around the sleeve.
- Four separate printable fasteners: sun retaining screw, two arm screws and
  grip cap. 6 mm fasteners use 2 mm pitch; the 4 mm cap uses 1.2 mm pitch.
  These reuse the native custom 90-degree thread profile and are **not ISO
  metric hardware**. Native Frame fastener helper now accepts the three fields
  it actually needs, permitting reuse without a second thread implementation.

Native worker example generation supports a supplied kit recipe. New protected
planetary modules `crankMount.ts` and `crankKit.ts` use existing native
box/cylinder/thread geometry, Manifold booleans, mesh helpers and project format.
The optional crank.kit recipe preserves keyed sun/dock regeneration without
changing gear component count/order. Actual threaded screws stay native editable
Thread objects. Each generated body must be connected and valid; assembled-pose
pairwise intersection validation rejects collisions with accessories or artwork.
No interference tolerance was widened.

Insert printable full crank kit gives eight top-level objects (15 independent
physical bodies including rotor parts), individually grounded, spaced in rows,
with screws head-down. Insert crank assembly study instead places them at their
assembled coordinates. Assembly study is a **static** fit view, not a print pose
or an accessory motion simulation. Kit rotors hide the ordinary play controls
because standalone accessory objects do not participate in the spinner preview.
The whole project saves with native .lyl; use ordinary editor export with all
kit parts selected for the full kit. The inspector's dedicated rotor export is
explicitly labelled rotor-only so it cannot masquerade as a full-kit export.
Insertion keeps existing objects and variables and uses the existing undo step.

Assembly: print the separated layout; seat the keyed sun on the base and fit its
large screw; fix the arm to the ring dock with the two coarse screws; slide on
the sleeve and tighten its cap onto the shoulder while leaving the sleeve free.
Hold the base or fasten it through its four holes. Test printed thread fit before
forcing engagement. No physical print of this new kit has been reported.

Limits: single-stage holding base only; the pre-existing concentric crank stays
available. No motor mount, load rating, bearing hardware, automatic multibody
accessory regeneration, or coupled assembly animation is claimed. Dimensions of
an inserted rotor can still be edited with native tools; matching standalone
accessories then need a fresh kit insertion. Recipe changes do not silently
reshape existing separate parts. Static intersection checks are not swept escape
proofs; additional test sampling does not establish exhaustive clearance.
The original decorated concentric print and the original live workplane are
unchanged. No synchronization, commit or push was run. Crank-kit tests were added
to the existing protection inventory; all new source modules fall under its
existing protected planetary directory.

Full-kit validation: 142 targeted tests passed across nine files in 31.69 s,
covering full-kit geometry, native thread/frame-fastener regressions, integral
crank regression, controls, repeated insertion, preview, examples and persistence.
Kit tests check connected solids; separate bed-grounded print parts; all assembled
pairwise intersections; both bounds of the requested dimensions/clearances;
eight samples over a complete crank revolution with the base/cap stationary;
independent sleeve rotation and axial obstruction by the shoulder/cap; positive
hex torque obstruction; thread engagement against a straight pull without
unscrewing; native save/reload/insertion; and 3MF containing all 15 physical
meshes. These are CAD/sample checks, not measured physical clearance or strength.
Final typecheck and whitespace checks passed. Logs:
`/tmp/planetary-kit-final-tests.log`, `/tmp/planetary-kit-typecheck.log`.
No full application suite, production build or live-workplane/browser edit.
Next: print the kit, verify screw fit and free sleeve rotation, then assess base
stability, crank comfort and joint wear before extending it to concentric mounting
or associative accessory regeneration/animation.

## December 4: Cranky fixed side drive — wrap-up checkpoint

User clarified that the input crank must stay at the side and drive the rotating
assembly through gears, then accept a motor. This implementation adds a separate
native fixed-input assembly; the previous integral/removable ring cranks remain.
No user live design was edited. User requested wrapping up at 17% usage remaining;
stop expanding scope and preserve this checkpoint for review.

Implemented:
- Fixed side shaft in two supported journals, with native involute pinion driving
  an external spur flange fused to the ring. Common transverse module and pressure
  angle, pitch-center distance and pair backlash use existing native Gear geometry.
- Keyed stationary sun, base, removable upper shaft support and printed fasteners.
  The support cap includes an optional partial pinion guard. It is not a fully
  enclosed mechanism; the mesh and planetary gears remain accessible.
- Removable D-keyed input crank retained by a printed nut, with shoulder axle,
  independently free sleeve grip and a native printed retaining cap.
- Printed slip bushings by default; selectable purchased 608, 625, 695, 623 or
  custom bearing dimensions. Purchased bearings are not generated as fake printable
  solids. Their dimensions and two-bearing requirement are listed in the BOM.
  Bearing journals use a nominal 0.02 mm diametral press allowance; outer seats
  have 0.20 mm diametral allowance. Actual race/seat fits need physical testing.
  Thin 3 mm printed journals/threads are experimental.
- Motor alternative: separate keyed two-interface coupling with two radial
  printed clamp screws and a removable supported motor faceplate. Shaft diameter,
  across-flat size, shaft projection, coupling-to-face gap, square bolt pattern,
  pilot, screw clearance and body width are configurable. Shaft engagement must
  be 4–10 mm. Defaults describe an editable geometry example, not verified
  compatibility with a purchased motor. Motor and its four appropriate mounting
  screws are user-supplied. Electrical motor control is outside this CAD feature.
- Optional concentric drive: two pinions on the same fixed shaft engage two
  external wheel flanges at separate heights. The upper flange is connected to
  the intermediate ring by a real annular web. This defines both ring speeds;
  inner sun stays keyed to the base. It does not pretend one free outer-ring
  input uniquely determines the intermediate ring speed. Native concentric body
  construction and Willis motion remain authoritative.
- Coordinated transient viewport motion: pinion shaft, crank/coupling, grip and
  caps follow the side input; both planetary stages follow their actual drive
  ratios. Play/pause, RPM, reverse, native pointer/keyboard dial, reset and
  exploded inspection reuse the existing RAF/store. No geometry rebuild per
  frame and no simulation transforms serialized or exported.
- Native sections provide configuration, fit, bearing and motor inputs, assembly
  steps/BOM, full-repeat sampled collision inspection, print layout and complete
  multi-body 3MF export. All parts regenerate together with Apply drive settings.
  Root/component IDs are retained by logical role; pose is preserved. Late worker
  results cannot replace a changed or unmounted assembly.
- Native examples insert directly: side-crank, side-crank-print, side-motor and
  side-motor-print. Fixed side-drive controls are also available from an existing
  planetary shape's Motion tab; this inserts a separate configurable assembly.
  These drives use their own parameters, not snapshots of current artwork.

Code: sideDriveModel.ts (configuration, dimensions, ratios), sideDrive.ts (native
mechanical solids), sideDrivePreview.ts, sideDriveAnalysis.ts and the native
SideDriveControls inspector. All reuse existing native gears, Manifold geometry,
Frame's printed-thread helper, workers, insertion, history, grouping and .lyl/3MF.
No new engine or synchronization mechanism. Protection inventory updated.

Collision inspection computes a conservative full integer-orientation repeat
from rational gear speeds (including both stages), then samples that interval.
The default is 97 poses, maximum 256. This is sampled coverage, not continuous
collision proof; bearings/motor hardware are excluded from the mesh check.
Print layout separates and grounds parts. Use supports as required for raised
crank beams, guards and compound shafts; no support-free print is claimed.
Check actual bed footprint before slicing large variants. Assembly state is for
inspection, not print-in-place manufacturing. All printed threads are native
custom profiles, not interchangeable ISO metric hardware.

Remaining practical validation: print and assemble, verify joint clearances,
crank comfort, bearing seats, shaft stiffness and specific motor compatibility.
No physical torque, RPM, durability, friction, safety or load capacity is claimed.
Conventional carriers/gearboxes and independent motor control are not implemented
by this side-drive work; do not call the entire original kinetic-platform roadmap
complete. Editing detached individual parts bypasses coordinated regeneration.

No upstream synchronization, commit or push. Existing crank, sketch symmetry,
extrusion repair and synchronization-tooling work preserved. See final validation
entry below and /tmp/side-drive-final-tests.log, /tmp/side-drive-typecheck.log.

Final side-drive validation: 40 focused tests passed across six files in 26.81 s
(side drive, existing inspector, integral crank, assembled crank kit, motion and
persistence). New tests cover complete manual/motor default static collision
checks, actual concentric generation, the frozen viewport's coordinated side
shaft and both ring transforms, reset without source-geometry writes, sampled
single-stage drive clearance and native print-layout project round trip with
all parts grounded. Typecheck passed. These are software checks, not physical
validation of every adjustable bearing/motor combination. Preserve logs at
/tmp/side-drive-final-tests.log and /tmp/side-drive-typecheck.log.
Native helper cleanup also keeps the retaining-nut clearance below thread depth
on the experimental 3 mm-journal/2 mm printed-thread option. Existing larger
crank fasteners are unchanged.

## Quick inspector cleanup — December 4, 2026

Planetary and fixed-side-drive actions now have scoped bordered button styling,
hover/focus states, consistent touch targets and primary-action emphasis. The
planetary export action spans the footer. Side-drive configuration is grouped
inside one collapsed Motion section; its own inspector scrolls independently.
Removed four misplaced side-drive example actions from the older crank-kit
section: they repeated the assembly-study label and belonged to the dedicated
side-drive builder / Make examples. The two actual crank-kit choices remain.
No geometry or live workplane changes. Nine inspector tests pass; typecheck
and git diff --check pass; local editor route compiles and responds HTTP 200.
This is a focused styling/grouping pass, not a full visual usability audit.

## Open print-export bugs — December 4, 2026

- **Unexpected Hilbert Curve top surface setting:** Max reports that Hilbert
  Curve arrived with the exported crank-kit 3MF in Bambu Studio; it was not a
  deliberate setting he chose for this test. Screenshot shows Top surface
  pattern = Hilbert Curve, top surface density = 100%, top shell layers = 5.
  Investigate exported metadata and Bambu's profile inheritance before assigning
  the cause. Do not assume a geometry-only export carries suitable mechanical
  print settings. Expected: no unexpected decorative surface override; any
  supplied print profile must make its settings explicit. Not yet investigated
  or fixed.
- **Accessories cannot be arranged independently:** exported complete crank
  print kit opens as one multipart object. Expected: independently arrangeable
  accessory objects, while the print-in-place planetary mechanism stays together
  with its original component positions and clearances. Fix export object/build
  structure without requiring the user to split and reassemble it manually.
  Not yet fixed.

Crank test print-setting requirement from Max: supports enabled, Tree type,
Top Z distance = 0.30 mm. Carry this into any supplied crank-kit slicer profile
and its print instructions. This is the requested test setup, not yet a
physically validated result or an implemented export-profile fix.

## Export correction milestone — December 4, 2026

Added optional per-mesh assemblyGroup to the existing native 3MF writer. It
creates separate build items for accessories and component assemblies for
registered moving mechanisms. The dedicated side-drive print export now uses
this, rather than wrapping the entire kit in a single assembly. Combined
calibration plates likewise preserve each coupon as its own arrangeable object.
Existing whole-assembly exports retain their previous behavior. All positions,
colors and manufacturing clearances are preserved; no geometry regeneration or
live workplane edit was performed. Existing exported files must be re-exported.

59 tests pass across threemfExport, planetarySideDrive, planetaryControls and
planetaryExpansion; typecheck passes. Includes minimum 60 mm manual kit export,
build-item/component structure, unique resource IDs and no scene writes.
Bambu Studio interactive re-import/arrangement remains to be confirmed.

Hilbert investigation: the exporter writes only the core 3MF model, relationship
and content-types files, with geometry/material metadata. It emits no Bambu
process profile or top-surface setting. Regression coverage asserts this.
Profile inheritance in the slicer is a likely source of the reported Hilbert
setting, not a proven reproduction. Do not claim we embedded or removed a
Hilbert preset. The inspector now explicitly tells the user to choose Monotonic,
Tree supports and 0.30 mm Top Z distance; process settings are not auto-applied.
Shared exporter and tests were already in the protection inventory; planetary
modules remain covered by the existing directory entry.

## Print-test packet milestone — December 4, 2026

Side-drive inspector now exports a ZIP containing corrected arrangeable 3MF,
exact recipe.json, print-setup.json checklist, assembly instructions/BOM and a
blank physical RESULTS.csv. Records requested Tree supports, 0.30 mm top Z,
Monotonic surfaces and no ironing as unverified starting settings. It explicitly
does not embed or automatically apply a slicer profile. Manual and motor assembly
notes are conditional; supplied hardware and external electrical control remain
clear. Eighteen focused side-drive/inspector tests and typecheck pass. No live
scene modifications. Existing exported files require a new export.

## Native calibration insertion checkpoint — December 4, 2026

Added Make → Calibration laboratory → Insert calibration coupons into design.
The existing worker calibration task now accepts optional project output while
preserving archive output by default. It reuses native .lyl import and example
insertion/history/remapped IDs; no new editor transport or download/reimport is
required. Coupons remain labeled native bundles in a separated layout with their
own recipes and axes. Regenerating a specimen replaces its embossed tag, stated
in the project description. 41 focused expansion/inspector/insertion tests pass;
typecheck and local HTTP 200 compilation pass. Added UI callback and shared worker
regression run pending below. No live workplane was changed.

Native calibration UI/worker follow-up: 53 tests pass across inspector and shared
geometry-worker suites, including project-output callback and unchanged source.

## Actual input-fit specimens milestone — December 4, 2026

Added side-drive Input fit calibration section and native side-fit project output.
Reuses buildSideDrive and its real shaft, lower printed bushing, keyed crank,
retaining nut, sleeve and shoulder cap at 0.15 / 0.25 / 0.35 mm radial running
clearances, with separate printed C value markers. Omits full base, upper support
and planetary bodies to reduce the material needed to compare input fits. Does
not rescale or approximate the interface geometry. Uses the same worker/example
insertion pipeline; each set is a detached native bundle, not a coordinated drive.

Only hand crank + printed bushings is supported. Purchased-bearing seats, motor
coupling, base support alignment and gear mesh still require their respective
full-kit tests. Thread clearances are fixed and explicitly not part of this sweep.
No physical-fit result is claimed. 26 tests across side-drive/examples/inspector
pass, including manifold/grounded physical parts, expected roles and labels,
monotonically increasing bore clearance and rejection of unsupported motor mode.
Typecheck passes. New function is inside the protected planetary directory;
shared worker/UI/example files were already covered. No live workplane edit.

## Physical-test evidence scope milestone — December 4, 2026

Manufacturing profiles now optionally record testedOn (recipe fingerprint,
diameter and height) when a user marks current settings physically tested.
Applying that profile preserves its original evidence while carrying clearances
in absolute mm. Changed recipes show an explicit warning that the prior test did
not verify the current design. Legacy tested profiles with no recorded geometry
remain readable and show an unknown-test-geometry warning. Color-only changes
and generated/export markers do not change the evidence key. Explicitly marking
a fresh physical test records the current recipe on save; no results are invented.
Native validation and local profile storage reuse the existing infrastructure.

19 focused inspector/axial/persistence tests pass, plus four persistence tests
including a new native evidence round trip, resized-design warning, unchanged
color evidence and malformed-record rejection. Typecheck and HTTP 200 editor
compilation pass. Earlier integrated export/calibration checkpoint passed 164
tests across 14 suites (/tmp/planetary-dec4-integrated-tests.log); evidence was
added afterward and checked with its focused suites. No live workplane changes,
upstream sync, commits or pushes. Newly exported kits/packets must be downloaded
again to obtain the corrected structure.

Exact compact first-print follow-up: 97 sampled assembled poses over the full
integer-orientation repeat pass with zero detected intersections for the actual
60 mm × 8 mm, module 1, 18-tooth pinion, 20 mm crank, 12 mm grip recipe. Includes
stationary base/supports and guard. Not continuous-clearance proof or measured
physical free play. /tmp/cranky-compact-motion-tests.log.

## Standalone Cranky library asset milestone — December 4, 2026

Cranky Side Drive now appears in Mechanics & moving parts and command search
(crank/cranky/handle/pinion/motor/gear/side drive). Creation uses the existing native
shape placement, worker transport, scene-change guard and history commit, directly
creating the full assembly rather than requiring a spare planetary source object.
66 catalog/worker/planetary tests pass, followed by 12 planetary tests including
native asset defaults and placement. Typecheck and HTTP 200 compilation pass.
No live shape was inserted by this implementation work.

## Parts list and main-toolbar export milestone — December 4, 2026

Parts list now counts actual printed bodies, planetary components, supports and
fasteners, distinguishes purchased bearings/motor/4 motor screws, and reports
nominal printed-thread diameters and engagement lengths. Nominal diameter is
explicitly not a commercial screw compatibility promise. Two real manual/motor
BOM tests pass, plus typecheck. Corrected the new packet's motor instructions:
the coupling is clamped to the input/motor shaft flats, without a nonexistent
retaining nut.

Ordinary main-toolbar 3MF export now expands print-layout side-drive bundles
into independent accessory build items and one registered planetary assembly.
Loose-hole handling remains in the existing pipeline. Registered gears bypass
general same-color merging so all eight components retain their identity and
relative positions; unrelated exports retain their normal color/boolean path.
STL/OBJ behavior is unchanged. Five real-kernel meshExportFile tests pass, including
the complete drive yielding 13 build items with eight registered gear components
and no scene mutation; typecheck passes. Added meshExportFile.ts and its existing
e2e test to the protection inventory. Bambu interactive re-import remains to be
confirmed; prior exported files are not retroactively modified.

## Direct native drive regeneration checkpoint — December 4, 2026

Apply drive settings now calls sideDriveOffThread directly, avoiding a native
project archive export/import round trip for every edit. Insert-copy still uses
the existing project insertion callback. Scene identity/recipe/child snapshot
checks, unmount guards, per-role deep ID retention, axis placement, history patch
and preview reset remain in place. Eleven inspector tests pass, including real
native worker-result application with stable child IDs and mechanical axis.
Typecheck passes. No performance timing claim is made; the removed packing/import
work is directly observable in the call path. Combined workflow checkpoint before
this optimization: 118 tests across seven suites passed.

## Bearing presets and projected footprint checkpoint — December 4, 2026

608/625/695/623 purchased-bearing recipes pass 13-pose coordinated geometry
checks with no printed bushings accidentally supplied. No purchased-bearing fit,
press-fit force, load or lifetime is physically verified.

Optional Show rotating footprints uses ephemeral motion state and the existing
viewport RAF. Drive outlines show ring/pinion footprint and manual crank/grip
sweep; motor body is excluded. Planetary outlines show nominal ring outside,
sun teeth and inner/outer planet-orbit boundaries, including both concentric
stages. Shared non-pickable line helpers are created once per viewport object,
not per frame. Their bounds are excluded from native bundle scaling. No helper
is part of WorkplaneShape, history, native files or manufacturing export.
These are projected nominal geometry footprints, not safe attachment envelopes,
vertical clearance, complete swept artwork volumes or collision certification.

Drive/motion suite passes 24 tests; planetary motion/inspector passes 18 tests.
Typecheck and local HTTP 200 compilation pass. Shared-helper drive follow-up is
recorded in /tmp/cranky-footprints-shared-tests.log. No user workplane changes.

## Artwork footprints and selected-drive inspection milestone — December 4, 2026

Planetary guides now add purple conservative radial bounds from actual generated
component meshes when artwork or an integral crank is present. Planet bounds
cover the orbit band of the largest modeled decoration; ring/sun bounds include
modeled protrusions. No source is trimmed or scaled. Twenty inspector/motion tests
pass; eight motion tests also verify nested guide bounds cannot scale geometry.
Typecheck passes. This is a conservative projected bound, not an exact swept
volume or proof of safe attachment placement.

Motion inspection now supports ring, sun and outer-ring input, with other inputs
held fixed. Native integer tooth-ratio arithmetic computes the full rigid-body
orientation repeat (including individually identified planet positions), rather
than treating one ring revolution as a full mechanical repeat. Make uses the
selected Motion input and 97 distributed poses across that repeat interval.
Direct function calls retain one-revolution sampling by default. Sample counts
are bounded to 1–256 and invalid inputs are rejected before CAD allocation.
Distributed sampling avoids sampling every pose at an identical whole-turn input
phase; it still can miss narrow collision windows. Preview RPM and nonzero
independent outer-ring speed do not define this inspection trajectory; the UI
states that unused independent inputs are held fixed. Changing the input clears
old inspection results; in-flight results from another selected input are ignored.

90 tests across cycle math, expansion, crank, inspector and worker suites pass.
Six distributed side-drive motion checks pass (default/compact plus all four
bearing presets). Typecheck passes. Shared worker payload accepts current
{shape, options} requests and legacy direct-shape requests. New motionCycle module
is covered by the planetary protection directory; added its test plus existing
inspector/example tests to the protection inventory. No live workplane edit,
upstream synchronization, commit or push.

## Manufacturing-aware viewport scale recovery milestone — December 4, 2026

Dedicated planetary and side-drive print exports now reject viewport-stretched
bundles instead of claiming their recipe clearances still describe that geometry.
Inspectors identify the mismatch and offer Restore generated size: restores the
source geometry's dimensions without replacing parts, changing recipe gaps or
running CAD. Native Design/drive parameter edits still regenerate normally.
Planetary tested-profile saving is disabled while geometry is not ready/unscaled.
General-purpose toolbar exports retain the ordinary scene-transform behavior;
this check protects the dedicated calibrated print paths, not arbitrary edited
geometry. Moving/rotating a bundle is not treated as dimensional scaling.

42 persistence/inspector/expansion tests pass; three focused UI/native-dimension
checks cover no-CAD recovery and print/assembled drives; three dedicated drive
export/packet checks pass, including stretched-shaft rejection. Typecheck and
HTTP 200 compilation pass. ShapeInspector now also applies its existing native
terrain-style panel sizing/docking to sideDrive roots. New helper is inside the
protected planetary directory. No live workplane changes.

## Manufacturing-profile selection consistency — December 4, 2026

Inspector manufacturing fields now follow selected-shape identity and actual
saved profile content (including undo), without resetting unsaved local notes
when a worker returns an equivalent metadata snapshot. Saving a fit profile also
updates its local evidence record. This prevents one spinner's printer/test notes
from being displayed or saved on another spinner. Nineteen inspector/persistence
tests and typecheck pass. No user profile values were changed by this work.

## Complete-kit structural integrity checkpoint — December 4, 2026

Side-drive dedicated export now checks expected part-role counts and planetary
component count. Missing small fasteners or planets block a complete-kit export,
with Apply drive settings offered to rebuild. It does not silently delete, repair
or otherwise modify existing geometry. Three focused export/packet tests and
typecheck pass. This is structural completeness, not certification of arbitrary
hand-edited mesh geometry.

## Independent axial-stop cartridge milestone — December 4, 2026

Mechanically distinct assembled spur architecture, with native involute sun,
planets and internal ring. Sun/planet face height stays exactly requested; no
shortening, scaling or helix-projected flank compensation is used. A 4 mm fixed
floor and 3 mm removable lid bound an independently selected 0.20–1.00 mm total
axial design window. Housing/retaining-post height changes with the window; tooth
flank compensation does not. Ring is part of the stationary housing. Sun is the
manual input through a finger opening; planets orbit without a carrier plate.
Three native printed 4 mm nominal / 1.2 mm pitch screws secure the lid. Receiver
threads share the screw's actual mouth/phase, verified by intersection checks.
Inspection windows are limited by half the planet root diameter and gear height.
This is not an exhaustive combined tilt/escape analysis or a physical fit result.

Make → Independent axial-stop test cartridge provides print/assembled insertion
and a ZIP with separate-object 3MF, exact recipe, raw AXIAL-PROBES.json, assembly
instructions and blank measured RESULTS.csv. The shared axial-translation probe
was factored out of the existing herringbone probes, preserving those results.
Probes test centered moving gears at zero, just inside each plane, and just beyond
it; the report explicitly does not call this measured printed free play.
Native gear geometry, frame fasteners, Manifold, worker transport, native project
serialization/insertion, history and export paths are reused.

Validated 0.20 / 0.30 / 0.50 mm design windows, unchanged full moving-gear height,
independence from flank gap, grounded print parts, native round trip and blank
measured results. Thirteen distributed sun-input poses over the repeat interval
include housing, lid and screw intersections; no detected interference. Initial
thread-mouth mismatch was corrected rather than relaxing collision tolerances.
Single-stage involute only; source artwork/crank and manufacturing test claims
are not copied. Printed friction, actual play, flex, tilt/escape, torque and
lifetime remain unverified. This is separate from the original captive
herringbone spinner, which retains its existing behavior.

## Native editable cartridge handoff — December 4, 2026

Fresh axial-cartridge examples now insert one native editable Axial Gear Cartridge
bundle, not detached snapshots. AxialCartridgeState version 1 and validated part
roles persist in .lyl; a deterministic generation marker blocks stale parameter
exports. Inspector edits regenerate in the existing worker with per-role stable
IDs, source-snapshot guards and mechanical-axis placement preserved. Full-height
gears, housing, lid and screws regenerate together. Structural completeness and
viewport scale checks protect the dedicated print export; Restore generated size
is available without CAD regeneration. No new standalone library entry was needed:
access remains Make → Independent axial-stop test cartridge on an ordinary
Planetary Gear System.

Assembled layout uses existing RAF motion with forced sun input / fixed housing;
only sun and planet wrappers move. Exploded inspection lifts lid and screws with
no scene/export mutation. Visible planet correspondence survives hiding another
planet. Print layout includes an AX value marker and separately arrangeable parts;
both dedicated and main-toolbar 3MF exports emit independent build items. Actual
glyph bounds determine root dimensions to avoid text-marker-induced stretching.
Test packet regenerates a clean layout from settings; unsupported manual mesh
edits are not copied into that packet. Ordinary native save keeps current geometry.

Verification checkpoint: 90 tests across six focused suites passed; six real-kernel
meshExportFile tests passed; typecheck passed. A nine-test cartridge follow-up
covers hidden-planet correspondence. Final round-trip/export-marker check and
last typecheck are recorded in /tmp/planetary-native-cartridge-handoff-tests.log
and /tmp/planetary-native-cartridge-handoff-typecheck.log. Editor compilation
responds HTTP 200. No live workplane changes, upstream sync, commit or push.
New model/geometry modules are under protected lib/planetary; added the cartridge
inspector and cartridge unit suite to the existing protection inventory. Broader
full-application test suite and physical print/import validation were not run.

User check-in: finish this milestone at 24% remaining and stop for review. Suggested
review: insert assembled kit from Make, play/reset/explode, change total design
window and Apply, then switch to Separate print parts and export 3MF. Re-export
older crank files to obtain corrected object structure. Await physical feedback
before claiming fit, free play, retention or spin performance. Remaining larger
roadmap items include conventional carrier gearboxes, motor/attachment integration
for this new architecture, removable artwork connectors, stacked stages and
optional tactile mechanisms. Do not start another milestone before the check-in.

### Dec 4 — cartridge inspection and axial-window visualization

Completed the user-approved small visual milestone at the 12% check-in. In an
assembled Axial Gear Cartridge, Motion and inspection now has **See through
housing & lid**. It fades only the fixed housing and lid to 12% of their normal
opacity while retaining gear colors and existing sun-driven motion. Reset and
inspector cleanup restore the original appearance. Materials are cloned once
per viewport object, with shared-cache flags removed, so unrelated objects stay
opaque. This is ephemeral preview state; no source geometry, serialization,
export, or live project/workplane was changed by this work.

A labeled cross-section diagram in the same section displays the **applied**
axial window, the centered half-gap above/below, unchanged full gear height and
lid/floor stops. Gaps are explicitly enlarged in the schematic. Unsaved draft
changes do not mislabel the current geometry; Apply updates the diagram and CAD.
The centered split is a design pose, not measured or guaranteed printed play.

Review: select an assembled cartridge, expand Motion and inspection, enable
See through housing & lid, then Play. Reset returns opaque manufacturing pose.
Try changing Total axial design window and Apply to compare the applied readout.
Print layout intentionally has no ghosting control. Physical fit remains untested.

New user feedback: Bambu Studio displays “The 3mf file has invalid config, load
geometry data only”; user reports the geometry loads and settings appear correct.
Logged as an unresolved import/config compatibility issue, not a confirmed fix.
The exporter does not embed a Bambu slicer process preset; apparent settings may
be inherited. Keep the previously requested tree supports, 0.30 mm top-Z and
surface-pattern checks in the manual print checklist. No new physical-print
validation was reported for this cartridge.

Verification: 35 tests passed across cartridge geometry/preview, motion preview
and inspector controls. Tests cover actual cartridge ghost bindings, material
isolation/restoration, unchanged source data and applied diagram updates. Editor
compilation returned HTTP 200; final typecheck and diff whitespace checks passed.
Logs: /tmp/planetary-inspection-final-tests.log and
/tmp/planetary-inspection-final-typecheck.log. No upstream synchronization,
commit, push or live-workplane mutation.

### Dec 4 — one-click cartridge inspection views

Completed the next user-approved quick UI improvement at the 7% check-in:
Motion and inspection now offers Solid assembly, See inside and Exploded parts.
Each pauses playback and preserves the current gear angle. Solid returns to opaque
and zero explosion; See inside uses transparent housing/lid at zero explosion;
Exploded uses opaque parts at 10 mm preview explosion. The matching preset is
visibly highlighted and exposes aria-pressed. Print layout and unapplied geometry
disable these actions. Existing Reset still restores the zero-angle solid pose.

No project, live workplane, source geometry, export settings, or persisted preview
state was changed. Verification: all 17 inspector tests passed, including preview
preset state, angle preservation, source immutability and no regeneration calls;
typecheck and git diff --check passed. Logs:
/tmp/planetary-inspection-presets-tests.log and
/tmp/planetary-inspection-presets-typecheck.log. No physical claims or new
manufacturing features. Remaining print and Bambu compatibility limitations above
still apply. Stop here for user review with usage nearly exhausted.

### Dec 4 — pending axial-window comparison

Completed another user-requested bounded inspector improvement. Editing Total
axial design window now shows Current and Proposed bars on the same 1 mm scale,
plus the exact increase/decrease in lid-stop height after Apply. The comparison
appears only for a pending axial change and disappears once applied. The existing
cross-section remains labeled with applied geometry. Gear height and flank fit
are unaffected by the axial edit; no measured free-play claim is made.

Verification: 17 inspector tests passed, including a pending .30 -> .50 mm edit
showing +.20 mm lid-stop rise while current geometry stays .30, then comparison
removal after Apply. Typecheck and git diff --check passed. Logs:
/tmp/planetary-axial-comparison-tests.log and
/tmp/planetary-axial-comparison-typecheck.log. No live workplane changes, upstream
sync, commit or push. Existing physical-print/Bambu import limitations remain.

### Dec 4 — visible motion on the actual Cranky drive

User clarified that the next visible feature must improve the actual mechanism,
not the optional axial test cartridge. Added one-click Run crank (Run motor
preview for motor configurations) and Reverse crank/motor preview to the native
assembled side-drive inspector. Run enables motion arrows and closes preview
explosion; pause preserves the pose; Reset hides the arrows and restores angle0.
The separate Show motion arrows checkbox allows manual visibility control.

Three non-pickable colored arrow pointers track the existing exact kinematics:
orange input shaft/crank angle, blue driven inner-ring angle, green planet carrier
orbit angle. They use a projected top-view plane and draw through parts so users
can follow rotation; they are not torque vectors, collision envelopes or printed
parts. Concentric stages retain their existing coupled motion; the blue/green
arrows describe the inner mechanism. Geometry is built once per viewport binding,
with only transforms/visibility updated during playback. Guide resources belong
to the viewport scene and are excluded from stationary explosion layers. Native
CAD, serialization, export geometry and user live workplane are unchanged.

Review: select an existing assembled Cranky side-drive kit, open Motion,
validation and export, click Run crank, then Reverse crank. Use a top/oblique view
to see the orange/blue/green pointers. Separate print layout must be switched to
assembled and applied before coordinated playback is available. No insertion,
workspace replacement or automatic regeneration was performed for the user.

Typecheck passed and editor compilation returned HTTP200. Focused geometry,
preview and inspector test results are recorded below when complete. Existing
physical testing and Bambu import/config limitations remain unchanged.

Final Cranky motion-arrow checks: 50 tests passed across side-drive native
geometry/preview/export, motion preview and inspector controls. Native concentric
preview test checks all three arrow rotations against sideDriveMotion, visibility
reset and exclusion from stationary layers; inspector test checks run/reverse/
pause/reset without source edits or worker calls. Typecheck and git diff --check
passed. Logs: /tmp/cranky-motion-arrows-tests.log and
/tmp/cranky-motion-arrows-final-typecheck.log. Editor HTTP200. No physical print
validation or manual visual acceptance claimed. No live workspace mutation.

### Dec 4 — actual Cranky speed dashboard, 3% quick win

Added a compact color-matched Preview speeds table to the assembled side-drive
inspector: crank/motor input RPM, driven ring RPM, and planet-orbit RPM. Values use
the applied recipe and existing sideDriveMotion kinematics, not pending draft
settings. Speed and reverse controls update the signed values; running/paused is
explicit and paused values remain configured speeds. Planet orbit is distinguished
from tooth spin. Positive/negative denote opposite directions, without assigning
an ambiguous camera-dependent clockwise convention. Concentric values describe
the inner mechanism, matching the previous blue/green motion arrows.

No CAD regeneration, export or serialized metadata changes; live workspace was
not touched. All 18 inspector tests passed, including signed input readout update
when reversing and unchanged source geometry/worker call count. Existing model
unit tests cover the reduction ratios. Typecheck and git diff --check passed.
Logs: /tmp/cranky-speed-readout-tests.log and
/tmp/cranky-speed-readout-typecheck.log. These are calculated animation speeds,
not physical motor speed/load/torque predictions. No new print validation.

### Dec 5 — feature-first overnight continuation: Cranky artwork

User explicitly prioritizes useful feature development over additional calibration
print generators and authorizes continuing between milestones without waiting.
Do not mutate the user's live workplane, sync upstream, commit or push.

Completed native Cranky artwork: existing sketch/SVG/text/object source snapshots,
linked refresh, target selection (stationary base/sun, driven rings, individual or
repeated planets), face, join/cut, transforms, fit-to-face, replace/select source,
independent-copy and remove. No new calibration model. Regeneration retains
component identities and placement; linked refresh uses the side-drive worker and
sideDriveAxis placement math. Ordinary planetary attachments now also exclude
Cranky/cartridge assemblies as recursive sources. Source data and placement stay
unchanged. Missing sources retain snapshots and block the dedicated export until
resolved/rebuilt. Artwork must join a single connected body and initial overlaps
against crank/support/gear solids are rejected. Motion collision inspection remains
sampled, not continuous certification.

Side-drive artwork sources use native archive source nodes/assets, not a bespoke
file format. Dedicated 3MF preserves decorated gear bodies in their registered
mechanism and accessories as independent objects. Stable generated markers reject
stale decorated exports; old undecorated projects remain compatible. Source IDs
are remapped on example insertion. Protected new inspector and unit suite.

Checks: initial 35 tests across artwork, inspector, persistence and insertion;
follow-up 49 tests across artwork, inspector and existing expansion/reference
flows; typecheck passed. Logs /tmp/cranky-artwork-tests.log,
/tmp/cranky-artwork-final-tests.log, /tmp/cranky-artwork-final-typecheck.log.
Review: select native Cranky, expand Artwork on this drive, choose a small existing
solid, Add artwork to drive, choose target, Fit artwork to target, Apply drive
settings; Run crank. Very large figures may need manual placement and full-motion
inspection. No physical fit/performance claims, no live project changes.

### Dec 5 — Cranky speed/reduction choices

Completed Slow display / Balanced drive / Faster display presets and exact
18–40-tooth input pinion choices. Current native common-module ring sizing stays
authoritative. Preview shows real input turns per ring turn, per planet orbit,
shaft spacing and speeds (including outer ring where enabled); Apply rebuilds
pinion shaft, base/support locations and both concentric pinions together. Explicit
note that differently geared printed shafts/bases may not interchange. Candidate
calculation reuses one solved mechanism rather than solving CAD per dropdown row.

Twenty-three focused tests passed across ratio and inspector suites; initial
typecheck passed. Logs /tmp/cranky-ratios-tests.log and
/tmp/cranky-ratios-typecheck.log. No new calibration models or live workspace edits.

### Dec 5 — removable keyed artwork mounts

Completed an actual interchangeable connector option in Cranky artwork. Enable
Removable keyed artwork mount on a front-mounted planet (individual/repeated,
inner/outer) or fixed base. Uses an integrated 8 mm across-flats hex post, 16 mm
socket pedestal, 7 mm post rise and 9.25 mm artwork mounting-face rise. One native
4 mm cross screw, 5.2 mm threaded length, threads through matching side receivers
in cap and post; shared native mouth/phase. Its side access leaves the top free
for artwork. Socket radial allowance .15–.40 mm, default .25; fixed interface
sizes enable swapping ornaments. Screw receiver orientation must align with the
post; it is not an arbitrary six-position locking system.

Assembled layout nests gear/post + ornament/socket + screw under the real moving
component. Print layout retains the post on the gear, separates ornaments and
screws as arrangeable root objects, and grounds each. No shortening/scaling gears.
Only front Join operations with zero axial offset are supported for these mounts.
Ring and sun removable adapters are not implemented. Planet root face must fit
the post; excessive offset or small roots are rejected. One mount per component.
Static checks flatten the connector assembly and reject actual intersections;
source/figure sweeps still require sampled inspection and physical checking.

Native source-asset save/load and coordinated preview work with mounted parts.
Completeness checks count connector parts in either layout; BOM and packet
instructions include connector pieces and assembly access. No physical fit,
strength or durability certification, and no calibration-print milestone added.

Checks: initial seven mount/artwork tests passed; follow-up 32 tests across
artwork/mounts, inspector and ratios passed. Includes six repeated connectors,
25 independent print objects (one registered mechanism plus accessories), stale
and missing-part export rejection, native roundtrip and moving planet wrappers.
One multi-build inspector test exceeded its original 5s limit under native CAD;
changed that test's timeout to 30s, consistent with other native assembly tests.
No assertion was removed. Typecheck passed. Logs:
/tmp/cranky-mounted-artwork-checked-tests.log,
/tmp/cranky-mounted-artwork-final-typecheck.log.

### Dec 5 — stationary display backdrop and actual kinetic example

Completed optional native display panel on Cranky: adjustable width40–220,
height40–160, thickness3–8 mm; broad rear landing joined into the base, two lower
reinforcing ribs, four actual 4.5 mm transverse mounting holes. Fixed panel is
behind the ring, not a fake animated output. Existing source artwork can join the
panel as part of the fixed base; source orientation comes from its production
geometry. No separate panel hardware or purchase compatibility is implied.

Added cranky-kinetic-display native example: real side-crank assembly, six
removable keyed star badges, fixed backdrop and raised CRANKY title. Separate
editable native star and text sources remain linked. Insert from Cranky's
Stationary display backdrop section, or Planetary Make / editable examples.
Insertion uses existing worker/project import/history and places the example
beside the design only when user clicks; no live project insertion was performed.
Use the selected Cranky kit's dedicated export, not all editing source objects.

Validation: three backdrop tests check connected body, four actual open holes,
stationary preview, grounded print base and dimensions. Thirty-one tests passed
across example/display/inspector suites, including native source links and nine
distributed sampled poses of the assembled kinetic example with no intersections.
This is sampled validation, not exhaustive collision or physical performance
certification. Typecheck passed before the last UI/test additions; final checks
will follow. Logs /tmp/cranky-display-tests.log,
/tmp/cranky-display-example-tests.log, /tmp/cranky-display-example-typecheck.log.
Dedicated generated markers now also protect new undecorated changed-parameter
kits; legacy undecorated files without markers remain compatible.

### Dec 5 — motor slots, print-copy export and artwork sweep guides

Completed motor faceplate refinement: optional ±0–6 mm square-pattern adjustment,
four actual radial capsule slots formed from native cutter solids. Plate width
preserves edge material; validators reject pilot-wall loss and proximity to the
faceplate support screws. Uses actual user-entered motor/shaft/pilot dimensions,
not a claimed compatible-motor preset. Add washers and correct purchased screws.
Five motor-slot/ratio checks passed (after correcting a test fixture that already
failed the preexisting nominal flange validation). Logs:
/tmp/cranky-motor-slots-checked-tests.log,
/tmp/cranky-motor-slots-final-typecheck.log.

Completed Export print copy 3MF from an assembled Cranky. Generates transient
print layout through the existing worker, preserves the user's assembled source
and motion pose, checks stale async results before download, and exports the
existing independent-accessory/registered-mechanism structure. This regenerates
from applied parameters and excludes manual generated-mesh edits; UI states that
explicitly. A focused native export/inspector test passed. The packet's recipe
now excludes generatedFor (internal stale-generation marker, not a design input).

Removable connector IDs now survive nested assembled / independent print layout
changes through explicit attachment keys and shared native identity retention.
The rotating footprints overlay includes conservative actual-body bounds for
rings and decorated planets, including socket/screw assemblies. Nominal crank
and pinion circles remain. Purple lines are radial projection bounds only,
excluding stationary scenery, motor body and vertical/tilt clearance. Existing
sampled motion inspection remains the collision-check path.

Integration checkpoint: 117 tests passed across eleven planetary/Cranky suites;
21 additional artwork/preview tests passed after actual-body sweep guides. Six
real-kernel main-toolbar meshExportFile tests passed. Typecheck passed. Logs:
/tmp/cranky-overnight-final-tests.log,
/tmp/cranky-artwork-footprints-tests.log,
/tmp/cranky-overnight-export-e2e.log,
/tmp/cranky-artwork-footprints-typecheck.log.
The first combined run caught marker leakage into recipe.json (fixed) and an
existing native archive test exceeded its 5s limit under load; that test now has
30s with assertions intact. Final combined run used two workers to share CPU.

### Dec 5 — original spinner grip styles

Completed Soft scallops, Spiral flutes and Polygon grip on ordinary Planetary
Gear System, Design / Outer grip. Native radial deformation affects only the
outer boundary; all tooth vertices and sun/planet cached meshes remain unchanged.
Grip removal reserves 1.6 mm rim material including both first/upper edge relief.
Polygon facet count must leave that material; insufficient facets are rejected
rather than making a false clipped polygon. Spiral advances one flute pitch over
the full height; scallops use smooth rounded recesses. Existing smooth/fluted
styles remain supported. Deep legacy flutes are now bounded by the same combined
edge-relief wall budget; no existing saved mesh is automatically regenerated by
this change alone.

Four native grip checks passed (manifold connected body, unchanged tooth vertices
and cached moving gears, bounded removal, invalid facets rejected). Test code was
corrected to inspect cached mesh references rather than bundle wrapper identity
and to reduce large vertex arrays instead of spreading them into Math.max.
No production geometry assertion was weakened. Final UI/ordinary-generator
regression checks and handoff typecheck are recorded below when complete.
No new calibration-print generators or physical print claims in this continuation.

### Dec 5 — final feature-pass handoff

Final checks are green. Combined Cranky/planetary integration: 117 tests across
11 suites. Artwork-aware footprint follow-up: 21 tests. Final new-grip/inspector
follow-up: 27 tests (23 inspector + 4 grip) passed. Existing expansion (25) and
persistence (5) suites also passed in the preceding grip integration run; the
only failure there was the newly added test polling React state inside async act,
fixed by using the existing debounce-wait test pattern. No production timing was
changed. Mounted preview follow-up explicitly verifies both ornament and screw
are descendants of the animated planet wrapper; passed. Six real-kernel toolbar
export tests passed. Final typecheck and diff whitespace checks passed; editor
server compiled and returned HTTP200. Protection inventory JSON parsed correctly.

Final logs:
- /tmp/cranky-overnight-final-tests.log
- /tmp/cranky-artwork-footprints-tests.log
- /tmp/planetary-grips-handoff-tests.log
- /tmp/cranky-mounted-preview-handoff-tests.log
- /tmp/cranky-overnight-export-e2e.log
- /tmp/planetary-overnight-handoff-typecheck.log

No full unrelated app test suite or manual Bambu/browser/physical acceptance was
claimed. No live workplane modifications, upstream synchronization, commits or
pushes. Existing unrelated tracked and untracked work was preserved.

Next actual feature priorities: optional removable/disengageable tactile clicker,
conventional carrier/output-shaft gearbox, then physically coupled stacked stages.
Do not resume axial cartridge polishing or create more calibration print variants
without a concrete need from Max's physical feedback. The completed display
example is the easiest morning review path; all new manufacturing interfaces are
prototype starting fits until printed. Keep normal flank default .16 mm and manual
Tree / .30 mm top-Z guidance. Bambu invalid-config warning remains unresolved.

### Dec 5 — compact crank physical print feedback

Max reports the previously exported crank kit printed in very good shape overall,
with some tolerances needing adjustment. He now reports its nominal 0.16 mm flank
gap feels looser than earlier planetary prints and asks whether the thinner gears
could explain it. Recorded compact recipe is 60 mm diameter / 8 mm face height;
prior thicker successful reference was reported at 15 mm. Do not treat perceived
looseness as a measured clearance or confirmation of a particular cause. Possible
contributors to separate in video: gear rocking/tilt from shorter face engagement,
rotational backlash across the extra external pinion/ring mesh, and input journal/
bushing movement. No tolerance defaults or geometry changed from this feedback.
Await video and identify the moving interface before choosing targeted changes.
The original editable model may have been altered/deleted; Max retains the 3MF.
Exact standalone-export clearance overrides are not independently established;
recorded defaults were .16 mm normal flank and .25 mm shaft/bushing clearance.
Use surviving geometry or recipe.json if available to establish the printed case.

### Dec 5 morning — clicker and supplied Sasquatch artwork (in progress)

User authorized the suggested feature work and supplied original SVGs; he is also
placing them on the workplane. Do not alter that live scene during development.
Keep .16 normal-flank and .25 bushing defaults unchanged pending physical video.

Implemented optional Cranky Click or quiet module: native in-plane flat serpentine
spring, rounded tooth follower, raised base dock, two native 4 mm × 9 mm screws
and matching 3 mm slots. Quiet shifts the complete pawl 3 mm out of the existing
external tooth track. Physical action requires loosening both screws, sliding,
and retightening; modeled settings do not move the real part. Module is removable.
Click-mode engagement .10–.40 mm, spring band1.0–1.6 mm; default .20 /1.2, initially
quiet. Native base/worker/serialization/layout/completeness/BOM/export paths reused.
No gear fit or tooth geometry changes. Spring force, sound, deflection, wear and
life are not simulated/validated. Coordinated inspection records designed elastic
tip contact separately; ordinary rigid-body clearance checks still show it.
Only the actual externally driven tooth-track part is marked; only intersections
within the bounded tip region can be classified as expected flexible contact.
No blind pawl/ring collision exemption. Static construction and motion sampling
reject contacts elsewhere. Early native-ID matching was replaced with an explicit
track marker because restoreGroupedChildren makes fresh derived IDs.

Supplied artwork found in saved files: ninja-sasquatch-running.svg,
mountain-range-01.svg and pine-tree-01.svg. Download helper could not discover
prepare_materialize; full SVG source text was read successfully instead, with no
missing lines. Original SVG text retained under public/assets/planetary-artwork.
No Library source was edited. Native SVG importer compiled the curves once for
DOM-free geometry workers; reproducer tests/tools/buildSasquatchArtwork.tool.ts,
source strings sasquatchArtwork.ts, native import meshes sasquatchSources.ts.
Sources in examples support normal geometry transforms/replacement and linked
refresh; these compiled SVG-derived sources are not claimed exact editable CAD
curve sketches. Max's own imported workplane sketches can replace them normally.

Implemented Insert Sasquatch scene: six removable keyed Sasquatch badges, fixed
mountains/pines/title backdrop, linked source objects, clicker initially quiet.
Native .lyl source asset roundtrip and 13 sampled quiet poses pass. The user's
workplane and original art sources are unchanged. Initial 7 clicker/scene tests
passed; final UI/marker/counterrotation checks still running.

Also implementing Insert counter-rotating Sasquatches using real coupled stages:
inner and outer planet-body spins oppose one another. Rings themselves have the
same drive direction. Figures are engraved inside gear root faces, avoiding raised
ornaments intersecting the upper pinion. Actual geometry/motion test pending;
do not claim this variant finished until tests pass. Motor/force/physical-fit
certification is not implied by either scene.

### Dec 5 morning — completed clicker and two Sasquatch scenes

Completed the morning feature package. The earlier in-progress section is now
superseded: clicker, supplied-artwork scene and counter-rotating variant passed
native geometry, UI, persistence, motion and export checks. No live workplane
insertion or modification was performed in this continuation; Max is placing his
own original sources separately.

Review:
- Native Cranky → **Click or quiet** → Add removable spring clicker → Apply.
  Quiet is the default. Change Clicker position / Apply to inspect engagement.
  On the print, loosen both screws, slide 3 mm radially and retighten. Entire
  spring module can also be removed; the optional dock stays on that printed base.
- **Stationary display backdrop → Insert Sasquatch scene** inserts a new native
  scene beside the design only when clicked: six removable Sasquatch badges,
  mountains, pines, raised title, side crank and disengaged clicker. Five top-level
  objects include four linked source objects. Sources can be resized, oriented
  or replaced with Max's own imported workplane sketches/SVGs through Artwork.
- **Insert counter-rotating Sasquatches** uses a 120 mm outer stage. Inner/outer
  planet-body spins oppose; rings themselves share a drive direction. Figures
  are engraved inside each planet root face with 1 mm radial margin, leaving
  clear space for the upper drive pinion. The speed table now distinguishes
  planet spin from orbit and shows the outer stage's rates and opposing spins.
- **Export print copy 3MF** preserves the assembled source/pose, keeps planetary
  bodies registered, and exports independent accessories, ornaments and clicker.
  Single-stage Sasquatch kit: 28 build objects (one registered mechanism plus
  accessories). Plain clicker kit: 16. Source editing objects are not print parts.

Mechanical fixes/checks: the clicker dock has a 0.75 mm radial relief following
the real external tooth-tip envelope; the first larger-stage test caught a dock
corner in that sweep, and geometry was fixed rather than broadening exclusions.
Designed elastic contacts are allowed only between the marked actual tooth track
and rounded tip, within the bounded tip region. Incorrect bodies and out-of-zone
intersections remain collisions. Quiet geometry has no tip contact. Click mode
records tip intersections separately; no force, sound or elasticity simulation.
Motion inspection now normalizes rigid placement/reflection into the native
mechanism frame and rejects stretched gear assemblies. A rotated/lifted/mirrored
fixture has the same contact classification without source mutation.

Native source/scene typecheck passed. 116 tests passed across seven focused suites
(clicker, supplied scenes, controls, existing drives, insertion, examples, workers),
then two band-width endpoint checks and a full Sasquatch clean-print export test
passed. Seven real-kernel toolbar-export tests passed, including independently
arrangeable spring and screws. Whitespace and protection JSON checks passed.
Logs:
- /tmp/sasquatch-morning-integrated-tests.log
- /tmp/clicker-band-limits-tests.log
- /tmp/sasquatch-print-export-tests.log
- /tmp/sasquatch-clicker-export-e2e.log
- /tmp/sasquatch-clicker-handoff-typecheck.log

Printed fit, spring force/life, wear and sound remain unverified. No .16 normal
flank or .25 bushing default changes, no new calibration-print generators, no
claimed Bambu config fix. Await Max's existing-print video before fit tuning.
Stacked mechanisms and conventional carrier/output-shaft gearbox remain future
architecture work. No upstream synchronization, commit or push; unrelated work
and the live design were preserved.


## December 5 — UX handoff

Completed the inspector/navigation milestone described at the top of this file.
Validation: **54 tests passed** across planetaryControls, groupMarks,
planetarySideDriveArtwork and planetaryInsertExample; final **typecheck passed**;
`git diff --check` passed. Tests exercise explicit native-worker updates,
component identity/axis retention, unchanged-update no-op, pending drafts/discard,
keyboard tabs with matching panels, the footer outside the scrolling container,
late-result rejection after selection changes, and native bundle recipe/role
retention. Existing source-artwork and example-insertion checks also passed.

A temporary static rendering of the actual Cranky controls and current stylesheet
was checked at a 1280 × 720 viewport with a 350 px inspector. Scrolling the long
Drive page left its Update bar at the panel bottom (footer bottom 703 px versus
720 px viewport); navigation stayed visible. This validates the layout fixture,
not a full live-project browser interaction test. Temporary fixture/test file,
browser tab and HTTP server were removed/closed. The user's live Chrome design
was not edited, exported, regenerated or replaced.

Remaining UX scope: already-detached bundles cannot recover missing native
recipes automatically; draft settings are inspector-local; manual generated-part
edits survive Done/back-navigation but are replaced by explicit Update. Very
small/mobile viewports and complex tilted/manual bundle-edit workflows still
need broader interaction testing. Cranky exposes only supported coordinated
gear settings, not all standalone tooth-profile controls. Existing physical
fit, Bambu profile warning and motor/carrier/stacking limitations remain.
No sync, commit or push. All prior repository work preserved.


## December 5 — native UX refinement handoff

Compared actual Cranky markup against an actual native FaceToolPanel using the
current stylesheet in temporary side-by-side browser fixtures, including Light,
Dark and Graphite. Confirmed native tab/active/action treatment, source-first
Artwork and the pinned footer after scrolling Print. These were isolated
rendering fixtures, not live-project edits. The source browser workplane was
not opened or changed. A 240 px-wide Graphite fixture was checked too: Print had no horizontal
body overflow, the active tab scrolled into view using native tab behavior,
and the footer remained at 703 px within the 720 px viewport.

Validation: the existing planetary inspector + group marks suites passed
35 tests; final planetary inspector + Graphite suites passed 35 durable tests,
plus one temporary rendering-fixture check. Typecheck and diff whitespace checks
passed. Existing native worker, undo/placement and stale-result tests remain in
place. The temporary fixture generator is removed after visual verification.

Native styling does not mean complete product-wide integration: these newer
mechanism labels remain English-only, and source/geometry edits still follow
the existing explicit Update workflow. No new automatic recovery for already
ungrouped or metadata-free geometry. Broader live-project interaction and
mobile checks remain beyond these isolated rendering checks.

## December 8 — measured mechanical mesh conversion

[Measurement and validation](planetary-performance-2026-12-08.md): ordinary
changed-reach forest Updates improved from 6.338 s to 5.427 s median in three
paired isolated builds after Ollama stopped. `mountObjectSolid` reuses native
world-space imported-mesh reading with exact mirrored winding and a full fallback;
`kitMesh` expands triangles into a preallocated array. No geometry, fit or motion
rules changed. All compared geometry hashes match; 123 focused tests and typecheck
passed. Same-state forest timing was noisy; these are builder timings, not browser
latency. Native welding/reconstruction and exact CSG/clearance queries remain the
largest costs. No persistent solid cache or worker framework was added.

## December 8 — bounded stationary-solid reuse

[Follow-up measurement](planetary-scoped-solids-2026-12-08.md): carrier-display
clearance checks now retain stationary reconstructed bodies for one invocation,
with lazy allocation and finally disposal. Forest mounts fall 443 → 428; all
collision pairs/thresholds remain. Warm forest median 5.460 → 5.239 s; isolated
changed-reach repeat 5.264 → 5.104 s. All 21 paired geometry hashes match; 25
focused tests and typecheck pass, including error cleanup. Earlier optimization
is preserved as a verified recovery patch (Git metadata is read-only, no commit).
Broader native CSG retention is deferred because mesh quantization/placement
boundaries require separate equivalence work. No global solid cache was added.

## December 8 — mechanical performance session closed

Both measured optimizations, regression sources, raw timings/outliers and recovery
patches are preserved in the [closeout](mechanical-performance-closeout.md).
Final production source matches the completed checks; closeout changes only docs
and evidence. Further mechanical optimization is deferred until a demonstrated
user-facing need. Start a fresh conversation for the separate
[picture-frame decoration objective](frame-decoration-handoff.md); no frame
implementation has begun. AGENTS.md remains unchanged.
