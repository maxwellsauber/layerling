# Layerling: Ultimate Planetary Gear & Kinetic Mechanism Generator

## Mission

Build an extraordinarily capable, native Planetary Gear System generator in my existing Layerling fork.

This should be the foundation for creating exceptionally satisfying print-in-place planetary gear fidget spinners, functional gear mechanisms, customizable moving products, kinetic artwork and original mechanical assemblies.

The primary experience must be effortless: someone should be able to generate a mechanically valid, customizable, hardware-free planetary spinner within seconds.

The advanced experience should provide extraordinary creative and mechanical freedom.

The user must be able to attach existing sketches, SVGs, text, generated shapes and arbitrary 3D objects to the front, back, middle, individual gears, rotating components and stationary structures.

This is not merely a gear-shaped STL generator.

It is a parametric kinetic design platform.

Above all, the spin must be MOST excellent.

## 1. Repository context and development rules

We have just completed synchronization with Layerling 1.191.0.

The upstream integration passed all 9,279 tests across 989 files, typechecking and production build validation. Our CAD runtime has been updated to OCCT 5.24.1.

Our fork already includes substantial custom functionality, including:

- Global Variables and expressions.
- Design Variants.
- Parametric sketch constraints.
- Associative geometry references.
- Complex SVG-based generators.
- Frame and shadowbox generators.
- Custom mechanical connectors.
- Exploded views.
- Custom shape inspectors.

Upstream Layerling also provides significant existing gear and mechanical functionality.

Inspect the actual repository for reusable implementations of:

- External gears.
- Internal gears.
- Involute and rounded tooth profiles.
- Spur gears.
- Helical gears.
- Herringbone gears.
- Gear backlash.
- Gear module and pressure angles.
- Exact CAD geometry.
- Mesh generation.
- Extrusion and loft.
- Twist.
- Knurling and surface textures.
- Fillets and chamfers.
- Threads.
- Springs.
- Bearings and hardware-related geometry.
- Pivot selection.
- Object references.
- Geometry inspection.
- Gap and printability analysis.
- Multibody and multicolor 3MF export.
- Geometry workers.
- MCP shape and settings infrastructure.

The checked-out repository is authoritative.

DO NOT rebuild functionality that already exists.

Reuse existing gear geometry, mathematical routines, UI components, serialization patterns, geometry workers and mechanical features wherever practical.

Introduce new functionality only where genuinely required.

Preserve upstream's existing individual Gear shape.

Create a separate native **Planetary Gear System** entry in the appropriate Shape Library category.

This must be fully integrated into Layerling, not a standalone application or embedded tool.

## 2. Important development efficiency requirements

We have spent enough of today's Codex allowance on upstream maintenance.

Before implementation:

- Check the repository status.
- Identify any outstanding synchronization-tooling changes.
- Preserve those changes.
- Do not overwrite or mix unrelated maintenance changes into the gear implementation unnecessarily.
- Follow our existing checkpoint conventions where permitted.

Do NOT initiate another upstream synchronization.

Do NOT fetch additional upstream releases.

Do NOT repeatedly scan the entire repository.

Do NOT introduce a competing geometry engine or separate parametric modeling system.

Do NOT undertake unrelated architectural refactors.

Use targeted tests during development.

Avoid running the full 9,279-test suite after every small change.

Use the established validation infrastructure for final regression validation when appropriate.

Keep verbose output in logs and inspect relevant failures rather than repeatedly consuming thousands of lines of output.

Persist concise implementation progress and remaining milestones if the session is interrupted.

We want actual working functionality, not another lengthy investigation followed by an implementation plan.

## 3. Implementation priorities

Implement the project in coherent, independently functional milestones.

### Milestone A: Make a working planetary spinner

- Reuse existing gear geometry.
- Implement automatic planetary configuration solving.
- Correctly generate and phase the sun, planets and internal ring.
- Implement a captive hardware-free herringbone gear bearing.
- Add finger-ring and pinch-grip configurations.
- Add manufacturing clearances.
- Add first-layer relief.
- Provide basic ergonomic styling.
- Integrate the native shape interface.
- Export a valid print-in-place assembly.

This milestone must produce something I can actually slice and print.

### Milestone B: Make the spin exceptional

- Refine tooth engagement and retention.
- Add independently controlled running clearances.
- Add weighted perimeter options.
- Add alternative tooth profiles.
- Implement compact physical calibration coupons.
- Implement mechanical validation.
- Add meaningful mass and inertia calculations.
- Support reusable manufacturing profiles.

### Milestone C: Make it creatively powerful

- Associative sketch, SVG and object attachments.
- Front, rear and middle geometry.
- Individual planet decorations.
- Removable and interchangeable faceplates.
- Stationary and rotating custom geometry.
- Accurate mechanical motion simulation.
- Attachment collision checking.
- Global Variables and Design Variants integration.

### Milestone D: Make it ridiculous

- Multiple independently rotating concentric stages.
- Axially stacked stages.
- Conventional planetary gearboxes.
- Bearing-assisted mechanisms.
- Mechanically coupled stages.
- Counter-rotating artwork.
- Optional tactile clickers.
- Advanced mechanical attachments.
- Additional kinetic mechanism architectures.

Preserve the entire specification as the development roadmap.

Prioritize completing the earlier milestones before pursuing advanced variations.

Do not expose unfinished placeholder controls.

If the full specification cannot be completed within the current session, leave a working generator and document the next actionable milestone.

## 4. Automatic planetary configuration solver

The user should be able to specify the desired physical characteristics without calculating gear tooth counts manually.

Support configuration based on:

- Overall outside diameter.
- Center opening diameter.
- Mechanism thickness.
- Number of planets.
- Tooth size or module.
- Desired gear ratio.
- Ring wall thickness.
- Explicit tooth counts.
- Maximum packaging dimensions.
- Automatic recommended configuration.

Allow parameters to be locked independently.

Example:

I want a 70 mm spinner with a 23 mm finger opening and six planets. Find a mechanically valid solution.

The solver must determine compatible tooth counts, gear sizes, working center distances and tooth phases.

For ordinary standard unshifted planetary geometry:

Zr = Zs + 2Zp

For equally spaced planets:

(Zs + Zr) / N must be an integer.

Where Zs, Zp and Zr are sun, planet and ring tooth counts, and N is planet count.

These conditions are necessary but not sufficient.

Validate:

- Compatible pitch geometry.
- Adjacent planet clearance.
- Correct tooth phasing.
- Internal and external gear engagement.
- Undercut.
- Tooth interference.
- Minimum root thickness.
- Minimum tip thickness.
- Ring wall thickness.
- Center opening wall thickness.
- Contact ratio where applicable.
- Manufacturing constraints.
- Retention geometry.

Derive actual angular placement and phase independently for every planet.

Do not assume that simply positioning identical planet gears around a circle creates valid meshing.

Use the existing upstream gear implementation wherever possible and respect its actual parameter conventions.

If a requested configuration is impossible, explain why and offer nearby valid alternatives.

Do not silently change locked parameters.

Provide an optional configuration explorer comparing valid alternatives by diameter, tooth size, planet count, ratio, clearance, structural dimensions and estimated mass.

Use bounded, efficient searches rather than an unnecessarily expensive optimization framework.

## 5. Gear profiles

Reuse Layerling's existing gear profiles.

Support where mechanically valid:

- Involute.
- Rounded.
- Spur.
- Left-hand helical.
- Right-hand helical.
- Herringbone.
- Inverted herringbone.
- Relieved double-helical.

Default hardware-free fidgets to an appropriately validated herringbone configuration.

Rounded teeth should be available as an experimental alternative for printed fidgets. Do not assume that a rounded tooth profile has the same conjugate properties as a mathematically defined involute.

Provide appropriate controls for:

- Module.
- Tooth count.
- Pressure angle.
- Face width.
- Helix angle.
- Backlash.
- Tooth-end relief.
- Root clearance.
- Apex position.
- Apex relief.
- Profile shift where correctly supported.
- Optional tooth crowning where practical.

Respect the difference between normal and transverse gear parameters.

For helical geometry, convert module and pressure angle consistently with the existing gear engine.

Verify the correct relative handedness for external and internal gear engagement.

Do not apply external gear assumptions indiscriminately to internal gears.

Validate actual generated geometry.

Keep functional tooth geometry independent of decorative gear styling.

## 6. Primary mechanism architectures

### Carrierless print-in-place gear bearing

The primary spinner mechanism consists of:

- Central sun.
- Multiple freely orbiting planets.
- Internal outer ring.
- Captive moving components.
- No required separate hardware.
- No conventional carrier unless explicitly enabled.

### Finger-ring spinner

An open center allowing one-finger holding and flicking.

Provide configurable:

- Finger opening.
- Center wall thickness.
- Edge rounding.
- Grip comfort.
- Overall dimensions.

### Pinch-grip spinner

Comfortable front and rear finger pads.

Support integrated and removable caps, where mechanically appropriate.

### Conventional planetary gearbox

Support carrier plates, planet axles, shafts, bearings and fixed or driven components.

### Heavy flywheel spinner

An outer ring optimized for greater rotational inertia.

### Independent concentric mechanisms

Multiple nested independently moving mechanisms.

### Stacked mechanisms

Multiple axial stages with independent or mechanically coupled movement.

### Stationary-base kinetic mechanism

A stationary support structure with rotating or orbiting outputs carrying arbitrary user geometry.

Architect the generator so these mechanisms share common mathematical, geometry, attachment and manufacturing infrastructure.

## 7. Retention and movement

A herringbone profile does not automatically guarantee that the gears are securely captive.

Treat retention as a primary design requirement.

Support appropriate retention strategies:

- Herringbone tooth retention.
- Inverted herringbone retention.
- Chamfered retaining lips.
- Captured shoulders.
- Annular retaining grooves.
- Optional carrier plates.
- Axle retention.
- Removable retaining caps.
- Hardware-assisted retention.

Provide independent control over:

- Axial running clearance.
- Radial running clearance.
- Retention engagement.
- Retaining lip thickness.
- Retaining lip angle.
- End-face relief.
- Controlled planet float.

Avoid unnecessary axial preload and rubbing surfaces.

Allow controlled self-alignment where mechanically useful.

Check that the intended moving components cannot escape through reasonable combinations of axial movement, radial movement, rotation and tilting.

Use conservative geometric tests where exhaustive retention analysis is impractical.

Clearly communicate validation limitations.

Ensure retaining geometry itself is manufacturable.

Provide sectional inspection so I can understand exactly how the components stay together.

## 8. Spin quality and manufacturing clearances

Physical spin quality is the central product requirement.

Optimize separately for:

- Low starting resistance.
- Low running friction.
- Smooth tooth engagement.
- Minimal vibration.
- Minimal wobble.
- Minimal unwanted axial play.
- Reliable release from the build plate.
- Quiet operation.
- Comfortable handling.
- Rotational balance.
- Satisfying free-spin duration.

Do not assume:

- More planets are always better.
- Tighter tolerances are always better.
- Heavier components are always better.
- Larger helix angles are always better.
- Herringbone gears automatically spin freely.

Provide distinct editable starting presets:

- Easy Release.
- Balanced.
- Precision.
- Long Spin.
- Heavy Flywheel.
- Compact.
- Quiet.
- Tactile.

Treat these as design intentions until physically tested.

Use coherent, independently controlled manufacturing parameters:

- Tooth backlash.
- Actual normal flank gap.
- Sun-to-planet mesh allowance.
- Planet-to-ring mesh allowance.
- Tip-to-root clearance.
- Axial gap.
- Radial running clearance.
- Retention clearance.
- First-layer relief.
- Tooth-end chamfer.
- Herringbone apex relief.
- Shaft fit.
- Bearing fit.

Clearly identify whether values are per-side, total, radial, diametral, circumferential, axial or normal to the tooth flank.

Avoid applying multiple overlapping compensation parameters to the same geometry accidentally.

Do not introduce planetary backlash by simply moving planets away from the sun, as this may worsen the ring engagement.

Use appropriate tooth-profile compensation while preserving mechanically valid working geometry.

Start with sensible FDM experimental ranges, such as approximately 0.15–0.35 mm normal flank gaps and 0.2–0.5 mm axial gaps, after accounting for the actual existing gear engine's clearance conventions.

These are calibration ranges, not guaranteed ideal settings.

Display calculated actual minimum gaps where practical.

## 9. Print-in-place manufacturing

The primary spinner should print flat on the build plate without supports.

Avoid:

- Trapped support material.
- Inaccessible sacrificial geometry.
- Fused moving components.
- Excessive release force.
- Sharp handling surfaces.
- Unsupported retention geometry.
- Loose captured components.

Account for:

- Elephant's foot.
- First-layer squish.
- Layer height.
- Extrusion width.
- Seam placement.
- Layer quantization.
- Small teeth.
- Overhangs.
- Bridges.
- Material dimensional variation.
- Surface roughness.

Reuse existing Layerling printability inspection and gap analysis.

Where useful, inspect representative horizontal slices through the mechanism.

Warn when a nominal geometric gap may disappear under the selected layer height or manufacturing conditions.

Provide first-layer relief on relevant moving surfaces without compromising retention or gear engagement.

Provide editable manufacturing profiles for:

- Bambu Lab X1C.
- Bambu Lab A1.
- Bambu Lab H2D.
- Bambu Lab H2C.
- Generic FDM.

Support 0.2, 0.4 and 0.6 mm nozzles, custom nozzle sizes and adjustable layer heights.

Support PLA, matte PLA, PETG, PETG-HF and custom materials.

Do not falsely label printer-specific profiles as physically calibrated before testing.

Provide sensible slicer recommendations for layer height, walls, outer-wall speed, seam placement, elephant-foot compensation and infill.

## 10. Spin Calibration Laboratory

Build a practical calibration system so we can discover the best physical settings without printing dozens of full-size spinners.

Generate compact, labeled test mechanisms for:

- Flank clearance.
- Axial clearance.
- Helix angle.
- Tooth profile.
- Tooth size.
- First-layer relief.
- Herringbone transition relief.
- Retention strategy.
- Bearing fit.
- Shaft fit.

Include actual captive miniature planetary assemblies, not exclusively simple external gear pairs.

A simple pair of gears does not reproduce every source of planetary binding.

Allow users to choose a parameter, range and step size.

Provide targeted parameter sweeps rather than enormous combinations of every setting.

Emboss or engrave identifying settings on nonfunctional surfaces.

Generate useful print-ready test layouts.

Allow successful settings to become reusable manufacturing profiles.

Where practical, record physical results:

- Printer.
- Material.
- Nozzle.
- Layer height.
- Slicer settings.
- Tooth profile.
- Clearances.
- Ease of release.
- Starting resistance.
- Free-spin duration.
- Noise.
- Wobble.
- Binding.
- Retention.
- Wear.
- Notes.

Distinguish measured physical results from calculated or simulated values.

Do not invent actual spin-time predictions.

## 11. Manufacturing-aware resizing

This is essential for using the generator commercially.

Resizing a spinner must not indiscriminately scale its calibrated manufacturing allowances.

Provide:

- Parametric resize.
- Locked module resize.
- Locked tooth count resize.
- Locked center opening.
- Locked hardware dimensions.
- Explicit uniform geometric scale.

Preserve manufacturing clearances in absolute millimeters unless the user intentionally scales them.

Automatically find compatible tooth configurations when resizing with a locked module.

