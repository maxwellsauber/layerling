# SVG Shadowbox

Add **SVG Shadowbox** from the Shape Library's Systems section. This is a native parametric shape, not the standalone HTML prototype.

The master outline drives a hollow body, front bezel, removable rear lid and acrylic panel. Select a preset, import one closed SVG outline without holes, or copy the finished exterior of a sketch or silhouette layer. Sketch copies include native growth, stroke and keyring ears, and fill internal holes for the enclosure. Imported outlines are snapshots stored as normalized points, not external files or raw markup. Width and height scale that outline; the aspect lock preserves the current ratio.

## Fit and printing

The front bezel prints with its insertion lip down and visible face up. Its thickness must support the transition from the insertion lip to the outside edge. An inward sloped transition supports the window edge too. Very narrow outlines or excessive insets are rejected rather than emitting separate islands.

Both ends use the existing Lid tool's click bumps, valid placement planner and matching dimple cuts. The optional maximum bump count selects a subset of native positions. Zero means automatic. Front and rear fit settings are linked by default; unlink them for independent settings. Double-sided assemblies use the front fit at both ends.

Defaults are a 4 mm lip, 1.6 mm lip wall, 0.2 mm gap per side and 0.4 mm click bumps. These are starting points, not a guarantee for every printer/material. Print a small complete shadowbox to test the actual fit.

Acrylic perimeter clearance and lid clearance are separate. Acrylic clearance of 0.2 mm per side reduces its overall width and height by 0.4 mm relative to the body opening. Axial clearance is along the box depth, between acrylic and insertion lip. The fixed sloped seat and the removable bezel capture the acrylic positively. Laser kerf compensation is applied to the cutting outline only; avoid applying it again in laser software.

## Optional assembly features

- Double-sided acrylic replaces the solid back with another bezel and seat.
- Extra acrylic layers load from the rear and use separate spacer rings, including a rear support spacer. Layer depth measures from the rear opening to the rear face of the panel.
- The lighting recess is 6 mm wide and 0.8 mm deep, centered along the body depth. A separately adjustable cable hole exits at the bottom of the outline.
- A rear keyhole is blind; the backing automatically thickens to at least 4 mm, plus engraving depth, to retain an uninterrupted display skin. Hanging hardware and load capacity require physical testing.
- Flat, chamfered, rounded, stepped, raised-rim and recessed-window bezel styles change the visible plate, leaving insertion lip and bump datums intact.

## Preview and manufacturing

Assembly, exploded and print layouts share the production geometry. Visibility and colors are adjustable per component. Manufacturing exports always use the production quantities and print orientations, regardless of the preview layout.

**Export Bambu project** creates an H2D project with automatically arranged plates. **Export manufacturing ZIP** includes that project, grounded individual STL parts, an assembled 3MF of printed parts, acrylic SVG and DXF files in millimeters, settings/quantities and assembly instructions. Acrylic is excluded from the printable H2D project. Large parts are rejected if they exceed the H2D bed; they are never silently scaled down. The ordinary editor export still exports the selected editor geometry, so use the shadowbox manufacturing actions for the intended printed/acrylic separation.

Settings and copied source outlines survive project saving, reopening and history. **Convert to editable objects** removes regeneration while retaining all current parts; ungroup afterwards for manual editing.

## Implementation boundaries

The feature uses the existing SVG/sketch outline normalization, Manifold offset/extrusion and native Lid geometry. `lidForSolid` has an opt-in assembly placement mode; its default laid-out print behavior is unchanged. The existing native lid slope helper is shared with the face-up bezel and acrylic seat.

Raw SVG import supports one closed perimeter without holes. Sketch/layer copying follows one connected finished exterior, filling internal holes. Multiple disconnected islands, automatic artwork drilling, feet and magnet pockets are not included. Extra acrylic layers currently require a solid rear lid. Shape validation reports outlines too narrow for the mechanical features instead of discarding islands or changing tolerances.

Tests cover presets, concave geometry, decorative styles, double-sided assemblies, layered spacers, lighting/cable clearance, rear cap, bump limits, serialization, native panel regeneration and manufacturing exports.

## Complex silhouettes and sketch offsets

Imported SVGs and copied sketches now start with an **Outline margin** calculated from the current lip, wall, seat and bezel dimensions. The margin grows the enclosure outside the source silhouette before its inner features are calculated. This preserves space around narrow tails, legs and necks rather than forcing the entire mechanism inside those details. Width and height still describe the source outline; the physical enclosure grows by twice the margin. Set the margin to zero for the original outer-size behavior. Existing projects retain zero margin until you change it or reimport a source.

Sketch Offset offers **Auto**, **Preserve curves** and **Outline** methods. Auto, the default for newly created offsets, first uses the existing editable curve offset. If a closed path folds or intersects after offsetting, it uses a sampled filled-outline offset with the same Manifold offset kernel as Make Layers and Shadowbox. Outline mode explicitly chooses that method. It resolves merged gaps and collapsed details and retains all resulting contours if an inset splits the shape. Generated outlines remain linked to the source; detach before editing individual generated points. Existing saved offsets keep their curve-preserving method unless changed. Entirely collapsed insets and invalid source paths still report errors.

## Exterior surface textures

In **Extras**, enable **Outside wall texture** and/or **Rear face texture** independently. These use the native procedural texture picker and engine, including knurling, grooves, honeycomb, bumps, topographic, brick, stone, woven, wood and crack patterns. Adjust spacing, relief depth, pattern width, angle, seed and inward/raised direction. Image and placed-text textures remain in the editor's full Surface Texture tool because they require their own image/font/placement controls.

Wall relief is computed on the filled outer prism, then combined with the production body after its native lids and receiving interfaces have been generated. The full insertion zones plus 2 mm at each end remain original geometry. Interior cuts, acrylic seats, cable exits and snap interfaces are preserved. Rear relief is restricted to the inside face facing the acrylic; the lip stays original geometry, and hanging holes are cut afterwards. Inward depth is limited to 25% of the wall or rear-panel thickness. Normal edge fading keeps a smooth rear perimeter.

Textures are baked into the same solids used by assembled/exploded previews, print layouts, STL files and H2D projects. Acrylic cut outlines are unchanged. Rear texture settings are retained but inactive while double-sided acrylic is selected. Existing projects without texture settings stay smooth.

Keyhole placement considers all safe mounting regions when an inset splits at a narrow neck. It does not discard the silhouette or require those candidate regions to remain connected. Inside backing relief leaves the outside keyhole entrance smooth. The blind screw-head cavity retains at least 1.2 mm of uninterrupted display skin beneath the deepest engraving.


## Seating, placement and rear inserts

Front seating defaults to **flush**. Its face-up sloping bezel seats inside a separate adjustable **Top seating lip**, with its top at the body rim even on thicker walls. **On top** keeps the rim above the container while recessing its supporting slope into a matching seat in the body. It retains face-up printing, native skirt/catches, and a full rim without the previous floating slope. **Raised** retains the previous proud bezel. Decorative raised rims stay within the flush datum in flush mode.

In **Fit**, enable custom bump locations to move the native click bumps and matching receiving dimples by distance around the perimeter, starting at its highest point. The placement overview shows the requested sites. Rear removal notches have the same perimeter-position control. Tight corners may reject a site; adjust placement rather than forcing a catch into a crevice.

In **Extras**, the blind hanger can be positioned in X/Y and rotated independently. It must remain fully on solid backing. Mounting points have X/Y, object offset (including zero), boss diameter and native coarse screw diameter/pitch. Backing holes are through-clearance holes. Select an object to generate its matching blind threaded sockets, or prepare sockets separately when using manual points. The folding easel reuses Display Frame's faceted hinge housings, reinforced pins and opening stops, with adjustable hinge position and opening angle. Keep its hinge on a broad solid area. The shadowbox uses removable drop-in/sliding brackets, described below.

Rear panel modes are **solid**, **acrylic** and **pattern**. Patterned panels support honeycomb (the existing Honeycomb generator), circles, diamonds or triangles, with optional acrylic underneath. The rear lid becomes a border, supporting the insert stack on its flat plate. A separate flat spacer and native click-bump retaining ring hold the stack from inside. No fixed underside shelf is added. These parts and acrylic cut profiles are included in manufacturing exports. Rear texture is retained but inactive for windowed backs. Windowed backs use independent rear fit dimensions; double-sided acrylic is a separate alternative.

**Update on change** can be disabled for batches of edits; **Regenerate** applies them. The existing mesh stays visible while changes are pending, and draft settings remain saved. Exports generate the current settings. Exports and preview-only changes reuse current geometry; a bounded two-entry texture cache reuses unchanged relief when mechanical placements change. No kernel objects are retained in that cache.


Manual hanger placement uses X/Y sliders and a live inside-view preview next to the controls. The preview is computed from the outline independently of full box generation, including when a saved project opens with automatic generation disabled. Drag the keyhole or use the sliders; positive Y points up. The dashed region shows the 8 mm edge clearance and the marker turns red outside it. Automatic generation waits until pointer dragging ends. Draft positions and the existing mesh remain separate until regeneration.


Mounting points share one set of offset, boss diameter, screw diameter and thread pitch controls; only X/Y are individual. Existing recipes with differing dimensions adopt the first mount's dimensions. A saved shared recipe survives removing every mount and is reused when adding new ones. The mounting preview shows numbered footprints, thread diameters, rear insert windows, edge conflicts and overlaps. Select a mount, use X/Y sliders or drag its marker before regeneration; pointer dragging defers automatic generation just like the hanger preview.


## Object-aware rear mounting

Under **Object mounting points**, choose an existing closed solid using **Object to mount**. Its current geometry is copied and centered on its base; the original editor object is preserved. Reselect the source to refresh that copy after editing it. The copied object, mounting holes and locating recess are included in normal previews and manufacturing exports.

**Attachment** offers **screws**, **recess** (for locating/gluing), and **both**. Screws enter from the outside back through clearance holes in the backing and into matching native coarse threads cut in the copied object. Screw lengths follow backing thickness, standoff and thread engagement. The locating pocket follows the actual material at the object's base, with adjustable depth and clearance; it retains at least 1.2 mm of backing. Recess modes use zero standoff. Blind hanging pockets retain their display skin below any locating recess.