Preserve bearing and shaft dimensions when those interfaces are locked.

Automatically revalidate after dimensional changes.

Warn about nonuniform scaling that would distort functional circular gear geometry.

Integrate with existing Global Variables and Design Variants.

## 12. Outer ring customization

The exterior appearance of the outer ring should be extensively customizable while preserving its mechanically circular internal tooth geometry.

Provide:

- Smooth.
- Rounded.
- Chamfered.
- Knurled.
- Fluted.
- Ribbed.
- Scalloped.
- Dimpled.
- Wavy.
- Faceted.
- Rounded polygon.
- Lobed.
- Decorative gear perimeter.
- Custom sketch perimeter.
- Custom SVG perimeter.
- Custom object.
- Existing Layerling surface textures where appropriate.

Reuse existing knurling, texture, fillet and chamfer infrastructure.

Provide relevant controls for:

- Feature count.
- Depth.
- Spacing.
- Corner radius.
- Grip width.
- Symmetry.
- Rotation.
- Ring thickness.
- Edge treatment.

Avoid uncomfortable sharp features by default.

Preserve minimum structural wall thickness.

Do not apply decorative surface textures to precision mating tooth surfaces.

Allow noncircular decorative outer silhouettes without compromising the internal mechanism.

## 13. Sun and center customization

Provide:

- Solid center.
- Round finger opening.
- Rounded polygon opening.
- Custom sketch opening.
- SVG opening.
- Round shaft.
- Hex shaft.
- D-shaft.
- Double-D shaft.
- Keyed interface.
- Center post.
- Concave finger pad.
- Domed finger pad.
- Front and rear caps.
- Removable inserts.
- Threaded caps.
- Snap-fit caps.
- Bearing interfaces.

Provide comfortable edge treatment.

Validate the remaining structural material between the opening and gear roots.

Allow independently customized front and rear faces.

Allow the selected center assembly to remain stationary, rotate or act as an input/output component where physically meaningful.

## 14. Planet customization

Allow individual planets or groups of planets to have:

- Solid faces.
- Circular holes.
- Spokes.
- Decorative openings.
- Engraving.
- Embossing.
- Custom sketch geometry.
- Imported SVG geometry.
- Existing 3D objects.
- Individual colors.
- Removable decorations.

Provide:

- Apply to all planets.
- Apply to selected planets.
- Alternating patterns.
- Repeating patterns.
- Individual overrides.
- Reset overrides.

Reuse identical planet geometry wherever practical.

Preserve the functional tooth rim and structural regions.

Validate decorative cutouts and attachments for interference, retention, printability and balance.

## 15. Associative custom geometry attachments

THIS IS A CORE FEATURE.

Users must be able to incorporate their existing Layerling geometry directly into the mechanism.

Supported sources should include:

- Sketches.
- Imported SVGs.
- Text.
- Extrusions.
- Existing solids.
- Meshes.
- Generated shapes.
- Object groups.
- Other compatible geometry references.

Do not require users to recreate geometry inside a separate gear editor.

Reuse existing associative source-reference functionality.

### Attachment targets

Provide attachment locations on:

- Sun front face.
- Sun rear face.
- Sun axis.
- Sun middle.
- Ring front face.
- Ring rear face.
- Ring outer perimeter.
- Ring interior where mechanically safe.
- Individual planet front faces.
- Individual planet rear faces.
- Planet centers.
- All planets.
- Carrier front and rear.
- Carrier center.
- Stage fronts and backs.
- Between stacked stages.
- Stationary housing.
- Stationary center bridge.
- Rotating output.
- Custom mounting structures.

I must be able to put geometry at the ends AND in the middle of the mechanism.

### Placement

Provide stable local component coordinate systems.

Support:

- Axial offset.
- Radial offset.
- Tangential offset.
- Local X/Y positioning.
- Angular positioning.
- Rotation.
- Scale.
- Mirroring.
- Centering.
- Alignment.
- Repetition.
- Per-instance overrides.

Support absolute and proportional positioning where appropriate.

Maintain meaningful attachment placement during parametric resizing.

### Attachment operations

Support:

- Union.
- Subtraction.
- Emboss.
- Engrave.
- Extrude.
- Separate attached object.
- Removable faceplate.
- Replaceable insert.
- Mechanically independent rotating component where supported.
- Physically supported stationary geometry.

Support closed profiles, holes, complex SVGs and multiple islands where the existing geometry engine permits.

Do not silently discard unsupported or disconnected geometry.

### Associative behavior

When the original source geometry changes, regenerate only affected attachments and necessary dependent geometry.

Provide existing-pattern controls to:

- Select source.
- Replace source.
- Edit source.
- Locate source.
- Hide original instance.
- Restore original instance.
- Detach reference.
- Make independent.
- Remove attachment.

Avoid destructive changes to original geometry.

Detect circular references.

Use stable component identifiers.

When changing the number of planets or stages removes an attachment target, preserve its definition and mark it unresolved rather than silently deleting it.

A planet attachment must follow both the planet's orbital movement and its individual rotation.

This feature should enable entirely original kinetic products, not just decorative circular spinners.

## 16. Physical attachment interfaces

Where practical, reuse our existing mechanical connection infrastructure to support interchangeable decorations and accessories.

Provide optional:

- Threaded posts.
- Printed screws.
- Threaded caps.
- Snap-fit caps.
- Keyed sockets.
- D-shaped sockets.
- Hex sockets.
- Dovetails.
- Press-fit inserts.
- Twist-lock interfaces.
- Bayonet-style mounts.
- Screw mounting.
- Heat-set insert accommodations.

Allow a calibrated spinner mechanism to accept different personalized center caps, outer grips, artwork, planet decorations and product-specific accessories.

Ensure physical connections have actual structural engagement.

Do not treat visual overlap as a mechanically reliable attachment.

Validate assembly access, moving clearances and retention.

## 17. Attachment envelopes and collision prevention

Provide useful viewport overlays showing where custom geometry can safely exist.

Include:

- Safe sun attachment area.
- Ring attachment envelope.
- Planet orbit envelope.
- Adjacent planet exclusion areas.
- Available axial space.
- Stationary structure exclusion areas.
- Interstage clearance.
- Swept rotational envelope.

Provide optional fit-to-envelope functionality.

Preview changes before scaling user geometry.

Do not silently shrink, trim or delete source geometry.

Detect:

- Static overlaps.
- Swept collisions.
- Tooth obstruction.
- Adjacent planet interference.
- Interstage collisions.
- Axial rubbing.
- Stationary frame interference.
- Accidental joining of independently moving bodies.
- Unsupported protrusions.
- Significant imbalance.

A custom object that fits at the initial rotation angle may collide during motion.

Validate the relevant motion cycle, not merely the starting pose.

Where validation is sampled or approximate, clearly identify its limitations.

## 18. Stationary and intermediate structures

Support original kinetic constructions incorporating geometry above, below and between rotating components.

Examples:

- Stationary front artwork with gears moving behind it.
- Rotating front artwork with stationary center.
- Stationary center bridge.
- Intermediate rotating decorative layer.
- Stationary mounting base.
- Protective frame.
- External handle.
- Desktop display.
- Custom rotating output.

Explicitly define structural connections and mechanical relationships.

A stationary object must have a real stationary support path.

Do not allow unsupported floating geometry merely because its simulator transform is locked.

Support separate assembly where print-in-place manufacturing is impractical.

Validate support accessibility and assembly order.

## 19. Mass, balance and flywheel behavior

Offer:

- Lightweight.
- Balanced.
- Heavy perimeter.
- Custom mass distribution.

Allow adjustment of:

- Outer rim thickness.
- Outer rim height.
- Ring cross-section.
- Internal cavities.
- Spoke geometry.
- Center mass.
- Decorative attachment volume.

Calculate meaningful geometry-derived metrics:

- Component volume.
- Estimated solid mass.
- Total estimated mass.
- Center of mass.
- Rotational inertia.
- Center-of-mass offset.
- Imbalance.

Include custom attached geometry.

Distinguish CAD solid mass from actual sliced mass.

For meaningful mechanism inertia estimates, account for different component rotational speeds and planet orbital motion.

Do not simply add every gear's polar inertia as though it rotates about the same axis at the same speed.

Provide symmetry tools and counterbalance suggestions for asymmetric artwork.

Support optional secure symmetric pockets for washers or suitable metal weights.

Default to hardware-free mechanisms.

Never rely on unsecured weights remaining in place during spinning.

Do not imply increased inertia guarantees increased spin duration.

## 20. Optional bearings and hardware

Support bearing-assisted and conventional assembled mechanisms after the hardware-free foundation is working.

Include common bearing presets:

- 608: 8 × 22 × 7 mm.
- 625: 5 × 16 × 5 mm.
- 623: 3 × 10 × 4 mm.
- 695: 5 × 13 × 4 mm.

Dimensions are bore × outside diameter × width.

Allow custom dimensions.

Provide appropriate:

- Inner race mounting.
- Outer race mounting.
- Bearing seats.
- Axial retention.
- Shaft interfaces.
- Shoulder clearances.
- Press fits.
- Slip fits.
- Running fits.
- Insertion access.
- Thrust surfaces.

Ensure rotating components do not rub unnecessarily on stationary bearing surfaces.

Do not constrain the wrong bearing race.

Support printed or metal axles, bushings, carrier plates, screws, inserts and retaining hardware.

Provide a hardware parts list where needed.

Reuse existing Layerling hardware and thread geometry.

## 21. Mechanically correct motion simulation

Implement a genuinely functional mechanical preview.

For an ordinary planetary stage, respect the Willis relationship:

Zs(ωs − ωc) + Zr(ωr − ωc) = 0

Planet self-rotation relative to the orbital frame must satisfy:

Zs(ωs − ωc) + Zp(ωp − ωc) = 0

Use consistent signed angular conventions.

For carrierless assemblies, retain the concept of the orbital reference frame without creating an unnecessary physical carrier.

Do not assume that a single specified speed determines every component when multiple degrees of freedom remain.

Require appropriate valid constraints.

Support:

- Fixed sun.
- Fixed ring.
- Fixed carrier where physically applicable.
- Driven sun.
- Driven ring.
- Driven carrier.
- Calculated output speeds.
- Forward and reverse.
- Angle control.
- Speed control.
- Play and pause.
- Reset.
- Single step.
- Drag to rotate.
- Mouse flick to spin.

Use mathematically correct component movement.

For nested or stacked mechanisms, represent actual coupling relationships.

For independent mechanisms, preserve independent movement.

Every custom attachment must move correctly with its assigned component.

Animation should transform existing geometry, not regenerate CAD bodies every frame.

Use existing pivot, selection and viewport infrastructure where practical.

### Illustrative spin-down

Provide satisfying interactive flick-and-spin behavior.

An optional estimated decay model may use inertia and illustrative resistance.

Clearly distinguish simulated decay from physically measured spin duration.

Do not claim actual friction, durability or maximum operating speed from an illustrative animation.

## 22. Visualization and inspection

Reuse Layerling's existing visualization patterns.

Provide optional overlays for:

- Pitch circles.
- Root circles.
- Tip circles.
- Rotation axes.
- Planet orbital paths.
- Tooth phase.
- Component labels.
- Motion directions.
- Attachment frames.
- Safe attachment regions.
- Minimum clearances.
- Collision regions.
- Centers of mass.
- Retention interfaces.

Provide an exploded-view toggle.

Provide sectional inspection where existing infrastructure permits.

Allow isolating individual components.

Keep visualization and simulation transforms separate from manufacturing geometry.

Exploded view must not alter normal print-in-place export.

A spinner paused at an arbitrary simulated position must not accidentally export in an invalid manufacturing pose.

## 23. Nested and stacked stages

After the primary mechanism and attachment system are working, support multiple stages.

### Independent concentric stages

Multiple rings rotating independently around a common center.

Support shared stationary structures where mechanically valid.

### Independent stacked stages

Multiple mechanisms placed along the same axis.

Allow different sizes, gear profiles, planet counts and decorative objects.

### Mechanically coupled stages

Allow actual rigid coupling or appropriate gear transmission between stages.

Solve the resulting kinematic relationships.

Validate consistency of coupling constraints.

### Decorative intermediate stages

Allow user-created artwork or existing objects between mechanical stages.

Support independent, stationary and mechanically linked behavior.

Validate actual physical support, axial separation, attachment geometry and assembly order.

Do not create merely decorative animations and describe them as functional multistage transmissions.

## 24. Optional tactile mechanisms

Keep tactile effects optional and independent of maximum free-spin configurations.

Support appropriate modular options:

- Ratchet clicking.
- Adjustable detents.
- Printed spring-arm clickers.
- Directional ratchets.
- Variable click counts.
- Adjustable engagement depth.
- Adjustable spring preload.
- Removable clicker modules.
- Disengageable clickers.

Reuse existing spring and mechanical geometry.

Provide appropriate stress-relief fillets.

Warn about unsuitable spring dimensions or materials.

Do not permanently engage a clicker in a configuration intended for maximum free-spin duration.

Consider additional tactile mechanisms later, without compromising the core spinner.

## 25. Global Variables and Design Variants

Reuse our EXISTING Global Variables and Design Variants implementations.

Do not create a competing expression evaluator, variable system or variant manager.

Allow existing expression syntax for meaningful numeric parameters:

- Overall diameter.
- Finger opening.
- Gear thickness.
- Module.
- Planet count.
- Tooth counts.
- Clearances.
- Ring wall dimensions.
- Grip dimensions.
- Attachment position.
- Attachment scaling.
- Stage spacing.
- Hardware dimensions.

Validate integer-valued parameters appropriately.

Prevent inconsistent dependent equations and circular references.

Preserve variable references during regeneration.

Support product families based on a single master mechanism.

Examples:

- Compact.
- Standard.
- Large.
- Heavy rim.
- Different planet counts.
- Different customer artwork.
- Different grip styles.
- Different materials.

Preserve calibrated clearances across variants and parametric resizing.

Integrate batch variant export if existing infrastructure supports it, or consider a proportionate extension after the primary mechanism is functional.

## 26. Component selection and downstream editing

Generated parts must remain useful in the broader Layerling CAD environment.

Allow users to:

- Select the sun.
- Select the ring.
- Select individual planets.
- Select carrier components.
- Select individual stages.
- Select decorative attachments.
- Assign colors.
- Inspect dimensions.
- Reference components in other operations.
- Export selected components.
- Extract independent copies where supported.

Distinguish generated associative children from independent editable copies.

Allow extraction to standalone Gear shapes where appropriate.

Preserve the original parametric assembly unless the user explicitly chooses conversion.

Warn when direct edits invalidate a mechanically generated relationship.

Reuse existing object selection and reference patterns.

## 27. UX and information architecture

DO NOT CREATE ANOTHER UNRULY GENERATOR PROPERTY PANEL.

Use EXISTING Layerling design patterns.

Inspect the actual current interface before implementing.

The basic creation workflow should require only:

- Preset.
- Overall size.
- Center configuration.
- Planet count or automatic.
- Manufacturing profile.

Everything else should have sensible defaults.

Organize advanced controls using progressive disclosure.

### Configuration

Mechanism type, presets, basic dimensions, planet count and manufacturing method.

### Gears

Profile, module, tooth counts, pressure angle, helix and calculated ratios.

### Fit & Printability

Clearances, retention, first-layer relief, manufacturing profiles and validation.

### Appearance

Outer grip, center appearance, planet decorations, colors and edge treatment.

### Attachments

Source selection, target component, operation, placement and reference management.

### Motion

Fixed and driven components, playback, speed, drag-to-rotate and inspection.

### Mass & Balance

Weight distribution, estimated mass, inertia and balance.

### Hardware

Bearings, axles, caps and mounting interfaces.

### Stages

Nested mechanisms, stacked mechanisms, separation and coupling.

### Advanced

Specialized tooth geometry, relief and engineering controls.

Only display sections and parameters relevant to the current configuration.

Do not show hardware controls for a hardware-free spinner unless requested.

Do not expose multistage complexity until a stage is added.

Use contextual component selection where appropriate.

Reuse Layerling's existing inspectors, floating panels, object selectors, collapsible sections and validation patterns.

Keep the common workflow extremely simple.

Advanced functionality should be discoverable without overwhelming the basic experience.

Maintain stable selection, predictable keyboard behavior and existing Undo/Redo conventions.

Make automatic regeneration the normal experience, while providing efficient handling of expensive operations.

## 28. Performance architecture

Performance is a primary requirement, not an optimization to postpone indefinitely.

We have already experienced painfully slow regeneration with complex generators.

Separate the following computations:

- Parameter normalization.
- Planetary configuration solving.
- Tooth profile generation.
- Mechanical body generation.
- Retention geometry.
- Component placement.
- Appearance.
- Attachment geometry.
- Mass properties.
- Collision validation.
- Motion transforms.
- Export geometry.

Use dependency-based invalidation.

Examples:

- Changing a color must not rebuild gear teeth.
- Changing simulation speed must not regenerate any CAD bodies.
- Changing outer grip appearance should not regenerate the sun or planets.
- Changing one planet attachment should not regenerate unrelated planets.
- Changing an SVG source should update affected attachments, not rebuild the entire mechanism.
- Changing manufacturing tolerance should invalidate relevant mechanical geometry and validation.
- Changing tooth count should invalidate dependent geometry and placement.

Reuse repeated geometry for identical planets.

Cache reusable tooth profiles and mechanical bodies.

Use existing geometry workers and asynchronous processing.

Avoid expensive individual boolean operations for every tooth when existing profile generation can create the full shape efficiently.

Use preview-quality geometry during interactive editing and final-quality geometry for manufacturing where appropriate.

Debounce expensive changes.

Cancel stale generation requests.

Prevent outdated asynchronous results from replacing newer geometry.

Dispose of temporary CAD/WASM resources correctly.

Avoid uncontrolled cache growth.

Keep the last valid preview visible during regeneration where appropriate.

Clearly indicate pending or invalid geometry.

Never export stale preview geometry as though it represents current validated parameters.

Measure representative regeneration operations and report actual results.

Do not invent performance measurements.

## 29. Validation

Provide efficient, actionable validation.

### Mathematical validation

Check:

- Tooth compatibility.
- Working center distances.
- Assembly conditions.
- Phase.
- Helix compatibility.
- Gear ratios.
- Relevant interference conditions.
- Structural wall thickness.

### Geometric validation

Check:

- Invalid solids.
- Unwanted intersections.
- Minimum gaps.
- Neighboring gear overlap.
- Tooth interference.
- Face rubbing.
- Retention geometry.
- Attachment interference.

### Motion validation

Check the relevant relative-motion cycle.

Do not assume one revolution of an arbitrary component captures every possible collision.

Use gear periodicity and attachment symmetry to determine relevant inspection intervals.

For multiple independent stages or degrees of freedom, distinguish checking a selected motion trajectory from checking all possible relative configurations.

Use efficient broad-phase detection before precise geometric checks.

Do not perform expensive exact collision booleans every animation frame.

Reuse existing geometry inspection.

Clearly identify sampled or approximate validation.

### Manufacturing validation

Check:

- Small features.
- Layer-sensitive gaps.
- Unsupported geometry.
- Trapped components.
- Retention.
- Assembly feasibility.
- Invalid print orientation.

Report problems by component and location.

Explain which setting may resolve the issue.

Distinguish invalid mechanics, manufacturing warnings, experimental settings and incomplete validation.

Allow informed experimentation, but never silently label an invalid mechanism as validated.

## 30. Serialization and stable identifiers

Integrate with Layerling's existing project format.

Persist:

- Generator configuration.
- Parameters.
- Expressions.
- Locked settings.
- Manufacturing profile.
- Retention strategy.
- Component appearances.
- Attachments.
- Source references.
- Individual overrides.
- Stage definitions.
- Coupling relationships.
- Hardware configuration.
- Relevant calibration results.

Use stable component identifiers across regeneration.

Handle missing references, changed planet counts, changed stage counts, duplication, project reload and Undo/Redo.

Do not serialize temporary animation transforms as the default manufacturing arrangement.

Do not unnecessarily embed large duplicate generated geometry caches.

Follow existing schema migration conventions.

## 31. Export

Reuse Layerling's existing export infrastructure, including the recently improved multibody and multicolor 3MF export.

Support appropriate existing formats:

- STL.
- 3MF.
- STEP where genuinely supported.

For print-in-place assemblies:

- Preserve mechanically correct phase.
- Preserve relative positions.
- Preserve calibrated gaps.
- Preserve retention geometry.
- Preserve independent moving bodies.
- Preserve manufacturing orientation.
- Avoid accidentally fusing components.

Allow exporting:

- Complete mechanism.
- Individual gears.
- Selected components.
- Individual stages.
- Separately assembled parts.
- Custom decorative inserts.
- Calibration coupons.
- Saved design variants.

Preserve meaningful component names and colors in formats that support them.

Ensure Bambu Studio can identify separate components and assign filament colors appropriately through multicolor 3MF.

Do not turn independently moving components into face-painted regions of one fused body.

Validate export geometry for:

- Watertightness.
- Manifoldness.
- Degenerate geometry.
- Unwanted intersections.
- Correct component count.
- Correct relative positions.

Respect actual limitations of exact CAD and mesh representations.

Do not claim STEP support for geometry that cannot genuinely be represented in the existing exact CAD export pipeline.

## 32. Presets

Provide editable presets corresponding to working functionality.

Recommended presets:

- Classic finger-ring spinner.
- Compact spinner.
- Standard spinner.
- Large spinner.
- Pinch-grip spinner.
- Easy-release spinner.
- Heavy flywheel spinner.
- Precision-oriented spinner.
- Rounded-tooth experimental spinner.
- Geometric decorative spinner.
- Custom SVG spinner.
- Repeated planet artwork.
- Bearing-assisted spinner.
- Conventional planetary gearbox.
- Independent dual-ring spinner.
- Stacked kinetic mechanism.
- Counter-rotating artwork.
- Stationary-base kinetic mechanism.
- Optional tactile spinner.
- Calibration plate.

Do not provide presets for unfinished features.

Do not falsely imply physically verified performance.

## 33. Demonstration projects

Create a small number of genuinely useful demonstration projects using existing project/gallery conventions.

### Perfect basic spinner

A hardware-free, captive, print-in-place spinner with comfortable grip geometry, valid mechanical engagement and clean export.

### Kinetic logo

An editable SVG attached associatively to a rotating component.

### Orbiting objects

Custom objects attached to individual planets, demonstrating both orbital movement and individual planet rotation.

### Optical illusion

Multiple decorative layers rotating in different directions or at different speeds.

### Product family

A single master mechanism using Global Variables and Design Variants to produce multiple sizes while preserving manufacturing clearances.

### Calibration laboratory

A compact test layout for selecting the best printing and spin characteristics.

Prioritize a few excellent demonstrations over numerous superficial examples.

## 34. Engineering tests

Use established mathematical reference fixtures.

A standard nominal planetary reference configuration:

- Sun: 18 teeth.
- Planet: 21 teeth.
- Ring: 60 teeth.
- Planets: 3.
- Common transverse module.

The basic tooth-count and equal-spacing conditions are satisfied.

With fixed ring, driven sun and carrier output:

Reduction = 1 + 60/18 = approximately 4.333:1.

Validate actual geometry independently.

Additional arithmetic and spacing candidates:

- 18 sun / 18 planet / 54 ring / 4 planets.
- 20 sun / 20 planet / 60 ring / 4 planets.
- 24 sun / 18 planet / 60 ring / 6 planets.

Do not assume these candidates satisfy every geometric interference condition without further validation.

Test intentionally invalid configurations.

Include targeted tests covering:

- Tooth geometry.
- Nominal pitch relationships.
- Correct planet phase.
- Internal gear engagement.
- Helix handedness.
- Kinematic ratios.
- Rotation direction.
- Planet orbital motion.
- Planet self-rotation.
- Retention.
- Manufacturing allowances.
- First-layer relief.
- Stable component identities.
- Custom attachment transforms.
- Associative source updates.
- Invalid attachment targets.
- Attachment collisions.
- Global Variables.
- Design Variants.
- Undo/Redo.
- Project serialization.
- Component colors.
- Manufacturing exports.
- Geometry caching.
- Stale asynchronous result handling.

Use tests proportional to the current milestone.

Do not repeatedly execute the complete application suite during iterative development.

## 35. Protect this feature during future upstream synchronization

We have just substantially improved our upstream synchronization infrastructure.

Read the current UPSTREAM_SYNC.md and follow its conventions.

Register newly created standalone planetary generator modules in:

scripts/upstream-sync.protection.json

Include important:

- Generator modules.
- Mathematical and solver modules.
- Inspector modules.
- Attachment infrastructure.
- Motion infrastructure.
- Manufacturing calibration infrastructure.
- Relevant fork-specific integration points.

Use the existing inventory format.

Distinguish standalone protected modules from shared upstream integration points.

Do not create a second protection system.

Ensure future synchronization can detect unexpected loss or modification of our custom functionality.

Keep upstream-facing changes localized wherever practical to reduce future merge conflicts.

Do not modify the synchronization tooling unless absolutely necessary for this feature.

Do not run another upstream synchronization.

## 36. Research and design references

Use the existing repository as the authoritative implementation reference.

Additional references for verification and inspiration:

Layerling:
https://github.com/henmedia/layerling

https://layerling.com/guide/threads-and-mechanics.html

https://layerling.com/guide/shapes.html

Gear engineering:
https://mechanics.ju.se/MachineElements/planetary-gears.html

https://qtcgears.com/resources/technical-information/internal-gears

https://khkgears.net/new/gear_knowledge/

Printable gear bearing:
https://www.thingiverse.com/thing:53451

MakerWorld inspiration:
https://makerworld.com/en/models/654785

https://makerworld.com/en/models/58892

https://makerworld.com/en/models/871891

https://makerworld.com/en/models/1932158

Additional planetary generator:
https://loftsmith.com/generators/planetary-gear-bearing

Investigate design principles such as:

- One-handed operation.
- Hardware-free captive gears.
- Herringbone retention.
- Alternative retaining lips.
- Comfortable finger openings.
- Weighted outer rims.
- Compact variants.
- Multiple planet counts.
- Independently rotating concentric rings.
- Low-friction movement.
- Decorative customization.

Use these as engineering and product-design inspiration.

Do not copy third-party model geometry, artwork or code without appropriate licensing.

Previous research could access indexed model descriptions and popularity information, but individual MakerWorld customer reviews were not reliably accessible.

Do not invent review findings or treat designer-reported spin duration as independently verified performance.

Avoid spending excessive implementation time researching functionality already available in Layerling.

## 37. Physical safety and limitations

The initial focus is hand-operated FDM mechanisms and exploratory mechanical designs.

Provide appropriate warnings for:

- Pinch points.
- Sharp edges.
- Loose components.
- Inadequate retention.
- Unsecured weights.
- Small detachable parts.
- Excessively thin teeth.
- Unsuitable materials.
- Experimental configurations.

Do not claim industrial load capacity, fatigue life, maximum safe operating speed or consumer product certification without appropriate validated engineering analysis.

Software validation is not physical validation.

Make the generator suitable for practical experimentation and iterative physical calibration.

## 38. Completion and handoff

At the end of each meaningful milestone, preserve a working implementation.

Provide a concise summary including:

- Implemented functionality.
- Existing Layerling functionality reused.
- Relevant new modules.
- Protection inventory changes.
- Manufacturing parameter definitions.
- Targeted test results.
- Actual performance measurements where available.
- Export status.
- Physical calibration recommendations.
- Known limitations.
- Remaining milestones.

Do not claim physical spin performance until we actually print and test the mechanism.

If my remaining Codex usage is insufficient for the complete specification, prioritize a working, exportable captive planetary spinner.

Leave the next session a concise, actionable continuation point.

Do not waste the remaining allowance repeatedly explaining the plan.

Build it.

## Final design philosophy

Make a beginner-friendly planetary spinner generator with the depth of an advanced parametric mechanical design tool.

Give me the ability to attach virtually anything to virtually any mechanically meaningful component.

Let me put sketches, SVGs and objects on the front, back, middle, sun, planets, ring, carrier, stationary housing and rotating outputs.

Let me turn a reliable calibrated mechanism into entire families of original products.

Make the default geometry beautiful.

Make the mechanics correct.

Make the interface elegant.

Make regeneration fast.

Make the exports reliable.

Make future upstream integration manageable.

Do not rebuild things we already have.

Do not sacrifice actual working functionality for an enormous feature checklist.

Do not burn the entire session on planning and maintenance.

And above absolutely everything else:

MAKE THE SPIN SO GODDAMNED EXCELLENT THAT JESUS HIMSELF WOULD PICK IT UP, FLICK IT, AND SAY, "HOLY SHIT."

### December 4 bounded implementation note

Experimental added axial allowance now uses native helix-projected flank
compensation, with manufacturing-profile persistence and an axial coupon sweep.
This completes a bounded design-allowance option, not independent physical axial
retention geometry: rotational backlash also increases. Physical coupon validation
and a separate retention interface remain required. See planetary-status.md.

### December 4 hand-crank milestone

Optional integral outermost-ring crank, native editable example, serialization,
3MF, and matching single/outer-stage preview and sampled inspection are implemented.
This is a hand-held carrierless mechanism with a fixed grip. Base/fixture,
freely rotating grip, removable interfaces, motor mounting and conventional
carrier gearbox drives remain future milestones. See planetary-status.md.

### December 4 full crank kit

Implemented a printable single-stage kit with keyed holding base, removable
screw-fastened arm, shoulder axle, free sleeve grip and native printed retaining
screws. Direct insertion supports print layout and static assembled study.
Concentric mounting, accessory regeneration/animation, bearings and motor drive
remain future work. See planetary-status.md for manufacturing details and limits.

### December 4 fixed side-input drive checkpoint

Fixed-axis geared side crank and configurable motor-mount/coupling alternative
implemented, with printed/bearing supports, base, guard, coordinated single- and
two-stage motion, native insertion, manufacturing layouts and export. Concentric
mode drives both rings from pinions at different heights on one input shaft.
Physical fitting and the particular purchased motor remain unverified. This is
not completion of conventional carrier gearboxes or the entire platform roadmap.
See planetary-status.md for the review checkpoint and exact limits.

### December 4 print-workflow and calibration milestones

- Dedicated side-drive 3MF: independent accessories, registered multipart planetary
  mechanism; combined calibration plates: one arrangeable object per coupon.
- Print-test ZIP: exact recipe, corrected 3MF, assembly/BOM, explicit support
  checklist and blank physical-results CSV. Geometry exports contain no automatic
  slicer process profile. Tree supports / 0.30 mm top Z are Max's test request.