Object X/Y sliders and rotation move the entire mounting assembly. Mount X/Y values are local to the object: they rotate and move together with it. Preview dragging is constrained inside the object's silhouette with screw-edge clearance. Production also checks the full socket volume for material around and above each hole, so thin areas and internal voids cannot silently receive unsupported threads. Move the point, reduce thread engagement, or choose a thicker part when that check fails. Shared mounting dimensions remain common to every point.

Mounting an object requires a solid rear panel. Without a selected object, manual mounting points produce rear clearance holes and screws; matching sockets must be prepared separately. With a selected object, print the modified copy supplied in the manufacturing kit, not the untouched original. Do not glue over threaded sockets when using both attachment methods.


## Removable shadowbox easel

The shadowbox backing now has two recessed dovetail channels instead of permanently attached hinge housings. Each has a local rounded drop-in opening 10 mm outboard of the final bracket position and a short track ending at an inward stop. The tracks no longer run to the backing edge. A 2 mm solid border is required around each entry pocket. Backing thickness automatically increases to preserve at least 1.2 mm of material under the channels, including when a locating pocket or engraving is present. Place the hinge on an area wide enough to support both bracket tongues; narrow or perforated locations report an error.

Lower each tongue into its drop-in opening, then slide the left bracket rightward and the right bracket leftward by 10 mm. Seat both against their inward stops, fit the flap between their knuckles, then insert the retained 5 mm pins. Each bracket's outward movement is resisted by the rigid flap and the other bracket's inward stop. The flap cannot lift free with the pins installed. For removal, take out both pins and the flap, then slide the brackets outward 10 mm and lift them out. Pocket corners, tongue end corners, bearing-flange corners and flap corners are rounded, the acute dovetail tips are chamfered, and the track mouths have lead-in bevels. The broad flat bearing faces remain against the backing to resist rocking. The flap opens away from the backing toward the bottom; the existing broad stops limit its opening.

The manufacturing kit contains the flat backing, two separate brackets, flap and two pins, with each printable part oriented separately. The brackets print on their axial sides; local support may be useful under projecting knuckle sections. The backing no longer needs support for integral hinge housings. The existing Display Frame hinge is unchanged; this removable arrangement is used by SVG Shadowbox.


On-top seating uses a continuous triangulated slope between nested concave profiles, not stacked 0.1 mm extrusions. Topology-changing profiles retain the swept-cone fallback. The body seat has 0.05 mm relief around that surface to avoid coincident exported faces and Boolean slivers. The lid's slope remains face-up printable. A two-entry mesh cache reuses the unchanged slope and relieved cutter across mechanical-setting changes; the native Lid tool retains its existing default transition behavior.


## Patties internal layers

In **Extras → Internal layers**, add a layer and set its material to **acrylic** or **patties**. Existing projects keep plain acrylic layers. Each Patties insert has its own thickness; spacer heights and layer-spacing checks use that thickness. Both types are retained by the same removable rings, without fixed internal ledges.

Patties inserts use the native Patties geometry, presets, field rules and SVG/image motif loader. All 14 patterns are available, including Warp grid, motif hearts, cells, weave and pegboard. Pattern shaping includes the controls used by that pattern, arrangement in rows/rings, count, rows, bar width, bulge/focus, rotation, rounding, variation/seed, motif alternation/mirroring/stagger, print chamfer and hole tilt. **Copy Patties settings** copies a recipe from an existing Patties shape; its original remains unchanged. Insert mode is always stencil and the box supplies the outline. The solid retaining border grows when the spacer engagement requires it.

Printed inserts are included in STL/H2D exports, while ordinary acrylic panels remain separate cut files. Inserts with vertical holes also include `pattern-insert-N.svg` and `.dxf`, including all hole contours and existing kerf compensation, for optional laser cutting. Manufacture each insert by either printing or cutting; the project includes the printed option by default. Tilted holes are print-only. The manifest records the layer recipes and cuttable patterned inserts. Show/hide **Panels / inserts** controls both acrylic and patterned panels in the preview.


## Generation performance

Dense imported SVGs previously made the on-top rim's filled-profile Minkowski sweep dominate generation. Nested single-contour profiles now triangulate the band between the exact lower and upper contours directly; the original sweep remains available for changing topology. The relieved mating cutter still uses the same 0.05 mm clearance. The native Lid tool's default transition, bump settings and acrylic cut dimensions are unchanged.

An already-generated saved box no longer rebuilds merely because its inspector is reopened. Manufacturing meshes also reuse the validated assembly parts when their print orientation is identical. Exports still generate current pending settings on demand.

Measured on the December 2 heart project (510 source points, stone wall texture, Patties insert and removable stand): full kernel generation decreased from approximately 68 to 19 seconds cold and 32 to 10 seconds on repeat. These are local generation measurements, excluding browser transport/rendering; timings vary with shape and texture. No outline decimation or reduced texture detail was used. The dense-contour slope test bounds mesh complexity rather than relying on fragile timing assertions.