- Captive calibration coupons insert directly into the native design through
  existing workers, project import, ID remapping and one-step history.
- Actual shaft/grip fit sets: 0.15 / 0.25 / 0.35 mm radial clearance with real
  hand-crank interfaces and printed markers, omitting large base/planetary parts.

Bambu interactive re-import and physical print feedback remain unverified.
Conventional carrier gearbox, independent retention hardware, removable artwork
interfaces, axial stacked stages and tactile mechanisms remain future work.

Physical fit-profile evidence now records the tested recipe and dimensions,
persists in native projects, and warns when clearances are reused on a different
recipe. Legacy tested profiles remain supported with explicit unknown geometry.
This improves manufacturing-aware resizing without claiming that reused settings
validate a newly sized mechanism.

Cranky Side Drive now has a standalone native library/search entry with worker
creation, normal placement and undo. The main toolbar's 3MF export also preserves
registered planetary components and independent accessories for print-layout
drives. Parts lists count printed bodies and fasteners and distinguish purchased
hardware. See planetary-status.md for test checkpoints and import limitations.

Nominal/projected viewport footprints now cover planetary and fixed-drive layouts,
with conservative actual component/artwork radial bounds where present. These
remain visual aids, not safe attachment envelopes or full swept-solid proofs.
Selected-input motion inspection now reports a mathematically computed rigid
orientation-repeat interval and uses distributed sampled poses over it. Other
independent inputs are explicitly held fixed; no exhaustive collision guarantee.


### December 4 independent axial-stop and native cartridge milestone

A separate assembled spur architecture now provides stationary planar end stops
with a 0.20–1.00 mm total axial design window independent of tooth-flank fit.
Native sun and planets retain full requested face height. This does not replace
or claim independent free play in the original herringbone spinner.

Native editable cartridge insertion, worker regeneration, stable component IDs,
validated serialization/generation marker, fixed-ring/sun-input motion, exploded
inspection, separate print layout, independent-object 3MF and a measured-results
packet are implemented. Software stop/interference checks pass; actual printed
play, friction, retention/tilt escape and load/durability remain unverified.
See planetary-status.md for exact architecture, test checkpoints and review steps.

### Dec 4 — visual inspection checkpoint

Completed: assembled axial cartridge see-through housing/lid toggle; applied
axial-window cross-section schematic with enlarged, labeled centered gaps and
full-height gear. Both inspection and playback remain viewport-only; shared
materials/source geometry remain unchanged. See planetary-status.md for review
steps, test evidence and limitations.

New unresolved bug: user sees Bambu Studio “invalid config, load geometry data
only” on 3MF import, while geometry loads and settings appear correct. No embedded
Bambu process preset or compatibility fix is claimed. Preserve manual tree
supports / 0.30 mm top-Z / surface-pattern checks; investigate config compatibility
separately. Physical axial-cartridge clearance and performance still need printing.

Dec 4, 7% quick checkpoint: completed cartridge inspection preset buttons (Solid
assembly / See inside / Exploded parts), current-view highlight, paused switching
with angle preservation. Preview-only, with no CAD regeneration or live workplane
mutation. Seventeen inspector tests and typecheck passed. Physical testing and
Bambu config compatibility remain pending; see status notes.

Dec 4 quick UI follow-up: pending axial-window comparison (Current vs Proposed
bars, shared 1 mm scale, exact lid-stop rise/lower amount), visible until Apply.
Applied cross-section remains accurate to current geometry. Seventeen inspector
tests and typecheck passed; no live workplane mutation or new physical claims.

Dec 4 actual-mechanism visual feature: Cranky assembled side-drive Run/Reverse
controls and synchronized orange input, blue inner ring, green planet-orbit motion
arrows. Non-pickable viewport guides only; existing kinematics, physical CAD and
export are unchanged. See status checkpoint for review instructions and checks.

Dec 4 3% quick win: actual Cranky assembled inspector now displays color-matched
configured input, ring and planet-orbit RPM from the applied gear ratios, with
reverse signs and running/paused status. Preview-only; no live workspace changes.
Eighteen inspector tests and typecheck passed; physical performance not inferred.

### Dec 5 — feature-first continuation

Completed Cranky source artwork on gears and stationary base, linked-source
refresh, component/axis preservation, native source-asset serialization and
print export. See status notes for review and validation. User requests actual
mechanism features over new calibration-print generators; optional axial
cartridge is parked. Continue between feature milestones without approval waits,
while preserving the live workplane and all existing repository work.

Dec 5: completed actual Cranky reduction presets and tooth-count explorer with
pending shaft-spacing/output-speed readouts and native coordinated regeneration.
See status notes. Removable artwork connectors are the next feature in progress.

Dec 5: completed removable keyed artwork option for planets/base, integrated hex
posts, socket pedestals and native cross screws. Assembled moving subassemblies,
independent printed ornaments/fasteners, native archive persistence and BOM.
Ring/sun adapters and physical fit validation remain future work. See status.

Dec 5: completed stationary backdrop panel with landing, ribs, mounting holes and
native dimensional controls; completed actual kinetic-display example with
removable orbiting stars, raised fixed title and editable linked sources. Native
insertion only on user action. Backdrop/example geometry and sampled motion
checks passed; physical results pending. No calibration-print feature added.

Dec 5 additional completed features:
- Optional slotted motor faceplate with bounded square-pattern adjustment,
  pilot/support/edge material checks and real native capsule holes.
- Print-copy 3MF export directly from an assembled Cranky without scene changes.
- Stable removable-part identities through assembly/print layout changes.
- Conservative artwork/socket radial sweeps in the existing footprint overlay.
- Handheld spinner Soft scallops, Spiral flutes and Polygon grip, preserving
  teeth and minimum outside wall with native geometry/cache/serialization paths.

Still future: tactile clicker/ratchet, conventional carrier gearbox with true
output shafts, axial stacked stage coupling, ring/sun removable adapters,
specific purchased motor validation and physical fit/durability feedback.
Optional axial cartridge remains parked; do not prioritize more calibration
print infrastructure over these actual features. See latest status handoff.

Final Dec 5 handoff checks: 117 integration tests, 21 artwork/preview follow-up,
27 final grip/inspector tests, mounted ornament/screw preview assertion and six
real-kernel toolbar export tests passed; typecheck, diff checks and editor HTTP200
passed. All new features are in native model/worker/UI/serialization/export flows.
Live workplane and unrelated repository work preserved; no sync/commit/push.
Morning review starts with Insert kinetic display example. See status document.

### Dec 5 morning — tactile module and supplied Sasquatch scenes completed

- Actual removable native flat-spring clicker on Cranky, bounded engagement/band
  width, two native retaining screws and 3 mm physical disengagement slide.
  Quiet default; stiffness/force, sound, wear and fatigue are not certified.
- Explicit bounded elastic-tip contact reporting, no blanket collision exemption;
  dock follows the actual gear sweep. Placement-independent native-frame motion
  inspection, rejecting stretched gear assemblies.
- Supplied running-Sasquatch, mountain and pine SVGs retained and used through the
  native import path with DOM-free compiled source geometry for workers.
- Single-stage removable Sasquatch badge display and actual two-stage opposing
  planet-spin scene with root-face engravings clear of the upper drive pinion.
- Native linked sources, insert/history, save/load, BOM, independent print parts,
  print-copy export and inner/outer spin/orbit readouts.

116 integrated focused tests, additional endpoint/scene-export checks, seven
real-kernel toolbar export tests and typecheck passed. See newest status handoff
for controls, exact scope and remaining physical limitations. The user's live
workplane and .16 flank/.25 bushing defaults were unchanged in this coding pass.
Next large mechanisms remain stacked coupling and conventional carrier/output
shafts; do not claim those implemented or resume calibration-cartridge polishing.


### December 5 UX milestone — task tabs and persistent update action

Completed: Cranky Gears/Drive/Artwork/Motion/Print task navigation, standalone
Gears/Fit/Artwork/Motion/Print navigation, and pinned explicit Update bars for
Cranky, planetary and axial-cartridge settings. Local draft/discard state is
separate from coordinated geometry requiring rebuilding. Print actions are
separated from playback; examples/calibration use collapsed sections. Nested
bundle editing offers Back to assembly settings using normal Done/history,
retains mechanism recipes and part roles, and marks manually edited assemblies
for explicit regeneration. No geometry/tolerance redesign in this UX pass.

This replaces the ordinary planetary inspector's previous debounced auto-update
behavior. Native linked-source/project-variable infrastructure is retained.
Existing detached geometry with no recipe cannot recover its generator merely
by selecting it. Advanced Cranky tooth-profile editing, conventional carriers,
stacked couplings and the outstanding physical print video remain future work.
See latest status handoff for verification and limitations.


### December 5 UX refinement — match the surrounding editor

Replaced the mechanism-specific tab/button skin with the native generator tabs,
quick actions, footer and status affordances. Removed redundant headings and
competing primary actions. Dropdowns get full-width rows; compact numeric fields
remain. Artwork starts at its source chooser; attachments form a native named
accordion. Print now contains Layout, export and a compact manual slicer setup
checklist. Existing Graphite generation/check infrastructure reused. Explicit
Update stays pinned at the bottom. This is UI integration only; mechanical
geometry, tolerance defaults and source workplane are unchanged.


### December 5 continuation — selected-object upgrade and first actual carrier

Fixed the side-drive entry action: it upgrades selected applied gears in place
instead of importing an example project and creating a duplicate. Tooth counts,
gear settings, IDs/placement and linked artwork survive supported conversions;
unsupported dimensions, kit rotors and variable-bound sources are rejected.
Separate examples remain explicit copies. Acceptance: 37 focused tests passed.

Added a native Planetary Carrier Gearbox to Shapes/Mechanics. Fixed ring, keyed
sun-input knob, journal-driven rotating carrier plate and hollow output hub,
four output mounting holes, positive caps, motion/ratio readout, saved recipe
and separate grounded 3MF parts. Reuses the existing spur assembly, native
threads, worker, transient preview and inspector. Default 90 mm / 8 mm / six
planets. 60 integration tests passed; final geometry changes passed all six
carrier tests and typecheck. Details and prototype limitations are in status.
This completes a first fixed-ring carrier architecture, not all conventional
gearbox modes. Next: mechanically coupled stacked stages and carrier attachment
integration. No live workplane edits or upstream operations.

Project guidance was shortened to an optional-reference model: no required
per-change audit/plan/history review; checks scale to acceptance and stop once
satisfied unless a new change or failure warrants more work.


### December 5 continuation — usable carrier gearbox hand input

Added a removable keyed hand crank (20–60 mm radius), separate retained spinning
grip and optional fixed housing mounting ears to the carrier gearbox. The old
finger knob remains default. Native recipe/worker/inspector/pinned update,
persistence, transient motion and grounded independent exports reused. 51
focused tests and typecheck passed. No live scene edits. Motor shaft coupling
and bracket need a chosen motor; carrier artwork and coupled stacking remain next.


### December 5 — ten-feature hand-cranked display batch

First implementation of carrier-linked source artwork, input/output/fixed focus,
six-step assembly guide, native removable artwork sockets, two physically keyed
stacked stages with stationary supports, independently mountable intermediate/final figures and output readouts,
captured eccentric follower, journaled connecting rod/slider, editable Sasquatch
carrier/cam scene and vendor-neutral build ZIP. Reuses native worker, source refresh,
ID/history/serialization, inspector tabs/footer, motion store and export infrastructure.
See newest status section for controls, mechanical scope and verification.
No motors. The Bambu generic-3MF warning is addressed with individual-STL import,
not an invented process profile or a claim of a Bambu application fix. Integral
support/deck geometry, arbitrary-artwork swept collisions and physical fit remain
practical limitations; no print/lifetime/torque validation is claimed.

Final assembly refinements: removable two-screw follower guide installs after the
carrier; upper stage support arches and the raised backdrop bridge clear small
intermediate badges. Final 13 native display tests and focused inspector test
passed after the 82-test integration run; typecheck passed. No physical print or
live scene change. See status for nominal dimensions and remaining limitations.


### December 6 — physical feedback: upper drive-flange print ramp

Added optional 45° underside lead-in for Cranky's upper concentric ring tooth band.
Keeps the complete 6 mm native working face and raises the matching pinion and
support geometry together. Old recipes opt in; new drives default on. Default
70 mm / module 1.2 needs 5.8 mm rise. This addresses the photographed purple ring,
not all input pinion/accessory overhangs. Physical reprint remains outstanding;
no claim of whole-kit support-free printing. Details and validation in status.


### December 6 — confirmed planetary play and snapped grip cap

Physical feedback identifies play at planetary gears and a broken crank-end grip
retaining screw. Added reinforced M6 × 8 / 10 mm journal / 18 mm grip interface;
reprint arm, sleeve and cap together. Added explicit tighter-mesh candidate
(0.15 mm shared gap, 35° herringbone, no added axial relief, pinned inner counts),
without changing shaft/bushing fit or introducing another test coupon. This is a
fit candidate, not independently controlled endplay or a measured cure. Video
frames unavailable through the attachment tool; see latest status for evidence,
controls and limitations. Ramp remains default on for old omitted-field recipes.


### December 6 — authorized live update and follow-up defaults

At Max's request, updated the existing Planetary Gear System in Crank job 12/5
through its native inspector, confirmed Up to date, 0.15 mm / 35°, reinforced grip
and ramp. New Cranky defaults match this fit; standalone planetary defaults and
unrelated live objects remain unchanged. No duplicate import. See status for the
confirmed project and remaining physical-print limitations.


### December 6 — carrier display hand access

Replaced the default caged crank in hand-cranked carrier displays with an outboard
input and four equal under-base spur meshes. Same input speed/direction, native
D-key wheel/cross screw, retained idlers, removable input support, reinforced grip,
modeled hand allowance and independent exports. Bare knob gearboxes remain unchanged.
Requires complete revised-kit regeneration/printing; physical comfort is unverified.
See newest status section for dimensions, assembly and checks.

### December 6 — forest carousel and editable formations

First two forest features delivered through existing Cranky geometry and artwork:
fixed removable central tree, six upright spinning/orbiting dancers, and expansion
of repeated artwork into editable per-planet formations. Native gallery insertion,
preview, linked sources and independent exports; see newest status for exact recipe
and validation. The eight additional forest wishlist items remain future work.

### December 6 — forest upper-story integration

Added a ring-driven cage, separate bolted deck and selectable cam/linkage drive
to the forest, retaining lower dancers/tree and scenic backdrop. All controls use
the existing Cranky inspector/worker/recipe. See newest status for supported modes,
parked artwork, print assembly, validation and the pending live identity-only update.
This does not deliver articulated limbs, new choreography ratios or every remaining
forest wishlist feature.

### December 7 — detachable D cage and choreography batch

Delivered replaceable D-keyed columns, a separate native-screw mounting flange,
flat-face inverted concentric gear printing and screw-in ornament posts. Added
four physical face-cam laws, their shared displacement curve, crank scrub/jog,
physical choreography recipes, replacement-set export and six-cam collection.
The fresh Afterparty gallery scene is inserted and running on port 3001 alongside
the preserved original. See the newest status entry for the ten features, exact
interfaces, validation and coordinated reprint/physical-fit limitations. This is
not completion of every architecture in the specification.
