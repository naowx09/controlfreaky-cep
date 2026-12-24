CONTROL FREAKY CEP - Test Matrix

Legend: PASS = verified, TODO = manual runtime test required.

BUILD AND INSTALL
- [PASS] Builder embeds all extension files as base64.
- [PASS] Builder writes files to the CEP extensions folder.
- [PASS] Manifest parses as XML.
- [PASS] SHA256 inventory verifies every embedded file.
- [PASS] PlayerDebugMode is set for CSXS 9 through 12.
- [PASS] Second run replaces the existing development folder.
- [PASS] Failure path removes the partially installed folder.

HOST ENGINE (AFTER EFFECTS 2027, HEADLESS)
- [PASS] host.jsx evaluates without syntax errors.
- [PASS] JSON polyfill loads in ExtendScript.
- [PASS] CF_api is visible from the global scope.
- [PASS] bootstrap returns state, version, selection, and theme.
- [PASS] createControllers creates a controller for selected art.
- [PASS] preflightIK identifies a 3-layer rig.
- [PASS] createIK builds an IK/FK rig.
- [PASS] status returns selection and IK/FK blend state.

CEP PANEL SMOKE TEST
- [PASS] Panel opens from Window > Extensions > Control Freaky.
- [PASS] Panel loads CSS, previews, icons, and scripts.
- [PASS] Host bootstrap populates settings.
- [PASS] Selection status updates in the status bar.
- [PASS] Theme modal opens and switches all themes.
- [PASS] Light Parchment uses dark icons.
- [PASS] CREATE CONTROLLERS runs from the panel.
- [PASS] Host alerts appear in the HTML message modal.
- [PASS] Appearance editor opens and fits the panel.
- [PASS] Appearance editor Cancel path is wired to restore.
- [PASS] Appearance editor Apply path is wired to commit.
- [PASS] Theme choice is saved through saveSettings.

1.0.4 REGRESSION FIXES (USER-VERIFIED IN AFTER EFFECTS 2027)
- [PASS] Stroke-mode previews use the original true-stroke Eye/Head art.
- [PASS] Fill-mode previews use the original eyeFill/headFill art.
- [PASS] Eyedropper sits beside the white swatch in the COLORS row.
- [PASS] Modifier-driven RIG icons match the original (Shift/Alt/Ctrl).
- [PASS] WORK IN IK/FK use solverik/solverfk with the arrow/equals badge.
- [PASS] CREATE CONTROLLERS applies the current preset, size, color, mode,
  stroke, opacity, and naming values from the panel.
- [PASS] Repeated CREATE CONTROLLERS targets the newly selected layer and
  does not reuse the first controller's settings.
- [PASS] SHIFT+APPEARANCE replaces with the currently selected shape.

1.0.5 UI VERIFICATION (HEADLESS CHROMIUM)
- [PASS] Drag bar click/drag updates the value, text, and filled track.
- [PASS] Controller Width/Height link mirrors both drag bars.
- [PASS] Right-click opens the inline editor; a typed value commits.
- [PASS] Appearance modal uses drag bars and loads the controller values.
- [PASS] Appearance Width/Height link mirrors both drag bars.
- [PASS] Short RIG hints switch to the modifier title (e.g. Match FK to IK).
- [PASS] Normal IK/FK buttons have no arrow badge; Shift shows a bold "=".
- [PASS] IK/FK mode highlight renders for IK, FK, and mixed states.
- [PASS] Ctrl+APPEARANCE shows the selected-colour paintbrush.
- [PASS] Foot and Double Arrow previews are enlarged without clipping.
- [PASS] 520 px minimum width has no horizontal overflow.
- [TODO] Double-click value edit and keyboard stepping inside After Effects CEP.
- [TODO] Drag responsiveness and context-menu suppression inside CEP.
- [TODO] Appearance live preview while dragging inside CEP.

1.0.6 UI VERIFICATION (HEADLESS CHROMIUM)
- [PASS] Baloo 2 and McLaren WOFF2 fonts load from the bundled files.
- [PASS] Neon-rose stick-figure logo renders in dark and light themes.
- [PASS] Status bar shows only the selection text; IK/FK and AE pills removed.
- [PASS] Active IK/FK highlight uses a cyan border/tint/glow with no underline.
- [PASS] Mixed IK/FK dims both buttons.
- [PASS] Overlay badges share one 22 px box and top-right position.
- [PASS] Equals, copy, and remove SVG glyphs are centred in their badges.
- [PASS] Shift match badge uses the larger bold two-bar equals sign.
- [PASS] Modifier previews update from mouse modifier state without clicking.
- [PASS] CREATE and EXTRACT buttons are equal width.
- [PASS] Width/Height bars stay full width with the link button on the seam.
- [PASS] 520 px layout has no horizontal overflow.
- [TODO] Verify ScriptUI key-state polling updates modifiers while the CEP
  panel is unfocused.
- [TODO] Verify shortened IK/FK toasts with a live controller.
- [TODO] Verify fonts and the logo in After Effects CEP rendering.

1.0.7 UI VERIFICATION (HEADLESS CHROMIUM)
- [PASS] User-traced rose logo renders in the header at 36 px.
- [PASS] Logo has no glow, drop shadow, or text shadow.
- [PASS] Six themes load: Graphite, Midnight Blue, Plum, Light Parchment,
  Slate, Sage.
- [PASS] Old theme name Terminal migrates to Sage on load; the other mappings
  are present in code.
- [PASS] No box-shadow, text-shadow, or drop-shadow remains in the stylesheet.
- [PASS] Width/Height link is a transparent vertical icon with no circle,
  border, background, or shadow.
- [PASS] Copy overlay uses the thinner Lucide copy glyph.
- [PASS] EDIT APPEARANCE has a visible X close; it closes the editor.
- [PASS] Custom tooltips appear on hover, update between targets, and use
  data-tip only.
- [PASS] No native title attributes remain in the panel.
- [PASS] Solver highlight is a flat soft-teal tint with no glow.
- [PASS] CREATE and EXTRACT are equal width; 520 px layout has no overflow.
- [TODO] Verify custom tooltips inside After Effects CEP.
- [TODO] Verify theme migration from the real saved AE setting.
- [TODO] Verify X close restores the original appearance in CEP.
- [TODO] Verify the flat solver highlight with a live IK/FK controller.

1.0.8 LAYOUT FIX
- [PASS] Height/Stroke gap in CONTROLLER matches the other drag-row gaps.
- [PASS] Height/Radius gap in EDIT APPEARANCE matches the other drag-row gaps.
- [TODO] Confirm spacing visually inside After Effects CEP.

1.0.9 ICON CHANGE
- [PASS] Shift+APPEARANCE shows the Lucide clipboard-pen icon.
- [PASS] Icon uses the same light/dark tone files and 28 px display size as
  the other RIG icons.
- [PASS] Stroke weight is comparable to the other tools.
- [TODO] Confirm the icon in After Effects CEP.

1.1.0 RELEASE / OTA
- [PASS] Update banner renders flat, theme-aware, and fits 580 px and 520 px.
- [PASS] Update banner shows Download and Later with custom tooltips.
- [PASS] js/config.js generates the Pages update URL from GITHUB_REPOSITORY.
- [PASS] updates.json contains version, release URL, notes, platform URLs and
  SHA256 values.
- [PASS] Production package stages the production bundle id and 1.1.0 files.
- [PASS] Windows production ZXP signs and verifies with the self-signed cert.
- [PASS] Development builder embeds the com.controlfreaky.cep.dev ids and
  “Control Freaky Dev” menu.
- [PASS] GitHub Pages download page renders the latest manifest.
- [TODO] First GitHub Actions release run and Pages deployment.
- [TODO] Add the signing certificate and password to GitHub Secrets.
- [TODO] Install the signed Windows/macOS ZXP and verify the update banner
  against a newer manifest.

1.1.1 COMPACT UPDATE STRIP
- [PASS] 24 px green strip below the header, full width, square corners.
- [PASS] No shadow, glow, border radius, or large card.
- [PASS] “Update available” + version, with Download and Dismiss links.
- [PASS] Dismiss remembers the skipped version.
- [TODO] Verify the strip in the installed 1.1.1 panel against a newer
  test manifest.

1.1.2 DISMISS BEHAVIOUR
- [PASS] Dismiss hides the compact strip in the current panel session.
- [PASS] Reloading/reopening the panel shows the same update again.
- [PASS] No persistent cfDismissedUpdate value is written.
- [TODO] Confirm the behaviour in After Effects CEP.

1.1.3 SETTINGS SOFTWARE SECTION
- [PASS] Settings shows the installed version and Check for Updates.
- [PASS] Checking state and disabled button while fetching.
- [PASS] Up-to-date, update-available, and error status cards.
- [PASS] Update-available status provides Download; top strip also appears.
- [PASS] Dev-only simulate section hidden when CF_CONFIG.dev is false.
- [TODO] Confirm live manual check and dev simulate inside After Effects.

MANUAL WORKFLOW TESTS
- [TODO] CREATE one controller, parented.
- [TODO] Shift+CREATE one controller per selected layer.
- [TODO] Alt+CREATE unparented.
- [TODO] Shift+Alt+CREATE each unparented.
- [TODO] CREATE RIG with 3 limb layers and confident naming.
- [TODO] CREATE RIG naming modal when naming is uncertain.
- [TODO] Puppet IK setup modal with end-control choice.
- [TODO] Shift+CREATE RIG duplicate-limb modal.
- [TODO] Alt+CREATE RIG remove-rig restore.
- [TODO] WORK IN IK and WORK IN FK.
- [TODO] Shift+WORK IN IK/FK match-only.
- [TODO] ATTACHMENT create and Alt remove.
- [TODO] JOINT PADS create and Shift align.
- [TODO] PARENTING to last, chain, and unparent.
- [TODO] APPEARANCE edit, reset, cancel, apply.
- [TODO] APPEARANCE Ctrl/Cmd recolor.
- [PASS] APPEARANCE Shift replace shapes.
- [TODO] CONTROLLERS show/hide, tag, untag.
- [TODO] EXTRACT controls and Alt remove extraction.
- [TODO] MATCH values and Shift full recipe.
- [TODO] RESET values and Shift all creation settings.
- [TODO] Rounded Rectangle preset width/height/radius behavior.
- [TODO] Settings persist after closing and reopening AE.
- [TODO] Panel layout at minimum size 520 x 560.
- [TODO] Panel layout after undocking and resizing.
- [TODO] All six themes at normal and minimum size.
- [TODO] No console errors during a full workflow pass.

REGRESSION CONTRACT
- The original ControlFreaky.jsx file must remain untouched.
- Controller, metadata, pseudo-effect, and IK/FK marker strings must not
  change.
- Existing rigs made by the original ScriptUI panel must still load and
  operate.
- Settings keys must remain compatible.
- Rounded Rectangle must keep the original 100 x 60, radius 14, unlinked
  behavior, and restore 35 x 35 linked behavior when leaving the preset.

| 3-tab library reorg (19 Dec 2026) | After live feedback the library was split into 3 tabs: 1 Simple presets (5), 2 Multi presets (7), 3 Saved (both); graph remains unified and preview/copy unaffected. Browser preview PASS. |
| Legacy CSS-zoom pointer fix | `clientToGraph` now multiplies legacy unzoomed `getBoundingClientRect` coords by the detected visual scale (`fx/fy = visualSize/rect`) before mapping clientX/Y -> t/v; simulated legacy rect (all rect values / 1.15) and modern rect at the same screen point both insert the selected node at cx 208.51 vs target 209 SVG units (no rightward drift). Browser simulation PASS; live AE check pending. |
| Direct speed fix for equal-value bounce peaks | `cfCurvyApplyMulti` now derives ease speeds per dimension as anchor delta × (handle dy/dx) ÷ total duration (spatial: anchor path length; Shape: normalized 1); Sharp Bounce on a 2-key Position property (Fake-AE harness) inserts 8 keys, peak keys all at anchor B value, peak1 out speed −511.11, peak2 in +257.14, peak2 out −325 (non-zero; previously zero → flat line), end anchor in positive; influences 20.45% / 31.82% match handles; PASS. |
| Host addKey fix | `cfCurvyApplyMulti` now uses `prop.addKey(time)` (1 arg) then `prop.setValueAtKey(index, value)`; FakeProp harness enforces 1-arg addKey and passes all Multi cases including Position 3-key. Live AE check pending. |
| Hold Eye quick preview (19 Dec 2026) | Eye button mousedown shows preview immediately; releasing before 180 ms latches preview on (normal click), holding ≥180 ms and releasing returns to graph; holding while preview already on returns to graph on release; subsequent synthetic click is suppressed so the state does not bounce; keyboard/programmatic click still toggles. Browser preview PASS (quick inactive → on; quick active → off; hold inactive → on while held/off after release; hold active → off after release); no console errors. |
| Double-click reset text selection fix | `.curvy-card` and all descendants are `-webkit-user-select:none; user-select:none`; `onGraphMouseDown` calls `preventDefault()` for left clicks; empty-area `dblclick` clears `window.getSelection()` before reset. Browser preview PASS: double-click empty graph after focusing the A button resets Sharp Bounce (8 nodes) to Ease In-Out (2 nodes) with selection `""` and computed user-select `none` on card/glyph/graph. Live AE check pending. || Broken handle pairing persistence (19 Dec 2026) | Handle pairs only move together when `vectorsPaired` finds the hi/ho vectors collinear (cross ≤ 0.03·|hi|·|ho|, dot > 0). Alt-drag a smooth node handle to break it → normal drag later moves only that handle; saved nodes after normal drag keep `hi [0.1867,0]` while `ho` changes `[0.08,0.221] → [0.1473,-0.0992]`. Smooth Overshoot node normal drag still moves both handles (`hi → [0.1867,0.3094]`, `ho → [0.08,0.1326]`). Sharp Bounce corner node normal drag keeps `hi [0.06,0.52]` fixed while `ho` changes. Browser preview PASS; no console errors. || Node repair: Smooth Handles (20 Dec 2026) | Alt/Cmd+click an internal node with both handles live but broken re-pairs them: common slope from unit-vector bisector of hi/ho; each handle keeps its dx influence and clamped slope fits both vertical limits; undo step + auto-apply; right-click menu shows `Smooth Handles` only for broken nodes (`Pull Out Handles` when collapsed); already smooth/collapsed handled correctly. Browser preview PASS: broken Overshoot node hi [0.1867,0]/ho [0.08,0.221] → Smooth → hi [0.1867,0.1309]/ho [0.08,0.0561] (cross 0.000002, paired true); menu broken `[Smooth Handles, Delete Node]` → smooth `[Delete Node]`; subsequent normal drag moves both handles; no console errors. |

## Solver mode visibility feature

| Test | Windows | macOS | Pass condition |
|---|---|---|---|
| IK active state | Pending | Pending | WORK IN IK icon and container visibly use cyan solver accent |
| FK active state | Pending | Pending | WORK IN FK icon and container visibly use cyan solver accent |
| Mixed selection | Pending | Pending | Both controls retain the softer mixed treatment; neither reads as a single active mode |
| No relevant rig | Pending | Pending | Neither mode control appears active |
| Selection refresh | Pending | Pending | Changing selected rigs updates mode indication immediately |
| Mode switch | Pending | Pending | Switching IK/FK updates the indication immediately and tools still work |
| Themes | Pending | Pending | Cyan active icon remains legible in every bundled theme |
| Accessibility | Static PASS | Static PASS | Active mode has aria-pressed=true; inactive mode has aria-pressed=false |

## Canonical cross-platform bundle transport

| Test | Expected |
|---|---|
| Export with clean Git tree | PASS; bundle records `contentBasis: git-blob-v1` |
| Export with dirty Git tree | Rejected before writing a new bundle |
| Windows-style CRLF checkout preview | Zero changes for an unchanged canonical bundle |
| macOS/Linux LF checkout preview | Zero changes for an unchanged canonical bundle |
| Canonical text modification | Exactly the edited path is reported on LF and CRLF checkouts |
| `.ps1` materialization | Written with CRLF according to `.gitattributes`; canonical verification passes |
| Binary asset transport | Bytes and SHA256 remain unchanged |
| Legacy bundle | Continues using legacy byte-for-byte comparison |

## Streamlined update/test command UX

| Test | Expected |
|---|---|
| Standard transfer file discovery | `npm run update` finds the exact standard UPDATED filename in the user's Downloads transfer folder |
| No transfer file | Stops with the expected location and explicit-path guidance |
| Multiple nonstandard candidates | Stops and lists candidates; requires explicit path or standard filename |
| Preview failure | Stops before confirmation or apply |
| Default confirmation | Enter or any answer other than `y`/`yes` cancels without changes |
| Confirmed update | Runs preview first, then permanent importer backup/apply/verification |
| Explicit path | Works on Windows and macOS paths |
| Preview-only option | Completes validation and preview with no backup or file changes |
| Non-interactive session | Refuses unless `--yes` was intentionally supplied |
| `npm run test` | Runs the existing cross-platform Dev build/install and does not commit, push, sign, version, or release |

## IK/FK v2 embedded preset compatibility

| Test | AE 26 | AE 27 | Pass condition |
|---|---|---|---|
| Apply FFX without custom XML | PASS | PASS | Complete current v2 effect appears |
| Property contract | PASS | PASS | 15 positions preserve current names/order |
| IK controls | PASS | PASS | Blend, bend, stretch, lengths work |
| FK controls | PASS | PASS | Three angle controls and Flip Art work |
| Persistence | PASS | PASS | Effect and values survive save/reopen |
| Control Freaky integrated rig | PASS | PASS | Fresh rig builds after UPDATED bundle integration |

## Attachment v1 embedded preset compatibility
| Test | AE 26 | AE 27 | Pass condition |
|---|---|---|---|
| Apply without XML | PASS | PASS | Attachment appears |
| All three controls | PASS | PASS | Location, Auto Rotate, Follow End Rotation work |
| Save/reopen | PASS | PASS | Effect persists |
| Integrated Stretch IK | PASS | PASS | Fresh Control Freaky Dev rig completes |


## Layout controls and compact layout (current build user-confirmed in AE on Windows, 18 Dec 2026; earlier granular rows retained for regression)

| Test | Expected |
|---|---|
| Fixed footer | Status bar stays pinned at the bottom while the area above scrolls; footer controls stay full size at every zoom |
| Size slider | 80–130%, step 1, slider 100 px wide; 100% renders 15% larger than the previous baseline (`SIZE/100 × 1.15`) and 130% renders 1.495× logical zoom on pages 2/3 (Panel 1 1.2708×); 80% = 0.92 / 0.782; smooth zoom with no layout jumps; saved values outside 80–130 clamp in; double-click slider or readout resets to 100%; persists across panel reopen/AE restart; no horizontal overflow at 520 px panel width across 80–130% |
| Responsive columns | Workspace Auto uses shared thresholds for Roomy and Compact: Earlier 800 / Balanced 680 (default) / Later 560 px effective width — two columns at or above, one column below; Balanced at 100% SIZE switches at ~684 px panel width (~694 px with a 10 px scrollbar); SIZE down widens effective width and can switch to two columns; roomy single order is SHAPE → CONTROLLER → COLORS → NAMING → RIG |
| Column cycle button | `#columnCycleBtn` left of Compact cycles Auto → One column → Two columns → Auto; simple `A` glyph in Auto, column glyphs in One/Two; tooltip/aria reflect state; manual One/Two get active accent and override width/SIZE; persists as `uiColumnLayout`; hidden on pages 2/3; compact follows same preset and manual overrides |
| Swatch strip | Colour swatches stay on one row and shrink toward 22 px; when still too narrow both arrows appear and left/right scroll works with end-disable states; arrows hide when widened/compact; eyedropper stays pinned right; no vertical wrap |
| Compact toggle | Shrink icon toggles roomy/compact with accent active state and persists; drag fields show W/H/Str/O labels in compact and full names in roomy; header/logo/wordmark/tabs and outer padding are identical to roomy and zoom does not change between modes; compact state survives switching to pages 2/3 and back |
| Header | Slim fixed unscaled header outside the zoomed content (~39 px; SIZE changes never resize it); no subtitle; Coptic Eyes Latin sentence-case wordmark `Control Freaky` on page 1, `Freaky Controls` on pages 2/3; wordmark steps single-line → stacked two small lines (same header height) → hidden only at very narrow widths, with logo + tabs/Settings always visible |
| Compact two-column | Top row: shape-only SHAPE card (picker with overlaid 32 px mode + eyedropper chips, 72 px preview) beside stacked CONTROLLER card; below: full-width NAMING, full-width 4×2 RIG, stacked CREATE / EXTRACT. Content height is roughly 90% of roomy at the same SIZE |
| Compact single-column | Triggered automatically below 340 px effective width; full-width shape showcase card (150 px picker, 72 px preview, chips before the › chevron), stacked controller, naming, 4×2 RIG, stacked CREATE / EXTRACT; same zoom as compact two-column (no 1.7× boost) |
| Shape picker tile | Chevrons cycle shapes without opening the palette; picker icon press opens the undimmed 4×3 palette under the cursor; plain click keeps it open for click-select; press-drag-release selects the hovered tile on release and cancels when released outside; clicking the icon again, clicking outside or Esc closes; larger preview icon fills the tile; mode chip shows Fill disc / Stroke ring in the current colour and toggles Fill ↔ Stroke; eyedropper chip opens the quick colour popover |
| Colour chip + quick popover | Compact eyedropper chip inside the picker opens the undimmed 3-column popover (8 palette colours, custom tile, RECENT when present); click-select and press-drag-release apply palette colours; recents restore and move to the front; custom tile opens the full COLOR modal |
| Appearance transform handles | In Edit Appearance, Offset X, Offset Y and Rotation show the boxed drag field with a bold vertical scrub line and subtle zero tick (no background fill); line moves as dragged and values type-edit as before; Scale keeps the filled drag bar; appearance preview/apply/restore work |
| Top-aligned modals | COLOR modal opens near the top (48 px) in both roomy and compact; SETTINGS modal does the same; other modals stay centred |
| Settings modal | Compact 390 px layout with one Theme dropdown + 5-swatch palette strip and Version + Check for Updates on one row; Advanced `<details>` collapsed by default; expanding shows one Column switch dropdown (Earlier / Balanced / Later), no numbers/helper text; changes update layout and persist across restart |
| Borderless icons | Header settings icon and Edit Appearance reset icon have no border/background at rest and fill on hover |
| Regression | Roomy layout at 100%, 2 columns matches the previous panel; colour modal, appearance editor and rig actions still work; no shortcut button/sheet remains and C/E/I/F/M keys do nothing outside inputs |

## Build A - suite pages (pending runtime validation in AE)

| Test | Expected |
|---|---|
| Tabs | Header 1/2/3 tabs switch Rigging, Utility, Animate; pages 2/3 hide workspace/actions and compact toggle but preserve compact/roomy state on return to page 1; header wordmark swaps to sentence-case `Freaky Controls` with vertical rise/fade animation (2↔3 does not replay) and logo switches to the pink hand mark |
| Footer pages 2/3 | Only status, labels toggle and SIZE show; labels toggle hides tile labels, grows icons 24->32 px and persists; tiles have tight padding, 24 px icons/10.5 px labels, and switch to icon-left/label-right horizontally at 720 px width |
| Anchored | 9 visible 9 px dots in a fluid-width 170 px-tall 3×3 anchor pad; hover/focus hides the dot and shows the centred 22 px AE-style anchor-point glyph (blue ring + four short ticks, no centre dot); no floating tooltips on anchor cells (caption under pad names the anchor point); click moves only the anchor point — artwork stays visually fixed on shape/precomp layers (unparented, rotated/scaled, parented) via 2D transform-chain anchor target + parent-space Position write; no persistent highlight; undo restores |
| Butthead | Layout is one row Butt / Projecting / Round caps, Trim Paths + End Arrows below; click sets stroke cap; Shift sets miter/bevel/round join; undo restores |
| Align pad | Fluid-width 170 px-tall 3×3 pad with no dots; hover/keyboard shows blue guide line(s) + 24 px square rounded box (Graphite cyan square; Dark Fantasy 28 px flat blue d20); captions under pads report the active action; scripts align without moving artwork |
| New Null | Second blue action button below Fit in the full-width two-column action row under the two pads; with layers selected: green-labelled null created at average comp-space anchor; unparented selections keep null unparented; parented selections form P → Null → layer (null parented to the selected layer's original parent) and rely on AE's parent-offset calculation so artwork stays fixed even under rotated/scaled parents; nothing selected: null at comp center; no alerts on success |
| Shape↔Mask | Click converts selected shape layer/group shapes (paths, rects, ellipses, polystars) to masks without selecting inner path row; Ctrl/Cmd (mask selected) opens Mask to Shapes Pro; Ctrl/Cmd preview shows alternate icon/label + key badge |
| True Comp / Quick Renamer | True Comp Duplicator is active and duplicates comp hierarchy; Quick Renamer is SOON placeholder and only toasts Planned |
| Script buttons | Every active Utility/Animate tile runs its imported script/menu command in AE; success stays silent (no alert/toast); errors open friendly modal with collapsed Technical details (original error + line); no stray top-level vars break later actions |
| Springy tiles | Overshoot, Bounce, Loop, Wiggle and Squash are active (no SOON badge) and open their parameter modal after host selection validation |
| Modifier previews | Holding Shift/Alt/Ctrl/Cmd visually swaps eligible tiles to alternate icon/label with key badge (caps joins, fill/stroke swap, Mask↔Shape vector-polygon, Fit → Fit Width on Shift / Fit Height on Ctrl-Cmd, Visual Parenting → Unparent Layers on Alt, Track Matte → Set Matte ellipses on Shift / Remove Mattes on Alt, Precompose → Precomp with Padding on Shift / Decomp on Alt, extend, fade markers); +5s Duration shows the Motion Dock 5s icon normally and the Motion Dock 10s icon with label +10s Duration while Ctrl/Cmd is held; releasing restores; clicks route modifiers |
| Purge | Runs All Memory & Disk Cache command (with its confirmation) |
| Curvy editor | No SOON badge; always-vertical stack (graph centered max 620 px, then toolbar, tabs, swatches); centered flat icon toolbar (undo, redo, library default-on blue, heart save, A auto-apply, check apply) with hover pill and no outlines; thin dark full-width 1/2 tab bar (18 px, centered 38×18 tabs, flush blue active cell); rectangular 40×32 curve-swatch preset tiles with thumbnail SVGs (viewBox 56×40, blue control dots) and inset active ring; no readout overlay; heart saves custom curve (`Curve saved to library` / `Curve already in library`); Apply disabled/`is-busy` during host call, success toast or failure modal |
| Planned tiles | SOON tiles toast Planned and execute nothing |
| Toast | Top-center pill below header, pointer-events none, auto-hides; never blocks labels toggle or footer controls |
| Regression | Page 1 rigging tools, compact/footer, modals and popovers work; tabs, labels toggle, Curvy and New Null icon (`square-dashed-plus`) intact; browser preview exercises all pages with mock host |

## Springy (user-confirmed live in AE on macOS and Windows)

| Test | Expected |
|---|---|
| Tiles | SPRINGY shows five active tiles (Overshoot, Bounce, Loop, Wiggle, Squash) with no SOON badge; clicks in browser preview show mock target and existing state |
| Selection rules | No comp, no property, multiple selected properties, locked layer, non-numeric/color property, Springy control property and non-expression-capable property are rejected with the panel message modal and no Springy modal; Overshoot/Bounce/Loop require ≥2 keys; Wiggle works without keys; Squash requires Scale selected and Position moving (≥2 keys or expression) |
| Modal | Context header reads property name on the first line and muted layer name on the second; numeric controls are filled drag fields with drag/keyboard/edit support; segmented choices and toggle switches update values; defaults match schema (Overshoot 50/50/2.5; Bounce 60/50; Loop Cycle/Loop In off; Wiggle 30/2/0 Off/Both/Jagged off; Squash 50/Follow); Cancel/×/Escape/backdrop close without changing the property; Escape inside edit cancels only the edit |
| Existing helper | Selecting a property with any existing expression/control opens the modal with `This property already has an existing control.`; Apply opens the themed Override/Cancel prompt; Cancel returns to the modal with values intact; Override replaces the old Springy expression/control or external expression and leaves unrelated effects alone |
| Apply / pseudo-effects | Apply adds the tool's Control Freaky pseudo-effect preset (`pseudo-effects/springy-*.ffx`, matchName `Pseudo/CFSpringy*`) through `layer.applyPreset()`; Effect Controls shows group `Springy - <Tool>` with the expected controls and starting values; expression starts with `// CF Springy <tool>` and evaluates with no error; controls let the user retune the motion in Effect Controls |
| Reapply / switch tools | Reapplying the same tool reuses its effect and updates values; applying another Springy tool replaces the expression and removes the old Springy effect only when no other property on the layer uses it; selection is restored after apply |
| Errors / busy | Failed inspect/apply shows the panel message modal with collapsed technical details; while apply runs, Apply reads `APPLYING…` and fields/buttons are disabled; Cancel/Escape are ignored while busy; one undo restores the previous property expression/effect state |
| Browser preview | `js/springy.js` modal, drag fields, popups/checkboxes, existing helper, Override/Cancel flow, Escape/backdrop, busy state, errors and focus return pass headless Brave UI checks without console errors |
| Live AE | User-confirmed working on macOS (Springy applied presets, grouped Effect Controls appeared, expression playback worked) and on Windows in Control Freaky Dev (18 Dec 2026) |

## Springy modal polish + removal (user-confirmed live in After Effects on Windows, 18 Dec 2026)

| Test | Expected |
|---|---|
| Context header | Springy modal shows the property name as the bold first line and the layer name as the muted second line above a thin divider; no bordered field box remains; long names truncate with ellipsis; missing layer name hides the second line |
| Segmented choices | Loop Mode shows Cycle / Ping-pong / Offset / Continue in one full-width segmented row; Wiggle Axis shows Both / X / Y; Squash Direction shows Follow / Vertical; uppercase label sits above the track; click, Tab and arrow keys change selection; active segment uses accent fill; legible in Graphite and Dark Fantasy |
| Toggle switches | Loop In and Jagged render as themed flat switches (off = input track + soft knob, on = accent track + on-accent knob); whole row toggles; Space toggles when focused; focus ring visible |
| Regression defaults | Loop Mode defaults to Cycle, Loop In off; Wiggle Axis defaults to Both, Jagged off; Squash Direction defaults to Follow; applying each tool still writes the same values to Effect Controls |
| Existing helper | Opening a Springy modal on a property with a Springy control shows the helper text and a REMOVE link; opening on a non-Springy expression shows the helper text without REMOVE |
| Modal REMOVE | Pressing REMOVE clears the expression and removes the unused Springy effect, closes the modal and shows the `Springy removed` toast; while working the link and actions are disabled |
| Alt+click tile | Holding Alt/⌥ visually swaps every Springy tile to `Remove Springy` with an Alt/⌥ badge and trash icon; releasing restores icon/label/tooltip; Alt+clicking any tile removes the selected property's Springy control (even if another tool applied it) |
| Removal scope | Removing one property's Springy expression keeps the Springy effect when another property on the same layer still uses it; removes the effect when no property uses it; never touches an unrelated user expression (shows message modal instead); no Springy control on the property shows the message modal |
| Undo | One Ctrl/Cmd+Z after removal restores both the expression and the Springy effect |
| Browser preview | Mock host supports `springyRemove`; Alt+click and modal REMOVE work in `index.html` without console errors |

## Final refinement batch — pads, icons/animations, Curvy, height floor, SIZE 80–130, shared columns (browser preview PASS; pending runtime validation in AE)

| Test | Expected |
|---|---|
| Headers removed | Pages 2/3 no longer render the UTILITY / ANIMATE headings or helper text; the first section starts at the top of the page |
| Anchor & Align layout | Two equal fluid-width pads side by side filling the section (170 px tall; at 540 px panel ~214 × 170 px logical, at 360 px ~136 × 170 px) with captions beneath; two equal full-width action buttons below them in one row: Fit + New Null; no side action column and no narrow-specific fallback |
| Anchor pad | 9 visible 9 px dots; hover/focus hides the dot and shows the centred 22 px AE-style anchor-point glyph (blue ring + four short ticks, no centre dot); no floating tooltip; caption names the anchor; click moves only the anchor point (artwork fixed via host transform write); undo restores |
| Align pad | 3×3 zone hover/keyboard; 3 px blue guide line(s) + 24 px square box (Dark Fantasy 28 px flat blue d20); box remains square on the wider-than-tall pad; captions mirror the active action; Ctrl/Cmd anywhere → Center in Comp; arrows + H/V/C + Enter/Space work; blur clears highlight |
| Fit button | Default Fit to Comp; Shift shows Fit Width icon/label + ⇧ badge; Ctrl/Cmd shows Fit Height + Ctrl/⌘ badge; tooltip updates to the alternate action and restores to the three-line list on release; clicks run fitComp / fitWidth / fitHeight; Alt ignored for Fit; labels hidden keeps the 42 px button row with 32 px icons |
| New Null | Second blue action button below Fit; runs newNull; parenting contract unchanged (null at anchor center or comp center; parent chain preserved) |
| Toggle Fill/Stroke | Diagonal overlapping circles: top-left solid, bottom-right outline; hover swaps fill states with a scale bounce; Shift preview keeps Swap Individually arrows; click runs toggleFillStroke |
| Shape ↔ Mask | Default solid filled vector-polygon silhouette (no circles/lines); hover scales it down while Lucide vector-polygon outline + four vertex circles bounce in; holding Ctrl/Cmd (Mask → Shape) starts on vector-polygon and hover flips to the filled silhouette; no clipping; Ctrl/Cmd routes to Mask to Shapes Pro |
| Caps & joins | Caps row uses Lucide stroke-line-cap icons (Butt flat shorter, Projecting extends further, Round rounded) at stroke-width 2; Shift preview swaps to Lucide join-miter/bevel/round icons; clicks still set cap/join |
| Explode & Merge | Explode: tight cluster with filled triangle; hover separates circle up-left, square up-right, triangle down (3 px each) with overflow visible. Merge: same cluster all outline; hover pulls circle down-right, square down-left, triangle up (2.6 px); reverses on leave |
| Visual Parenting | Stroller icon; Alt preview shows Unparent Layers with knife icon + Alt badge; Shift no longer triggers unparent; host unparent branch reads keyboardState.altKey; click still parents to the bottom-most selected layer |
| Track Matte | Visible label reads Track Matte; click runs Track Matte (ACTIONS maps Track Matte → setMatte); Shift preview reads Set Matte with two stacked ellipses (rx 8 / ry 5, centres y 8.5 / 15.5); Alt preview reads Remove Mattes with crossed rounded rectangle; host removal branch reads altKey (not Ctrl/Cmd) |
| Precompose | Idle: frame in place; sun top-left slightly overlapping the corner, closed rounded-peak mountain triangle bottom-right slightly overlapping the corner; sun and mountain filled with the tile background colour so frame lines never show inside them; hover slides both inside into the image icon. Alt/Decomp starts as intact image and hover pushes sun (-6,-6) / mountain (+5,+5) further out. Shift/Padding: static small image inside dotted outer frame |
| Comp Packager | Idle Lucide package-open (open box); hover folds into closed package with springy scale/opacity; reverses on leave |
| Create Folder Structure | Idle full icon; on hover folders reset to 0 so branch lines show first, then top folder plops (0 → 1.16 → 1) and bottom folder follows 0.14 s later; settles full; reverses cleanly |
| Curvy | Final graph viewBox 520 × 260 (aspect 520 / 260; 16 px plot margins: x 16–504, y 16–244; grid x 138/260/382, y 73/130/187; drag uses unitsY 260/visualHeight); zoom-safe delta drag retained; presets, custom library and engine active (readout overlay removed 19 Dec 2026 — see Curvy engine rows below) |
| Shared page height floor | syncEqualPageHeights() measures all three tabs at their own zoom and applies the tallest natural height as min-height for pages 2/3 and bottom padding on page 1 action-pad; at 100% ~540 px panel bottoms land ~854 (P1) / ~875 (P2) / ~877 (P3); updates on tab switch, resize, SIZE and compact; equal within rounding |
| SIZE slider | Min 80 max 130 step 1; all JS clamps restricted to 80–130 and saved out-of-range values clamp in; 100% unchanged (page 1 0.9775, pages 2/3 1.15); 130% = 1.2708 / 1.495; 80% = 0.782 / 0.92; double-click resets 100; no horizontal overflow at 520 px panel |
| Column thresholds | Roomy and Compact share Earlier 800 / Balanced 680 (default) / Later 560 effective px; Panel 1 at 100% Balanced switches to two columns at ~684 px panel width (~694 px with a 10 px scrollbar); 540/600 px stays one column; Earlier stays single longer; Later switches sooner; Compact toggle no longer changes threshold; manual One/Two overrides still win |
| Labels hidden | Footer toggle hides labels; icons grow 24 → 32 px; anchor buttons stay 42 px tall; animated icons work at 32 px; persists as cfHideLabels |
| Dark Fantasy | Icons/animations use theme variables; Precompose knockout fill follows --control/--hover; d20 28 px; Graphite unchanged; prefers-reduced-motion disables animations |
| Suite hint line | Hovering/focusing any suite tile or Curvy preset replaces that section header title with a concise hint (e.g. `SHAPE` → `Explode shape groups to layers`) and adds `.is-hint`; no floating `#tooltip` appears over neighboring buttons; leaving the section, blurring or switching tabs restores the original uppercase title; only one section shows a hint at a time; `.suite-head` is fixed at 14 px Graphite / 18 px Dark Fantasy so title ↔ hint swapping causes zero header/section/page/scroll-height nudge in either theme |
| Modifier chips | Modifier segments render as bordered uppercase accent `.hint-key` chips separated from description text (e.g. `Fit to Comp · [SHIFT] Width · [CTRL/CMD] Height`, `[SHIFT] Set Matte · [ALT] Remove`, `[ALT] Unparent`, `Precompose · [SHIFT] Padding · [ALT] Decomp`); chips use section `--cat` colour and 8 px bold caps; longest hint fits without clipping at 540/360 px panels and stays in the normal UI font in Dark Fantasy |
| Live hint updates | Holding Shift/Alt/Ctrl while hovering changes the tile preview and updates the section hint in place through `cfrefresh-tip` (e.g. `Fit Width · [SHIFT]`, `Set Matte · [SHIFT]`, `Decomp · [ALT]`); releasing restores the original hint; non-modifier hints update when moving to another tile/preset |
| Hint coverage | All 51 suite tiles and Curvy presets carry short one-line `data-tip` hints (planned tiles end with `— planned`, Springy tools with `Alt: remove`, Curvy add `Save curve to library`, timing/keys/effects concise); custom curve buttons set `Apply custom curve N` while `aria-label` keeps the full curve values |
| Non-suite tooltips | Header/footer controls (e.g. labels toggle, tabs, theme/settings) still use the floating tooltip near the pointer; page 1 rigging tiles are unchanged; tooltips do not intercept pointer events (`pointer-events: none`) |
| Header logos | Panel 1: standalone 32×32 Control Freaky logo with transparent background, no border/rounded square, topbar padding 3 px vertical keeps header 38 px. Panels 2/3: hand logo from `command.svg` normalized to 78 paths under one `fill="currentColor"` → solid `#ff5f8f`, rendered 24×32 centred in the same 32×32 slot; Control Freaky svg hidden; header still 38 px; both themes keep pink |
| Wordmark swap | Switching page 1 ↔ 2/3 animates `Control Freaky` ↔ `Freaky Controls`: old copy clones absolutely and slides up/fades (0.14 s), new words rise/fade in (0.32 s with 90/140 ms delays, total ~0.46 s, cleanup 540 ms); `.brand-copy` clips vertically, no header height/brand slot shift; 2↔3 does not replay; rapid tab clicks leave one clone and settle clean; reduced motion swaps instantly |
| Hint typography | Section-line hints use 11.5 px text and 9.5 px key chips (`line-height:12px`) with 14/18 px locked header heights; longest Fit hint fits without clipping and title↔hint swap produces zero header/section/page/scroll-height delta in Graphite and Dark Fantasy |
| Page 1 tooltip suppression | Hovering/focusing Rigging workspace controls and CREATE/EXTRACT shows no floating `#tooltip` (static and dynamic rig/colour/drag tips suppressed); header page tabs, Theme settings and footer controls still show normal tooltips; `aria-label`s remain |
| Panel 1 title hints | Panel 1 hover/focus: `MATCH`/`RESET` replace CONTROLLER with `Match values only · [SHIFT] full recipe` / `Reset values only · [SHIFT] full recipe`; `#nameField` / `#sideDropdown` / `#limbDropdown` replace NAMING with their short tips; every RIG tool replaces RIG with its `rigHintFor()` text and live Shift/Alt/Ctrl previews update in place (`Create Rig` → `Duplicate Limb` → `Remove Rig`); only while hovered/focused, leaving restores the uppercase title; SHAPE, COLORS, hex, eyedropper, link button, drag fields and action buttons never switch titles; rendered helper type matches pages 2/3 at SIZE 100% (13.20 vs 13.22 px text, 10.95 vs 10.92 px chips, 16.13 vs 16.10 px line-height; chips 15.69 vs 15.80 px tall); no panel/header/page-height nudge in Graphite or Dark Fantasy (title boxes 16.8 / 20.3 px); hints fit at the tightest two-column threshold (~681 effective px) with 54+ px slack |
| Panel 1 title hover descriptions | The five Panel 1 titles (`SHAPE`, `COLORS`, `NAMING`, `CONTROLLER`, `RIG`) carry `cursor: help` and `data-title-tip`; hovering a title replaces it with its section description and leaving restores the uppercase title: `Pick a shape and paint mode`, `Pick the fill or stroke color`, `Controller name, side & limb tokens`, `Controller size, stroke & opacity`, `Create, IK/FK & rig tools`; no nudge, no console errors; panel 2/3 section headers do not gain title-hover descriptions |
| Panel 1 title hints – transitions | Moving between two triggers in the same panel (MATCH → RESET, name → side → limb, control → title → control) swaps hints cleanly; focus/blur (Tab) works; page-tab switch, window blur, compact toggle and rig re-render clear/restore the title; compact hides all Panel 1 titles even with a lingering `.is-hint` state; suite section hints, header/footer tooltips and Page 1 tooltip suppression unchanged; no console errors |
| Compact RIG helper & NAMING helper | `#rigHint` is hidden in roomy mode (`.rig-hint { display:none }`), shown under the compact RIG grid (`display:block`, 13.5 px logical / 16.5 px line-height rendering 13.20 / 16.13 px on Panel 1, matching suite helper size; default `Hover a tool for actions.`, live hover/modifier hints); NAMING helper line `CTRL_ prefix is automatic` is removed from the panel in both roomy and compact (its tips live on the NAMING title hint) |
| Align pad hit zones (19 Dec 2026) | `.align-zones` overlay fills `.align-pad-inner` exactly (geometry mismatch 0 at SIZE 100% and 130%); transparent zones (`rgba(0,0,0,0)`) map top/bottom rows → Align Top/Bottom, middle-left/right → Align Left/Right, and the centre cell's four clip-path triangles → Center H (top/bottom) / Center V (left/right). Browser preview PASS: 712 sampled grid points per zoom mapped with 0 mismatches against the thirds + diagonal rule; moving/clicking each zone sets the matching caption/highlight and focuses `#alignPad`; Ctrl/Cmd anywhere → Center in Comp; keyboard arrows/H/V/C/Enter/Space still work; native hit-testing avoids legacy CEP CSS-zoom `getBoundingClientRect` drift (live AE confirmation pending) |
| Curvy drag zoom safety (19 Dec 2026) | Handle dragging uses pointer deltas from pointerdown plus `visualSize(svg)` (zoom-aware feature detection) instead of absolute `clientX - rect.left`; browser preview PASS: dragging handle 1 by 10% width / −5% height at SIZE 100% moves it ~52 / −9.5 SVG units (within synthetic clientX integer rounding), same result with a simulated legacy unzoomed rect, and at SIZE 130% (zoom 1.495) the same relative drag moves ~52.08 / −9.26; readout updates, mouseup clears drag; live AE confirmation pending |
| Regression | Page 1 rigging tools, compact shape card, Springy tools/modals, Curvy engine, toast/modal behavior, persistence and staging build still work; browser preview has no console errors |

## Curvy Simple engine + compact toolbar/auto-apply/library (19 Dec 2026; browser preview + host unit harness PASS, live AE validation pending)

| Test | Expected |
|---|---|
| Final palette & graph (19 Dec 2026) | Centered flat toolbar icons (32×30, transparent bg, hover var(--hover), blue active icon color only for A/library); library reversed: `active` + `aria-pressed=true` by default, toggling hides `#curvyLibrary` and clears blue highlight; 18 px dark-grey `rgba(255,255,255,.055)` full-width tab strip with two centered 38×18 numeric tabs (10 px), active tab filled `var(--cat)` to full height with dark text; preset swatches 40×32 with `thumbSvg` `viewBox 0 0 56 40`, two `.thumb-dot` blue control dots, active inset 1.5 px ring; graph viewBox/aspect 520×260 with plot margins 16 px, round handle ratio 1.0, readout removed; vertical stack at all widths (graph max 620 centered); palette CSS scoped to Curvy classes (not `data-cf-page`), so temporarily switching `data-cf-page` 3→1→2→3 leaves toolbar/preset/tab styles unchanged (no live-resize flicker); browser preview PASS, no console errors |
| Page 3 layout & colour | Animate section order is SPRINGY, CURVY, KEYS & EASE, TIMING, SPECIAL EFFECTS; KEYS & EASE uses green `#76d88f` (`#63a97d` in Dark Fantasy); its 3×3 grid order is Copy Ease, Paste Ease, Paste Values, To Playhead, Clone, Reverse Keys, Stretch Keys, Fade In'N'Out, Remove Expressions; planned tiles keep SOON; Timing scripts unchanged |
| Undo / redo curve history | Preset click pushes history (undo enables, redo disables); undo restores previous curve/readout/active tile; redo restores; selecting a new preset after undo clears redo; handle drag records one snapshot only on release when changed; history cap 50/session; saving/deleting library entries does not add history; auto-apply ON re-applies restored curve on undo/redo (browser preview calls verified) |
| Auto-apply toggle | Persisted `cfCurvyAutoApply`; clicking toggles active state, `aria-pressed`, toast `Auto apply curve on/off`; when ON: preset/custom click → `curvyApply` payload with all sections, handle release after movement → one call with current curve, undo/redo → call; no host call when OFF; auto failure shows toast only (no modal); in-flight auto calls queue latest payload |
| Tabs & saved library | Tabs `1`/`2` (`Default curves`/`Saved curves` hint) toggle default vs saved panels without changing graph curve; saved tab empty state reads `No saved curves — press ♥ to save`; heart save adds curve, stores in `cfSuiteCurves`, switches to tab 2, highlights new active tile, toast; duplicate shows `Curve already in library`; max 12; active preset syncs to matching built-in/saved tile and clears on freeform/undo without match |
| Delete saved curves | Right-click saved tile opens `#curvyMenu` with `Delete Saved Curve` → removes entry, updates localStorage/render, toast `Saved curve removed`; focusing a saved tile and pressing Delete/Backspace removes it; deleting active saved curve leaves graph shape but clears active highlight; empty state returns when last curve removed; built-in tiles unaffected |
| Right-click Apply menu | Contextmenu on ✓ opens panel-styled `#curvyMenu` near pointer/clamped to viewport with items `Apply Curve`, `Apply curve in (Shift + click)`, `Apply curve mid (Ctrl + click / Cmd on Mac)`, `Apply curve out (Alt + click / Option on Mac)` and separator; first item focused; ArrowUp/Down cycle, Enter/Space activates, Escape/Tab/outside click/blur/resize closes; choosing mid sends `{incoming:false,middle:true,outgoing:false}`, others matching; manual apply toast/modal behavior unchanged |
| Apply UI & payload | Clicking Apply sends `{ curve: [x1,y1,x2,y2], sections }` with 4-decimal normalized values matching the current graph/preset; no modifier → all true; Shift → incoming only; Ctrl/Cmd → middle only; Alt → outgoing only; combinations OR; disabled while host call runs then restored; success toast shows host summary (browser mock: `Curvy applied to selected keyframes (preview)`); failure alerts open message modal with title/body/details |
| Host conversion math (unit harness) | cubic-bezier(0.25,0.1,0.25,1) on 0→100 over 2 s: out speed 20 / influence 25, in speed 0 / influence 75; easeInOut (0.42,0,0.58,1): speeds 0, influences 42 both sides; easeOut (0,0,0.58,1): out influence 0.1 / speed 0, in 0 / 42; steep start (0,0.5,1,1): out influence 0.1 / speed 50000 (handle y = 0.5); linear-equivalent curves set LINEAR interpolation and leave ease arrays; outer unaffected sides stay at their previous values |
| Sections & runs | 4-key 1D property selected keys [2,3]: plain Apply eases 2-in, 2-out, 3-in, 3-out; middle only eases 2-out + 3-in; incoming only eases 2-in; outgoing only eases 3-out; single selected key K2 plain eases both sides (in from K1, out to K3); non-contiguous keys K1+K3 ease K1-out, K3-in and K3-out while unselected K2 sides stay untouched; single key with middle-only fails with the new `Curve mid needs two adjacent selected keyframes.` message (see Multi section for all three section-error checks) |
| Property coverage (unit harness) | 2D Scale per-dimension speeds (20/20 and 20/40 cases); spatial Position straight path speed 40 and curved path scaled by sampled path length (59.38 for tangent case); Shape Path (non-numeric) uses normalized progress speed (out 0.4 × 1/2 = 0.2, in 0 / influence 75) and reports keyframes eased; roving keys skipped and counted (`skipped 1 roving`; all-roving fails with roving message); temporal-continuous key is turned off before setting ease; one undo group opened/closed per apply |
| Error paths | No active comp → `Open a composition first.`; no selected keyframes → `Select keyframes first.` (with guidance details); invalid curve → `The Curvy curve is not valid.`; no valid sections → `Nothing to apply: no section is selected.`; manual errors use title `Curvy` in panel message modal; auto-apply errors show first alert/error as toast |
| Live AE checks (pending) | Open Dev 1.3.0 in AE, key Position/Scale/Opacity + Shape Path/Mask Path, select keys, apply presets and custom curves with plain / Shift / Ctrl / Alt; test auto-apply toggle during handle drags/presets, undo/redo, library hide, save/delete curves, right-click in/mid/out menu; verify graph shapes, one-step AE undo, toast counts and error modals |

## Curvy Multi-keyframe (Extended) curves + node editor (19 Dec 2026; browser preview + fake-AE host harness PASS, live AE validation pending)

| Test | Expected |
|---|---|
| Tab 3 & palette | Three numeric tabs `1`/`2`/`3`; tab 3 shows `#curvyMultiPresets` + `#curvyMultiGraph` and hides `#curvyGraph`, `#curvyDefaultPresets`, `#curvySavedPresets`; five built-ins (Anticipation, Overshoot, Back, Bounce, Elastic) with `data-multi` keys, multi-thumbnail `viewBox="0 0 56 40"` curves and blue `.thumb-dot` node dots; Anticipation active at first visit; Apply tooltip `Apply multi-keyframe curve · replaces keys between anchors`; graph path is one continuous subpath (`M…C…C…`); switching back to tab 1 restores Simple graph/presets and its tooltip. Browser preview PASS |
| Node selection & handles | Selecting an internal node shows ring + both `in`/`out` handle arms/hits/dots; start/end nodes show only their inner handle (out for start, in for end); selecting an internal node keeps 2 handles through drags; empty-graph click clears selection; endpoints stay fixed when dragged and ignore Delete/Backspace; right-click on endpoints opens no menu; handles clamped by 95% neighbouring gap and handle-tip range −0.30..1.30. Browser preview PASS |
| Zoom-safe drags | Node/handle drags use pointer deltas (`startX/startY` + `visualSize(multiSvg)`) with no absolute `getBoundingClientRect` math; dragging internal node changes t/v (Anticipation node moved t 0.28→0.3884, v −0.14→0.1693 in saved export), clamps min node gap 0.02; dragging `out`/`in` handles moves the handle dots and changes exported `ho`/`hi`; release with movement pushes one history step and triggers auto-apply when enabled; click without movement records no history. Browser preview PASS |
| Add / delete nodes | Double-click or right-click Add Node on a curve segment splits it at midpoint via De Casteljau, inserts + selects the node (4 nodes from Anticipation, 2 handles, curve geometry preserved); double-click or right-click Delete Node / Delete key removes the selected internal node; deleting the just-added node extends neighbouring handles across the span and restores the exact original path (`M16.00 201.25 C61.55 201.25 …`); max 12 nodes stops adding with toast `Maximum 12 nodes`; context menus use `#curvyMenu` items `Add Node` / `Delete Node`. Browser preview PASS |
| Per-mode history | Simple and Multi keep separate 50-step histories; Multi preset click/split/delete/drag push history, undo disables at start, redo restores node count/active swatch/graph, new edit after undo clears redo; switching tabs shows the active mode's undo/redo state. Browser preview PASS |
| Multi library | Heart saves normalized nodes to `cfSuiteMultiCurves` (max 12); built-in save shows `Curve already in library`; saved tile appears with multi thumbnail, active ring and click reloads the same node count; duplicate save blocked; filling to 12 saved curves then saving again shows `Curve library full (12 max)` and keeps 12 entries; right-click saved tile → `Delete Saved Curve` removes entry/localStorage and toast `Saved curve removed`; focused saved tile + Delete/Backspace removes it; deleting active saved curve leaves graph nodes and clears active highlight. Browser preview PASS (12-curve loop verified) |
| Multi apply & auto-apply | Apply click and right-click `Apply Multi Curve` send `curvyApplyMulti` `{ nodes: [...] }` ignoring Shift/Ctrl/Alt; preview mock summary `Multi curve applied · 5 keys inserted (preview)` for 7-node Bounce, 3 for Back; busy state disables Apply then restores; auto-apply ON fires `curvyApplyMulti` on preset click for Multi and `curvyApply` for Simple, auto OFF fires no call (sentinel toast kept); manual mode shows summary toast and host `warnings` open the message modal (`CURVY` title, summary body, one line per skipped property); queued in-flight auto payload still applied after current call. Browser preview PASS |
| Simple section errors (19 Dec 2026) | Simple Apply with incoming-only on the first selected key fails with `Curve in needs an unselected key before the selected keyframes.`; middle-only with one selected key fails with `Curve mid needs two adjacent selected keyframes.`; outgoing-only on the last selected key fails with `Curve out needs an unselected key after the selected keyframes.`; each has guidance details, opens no undo group; all-roving message unchanged. Fake-AE harness PASS |
| Multi scalar/array/color (fake-AE harness) | 4-key 1D property selected [1,2,3,4], overshoot nodes (0,0)→(0.5,1.15)→(1,1): interior keys 2–3 removed, one key inserted at t 1.5 with value 34.5 (25% overshoot of 30); anchor outer sides/eases untouched, temporal-continuous anchor disabled, undo group `Apply Multi Curvy` opened/closed once; sub-segment influences 40/30/40/40 and speeds 0 / 0 / 0 / 5 match local cubic conversion; summary reports 1 inserted, 2 replaced; 2-node linear curve sets LINEAR on inner sides only, keeps outer sides and ease arrays; 2D Scale interpolates [150,75] with 2 ease dims (speeds 62.5/−31.25 in, 25/−12.5 out); Color overshoot clamps channels to 0..1. PASS |
| Multi spatial (fake-AE harness) | Position anchors [0,0]→[100,0] with out tangent [0,100] and in tangent [0,-50]: nodes t 0/0.4 (v 1.1)/0.75 (v 0.6)/1 generate 4 keys at times 0/0.8/1.5/2; v 0.6 key lies on the original anchor cubic; v 1.1 overshoot key extrapolates along the end tangent (x ≈ 100, y > endpoint); `setSpatialTangentsAtKey` called for all 4 keys with auto-bezier disabled, anchor A in / anchor B out spatial tangents preserved, inner anchor sides rescaled; anchor spatial tangents in output remain finite. PASS |
| Multi Shape/Mask & warnings (fake-AE harness) | Mask Path 3-vertex anchors with closed=true: midpoint key interpolates vertices and in/out tangents linearly, closed preserved, 1 ease dimension; mismatched vertex counts (3 vs 4) skip only that property with warning `vertex counts differ between the anchor keyframes (3 vs 4)` while a valid Opacity property still applies and warning is returned; Source Text property alone fails with `No keyframes could take the Multi curve.` and details naming the property/`text values can't be interpolated by a Multi curve`; no undo group opened. PASS |
| Multi roving/errors/rollback (fake-AE harness) | Selected roving keys are skipped (`skipped 2 roving`); anchors become the first/last non-roving selected keys; keys outside anchors/roving keys stay untouched; all roving → `Selected keyframes are roving.`; one non-roving among roving → `Multi curve needs two non-roving anchor keyframes.`; one selected key on each of two properties → `Multi curve needs two selected keyframes on one property.`; single selected key → `Multi curve needs at least two keyframes.`; no comp/no selection → open-comp / select-keyframes messages; invalid node counts or duplicate interior times → `The Multi curve is not valid.`; mid-apply `setInterpolationTypeAtKey` throw closes the undo group and reports `Multi curve could not apply to all selected keyframes.`; zero-length handles / flat midpoint segments produce finite eases and values. PASS |
| Live AE checks (pending) | In Dev 1.3.0 key Opacity/Rotation (1D), Scale/Color (2D/color), Position/Anchor Point (spatial), Shape Path/Mask Path (matching vertices) plus Text; select ≥2 keys and apply each built-in and edited custom nodes; verify generated key times/values, overshoot, exact spatial motion path + extrapolation, mask vertex morphs, vertex-mismatch/text warning modals, one-step undo (`Apply Multi Curvy`); verify editor drag/add/delete, max 12, save/duplicate/delete saved curves, per-mode undo/redo, auto-apply and Shift/Ctrl/Alt ignored in Multi; also check Simple curve in/mid/out error dialogs |

## Compact shape-only card + corner chips (user-confirmed live in After Effects on Windows, 18 Dec 2026)

| Test | Expected |
|---|---|
| Shape-only card | In compact view the SHAPE card contains only the shape picker; no FILL / STROKE buttons and no large colour tile remain; `#modeRow` and `.colors-panel` are hidden; roomy view keeps preset grid, FILL / STROKE row, swatch strip, eyedropper and hex untouched |
| Corner chips | Two identical 32 × 32 px chips overlay the picker top-right: mode chip left (`right: 44px`) and eyedropper colour chip right (`right: 6px`), 6 px gap; circular corners, 1 px border, input background, 18 px icons |
| Mode chip | Circle inherits the selected colour; solid disc = Fill, ring = Stroke; hovering shows `Paint mode: … — click to switch to …`; clicking toggles Fill ↔ Stroke, updates the shape preview (fill/stroke paths) and keeps the roomy FILL / STROKE buttons in sync |
| Colour chip | Eyedropper icon in theme text/white (not tinted by the selected colour); clicking opens the quick colour popover anchored to the chip; custom tile opens COLOR modal; picking palette/recent updates shape preview and mode chip colour; tooltip reads `Current color #RRGGBB — click to choose` |
| Two-column layout | Picker stretches to the card height (~176 px at 540 px panel), 72 px preview centred, chips overlaid top-right; the `>` chevron keeps its position but its hit area is trimmed to a centred 44 px band so it never overlaps the chips |
| Single-column layout | Picker min-height 150 px (~147 px rendered at 100% page zoom) with 72 px preview; order left → right is `[mode chip] [colour chip] ›` (colours right 32 px, mode right 70 px, chevron right 0) with 6 px gaps and no overlap; card height ~161 px, balanced with the controller card |
| Switching modes | Toggling Compact off returns `#currentSwatchBtn` to `.color-row` before `.swatch-strip`, hides the mode chip and restores roomy layout; toggling back on moves it into the picker again; colour/popover/state remain in sync |
| Regression | Shape chevrons, shape popover open/click-select/drag-release, Ctrl/Cmd recolour, COLOR modal, panel themes (Graphite + Dark Fantasy), page 1 zoom 85% and SIZE range all still behave; browser preview has no console errors |

## Dark Fantasy theme, sentence-case wordmark and SIZE 80–130% (theme/wordmark user-confirmed live in AE; new SIZE range browser preview PASS, AE pending)

| Test | Expected |
|---|---|
| Theme dropdown | Settings → Appearance shows one Theme row with dropdown (Graphite, Dark Fantasy) + 5-swatch palette strip; selecting a theme applies it live and persists as `theme`; no theme card grid and no display-font dropdown exist |
| Graphite untouched | Selecting Graphite restores the original palette, fonts (Baloo 2 / McLaren / Coptic Eyes for headings + wordmark), flat theme and controls; logo stays pink |
| Dark Fantasy look | Body has `data-cf-theme="dark-fantasy"`: neutral grey background (#191818) with subtle texture, panels #252323, controls #302d2c, grey-taupe frames, warm-grey text #d3c6b8, MedievalSharp headings/buttons, double outlines on panels, ornate pixel-corner modals with diamond divider, wine EXTRACT / grey-taupe CREATE |
| Category colours | Dark Fantasy suite pages keep distinct retro-vibrant colours: blue #4a93c4 (Anchor & Align / Curvy), green #63a97d (Keys & Ease), orange #d18a4c (Shape), rose #cf6f96 (Project / Timing), red #c0504a (System), brass #d4b35a (Springy), violet #a07fd6 (Special Effects); solver accent green-teal #3f9f88 |
| Display font scope | MedievalSharp applies only inside Dark Fantasy (panel titles, modal headings, suite headings, buttons, Theme row label); wordmark stays Coptic Eyes Latin; body copy stays Baloo 2; Graphite never uses MedievalSharp |
| Wordmark | Header reads `Control Freaky` on page 1 and `Freaky Controls` on pages 2/3 in every theme; Dark Fantasy colours it two-tone (#c8b7a6 + #e0d8cf), Graphite keeps its normal text colour; switching 1↔2/3 plays a clipped rise/fade word swap (old words out ~0.14 s, new words in ~0.32 s staggered, cleanup ~0.54 s) with no header height change and instant fallback under reduced motion |
| Logo | The Control Freaky logo stays pink `#ff5f8f` in both themes (standalone borderless 32 px on page 1; pages 2/3 use the matched single-colour pink hand logo at 32 px height) |
| Migration | Saved old theme names (Midnight Blue, Plum, Light Parchment, Slate, Sage, Warm Graphite, Espresso, Terminal) load as Graphite without error |
| Font bundle | `fonts/MedievalSharp-latin.woff2` + `OFL-MedievalSharp.txt` are embedded in Dev/builder output (fonts count 7) and the heading font renders in CEP |
| SIZE range | Slider min 80 / max 130 / step 1; setting 130% shows `130%` and zoom 1.495 on pages 2/3 (1.2708 on panel 1); 100% keeps zoom 1.15 / 0.9775 and renders as before; 80% gives 0.92 / 0.782; saved values outside the range clamp; double-click slider or readout resets to 100% and persists |
| High zoom layout | At 520 px panel width, 130% falls to a single column with vertical scrolling and no horizontal overflow; header/footer stay full size; modals/popovers remain usable; returning to 100% restores columns according to the shared thresholds |
| Browser preview | `index.html` preview shows the dropdown, live switching, pink logo in both themes, sentence-case wordmark, SIZE range 80–130% with 100% unchanged and no console errors |

## Panel balance — page 1 at 85% of suite pages (user-confirmed live in After Effects on Windows, 18 Dec 2026)

| Test | Expected |
|---|---|
| Page 1 zoom | At SIZE 100%, page 1 `#appContent.style.zoom` is `0.9775` (85% of pages 2/3's `1.15`); panels 2/3 stay `1.15`; header, footer and modals are unscaled |
| Shared slider | SIZE slider runs 80–130% with one shared value and label across all three tabs; 130% gives page 1 zoom `1.2708` and pages 2/3 `1.495`; 80% gives page 1 `0.782` and pages 2/3 `0.92`; double-click still resets to 100% |
| Tab switching | Switching 1 → 2 → 3 → 1 updates `#appContent` zoom immediately (no slider change), columns re-evaluate on page 1, and returning to page 1 restores its 85% factor |
| Columns | With Auto columns on page 1 at SIZE 100% Balanced, a panel around 684 px wide (694 px with scrollbar) switches to two columns; 520/600 px stays one column; manual One/Two overrides still win; no horizontal overflow across 80–130% |
| Typography balance | Page 1 panel titles read visually level with suite section headings in both themes: Graphite `.panel-title` 12 px (vs suite heading 10 px × 1.15 zoom); Dark Fantasy `.panel-title` 14.5 px (vs suite heading 12.5 px × 1.15); naming `.text`/`.select` are 12 px; drag labels/values/hints stay legible; modals/other pages keep their existing sizes |
| Regression | Page 2/3 layouts unchanged at every SIZE value; Graphite/Dark Fantasy switching, Springy modals, drawers and popovers still behave; browser preview has no console errors |

## B4 UI polish (pending runtime validation)

| Test | Expected |
|---|---|
| Preset memory | Size set on one shape returns when switching back; Rounded Rect keeps its own rectangle proportions; RESET restores shape defaults |
| Shape defaults & migration (19 Dec 2026) | First visit to any unvisited shape starts from that shape's own default: Rounded Rect 100 × 60 unlinked, every other shape 35 × 35 linked — selecting a shape right after Rounded Rect does not inherit 100 × 60. Per-shape edits still return when switching back (browser preview PASS: rect nudged 101 × 60 returns after eye/circle/hand; circle 35 × 35; no console errors). One-time `cfPresetDimsDefaultsV1` migration drops all non-rect saved dims, resets a non-rect current shape to 35 × 35 linked, keeps a saved Rounded Rect size (extracted-block unit test PASS for polluted, rect-current, and already-flagged cases); live AE confirmation of saved host settings pending |
| Modal focus | Opening a modal moves focus inside; Tab/Shift+Tab cycle inside it; closing returns focus to the opener |
| Screen reader status | Toasts and update status expose `role="status"` live regions |
| Browser preview | Opening `index.html` in a browser allows settings, modals, match, appearance editing, solver highlight and CREATE/EXTRACT mocks without After Effects |

## Edit Appearance live preview and undo commit (pending runtime validation)

| Test | Expected |
|---|---|
| Live preview | Dragging any Edit Appearance field still updates the selected controller live |
| Apply then undo once | After APPLY, one Ctrl/Cmd+Z returns the controller to its appearance before EDIT APPEARANCE opened |
| Cancel paths | CANCEL, ×, Escape and backdrop restore the original appearance |
| Apply without changes | Controller appearance is unchanged |
| Alerts | Invalid/no selection still shows the panel message modal and leaves the controller untouched |

## In-panel color picker modal (pending runtime validation)

| Test | Expected |
|---|---|
| Eyedropper and hex readout | Both open the COLOR modal seeded with the current color |
| Saturation/value field and hue slider | Drag updates preview and hex live; drag continues outside the field until mouseup |
| Hue slider keyboard | Arrow keys step 1°, Shift+arrow 10°, Home/End jump to 0°/360° |
| Hex input | Valid 3- or 6-digit input updates preview live; Enter applies and closes; invalid input shows inline error and restores last valid value on blur |
| Copy | Copies `#RRGGBB`; button briefly reads COPIED |
| Swatches and recent | Clicking applies to the draft; DONE adds the color to Recent (max 8, no duplicates, persisted across restart) |
| Cancel paths | CANCEL, close, Escape and backdrop keep the previous color |
| Regression | Panel swatches, fill/stroke preview and controller creation still use the chosen color |

## CEP shared drag-field compatibility (validated for 1.1.4 in AE 26 and AE 27)
- [PASS] Controller Width, Height, Stroke and Opacity drag left/right in AE 26 and AE 27.
- [PASS] Edit Appearance Width, Height, Radius, Stroke, Opacity, Offset X/Y, Rotation and Scale drag left/right.
- [PASS] Drag can begin over label, fill or displayed value region.
- [PASS] Drag continues outside field and stops on mouseup outside.
- [PASS] Window blur ends active drag without leaving `.dragging` state.
- [PASS] Right-click and double-click direct value editing still work.
- [PASS] Keyboard arrows, Home/End and Page Up/Down still work.
- [PASS] Linked Controller Width/Height and linked Appearance Width/Height remain synchronized.

## Unified Curvy editor + Copy from keys + preview animations (production, 19 Dec 2026; browser preview + fake-AE harness PASS, live AE validation pending)

| Test | Expected |
|---|---|
| Unified library & tabs | Three tabs: `1` Simple presets (`#curvyDefaultPresets`, 5 presets), `2` Multi-keyframe presets (`#curvyMultiPresets`, 7 presets: Anticipation, Overshoot, Back, Bounce, Elastic, Sharp Bounce, Heavy Bounce), `3` Saved curves (`#curvySavedPresets`, both kinds); tabs only filter the library, graph stays unified; `#curvyDefaultPresets` + `#curvyMultiPresets` render as 40x32 swatches; Saved shows empty state and saved Simple + Multi together; legacy `cfSuiteCurves` + `cfSuiteMultiCurves` migrate once into `cfSuiteCurvesUnified` (legacy keys kept; cap 12 unless legacy count higher); Save switches to tab 3; delete returns empty state. Browser preview PASS for 3 tabs/panels, preset click staying on tab 2, save tab 3, delete. |
| Unified graph & auto-fit grid | `#curvyGraph` rebuilt dynamically; default Ease In-Out = 2 nodes, 2 handles always visible, view `0.00…1.00`, bordered 0…1 grid box fills full height (border height 244) with six uniform `--soft` 0.16 grid lines; controls (0.3, 1.22) removed. Overshoot preset expands view continuously (-0.10…1.24), box shrinks so overshoot sits outside border; Sharp Bounce / Heavy Bounce load 8 / 5 nodes in full-height 0…1 view; values clamp to node −2…3 / handle tips −2.2…3.2. Browser preview PASS. |
| Node editor gestures | Ctrl+click on curve (Win) / Option+click (Mac) splits at pointer with hover ghost (3 nodes from default, 2 handles selected); Ctrl+click internal node deletes (back to Simple, 2 visible handles); Alt/Cmd+click pulls out collapsed handles (tested Bounce collapse → pull-out returns `in` + `out`); normal handle drag moves paired handles, Alt/Cmd+drag moves one independently; Shift+drag locks dominant axis with dashed guide (Sharp Bounce node: x moves, y locked 8 → 8, guide shown during drag only); drag handle to node collapses; double-click internal node or Delete key deletes; double-click empty area resets Ease In-Out and returns the full-height 0…1 view; right-click Add Point Here / Pull Out Handles / Delete Node / Reset menu; endpoints selectable, not draggable/deletable; max 12 nodes; full 50-step undo/redo including type switches. Browser preview PASS. |
| Copy from selected keyframes | Copy button beside Redo calls `curvyImport`; mock cycles Opacity 4 keys (custom 4-node Multi), Position 5 keys (matches Back), Scale 3 keys (custom 3-node Multi), Rotation 2 keys (matches Ease Out Simple), pushes one history step, shows toast `Loaded easing from … · N keys (mock)`, never auto-applies. Browser PASS with mockHost. Fake-AE `cfCurvyImport` PASS: Simple 2-key eases influence/speed inversion (0.25/0.1/0.75/0.3); whole-span interior inclusion (selected [1,4] → 4 nodes, t/v normalised); Linear sides → 1/3 chord handles; spatial arc-length progress + finite handles; Text 3 keys falls back to time nodes with warning; multiple-property / Hold / roving-only / one-key / no-comp errors (copy requires exactly one property). |
| Apply routing & auto-apply | 2-node curve → `curvyApply` `{curve:[x1,y1,x2,y2], sections}` (Shift/Ctrl-Cmd/Alt sections + right-click menu/in tooltip); 3+ nodes → `curvyApplyMulti` `{nodes}` (modifiers ignored, single Apply Multi Curve menu/tooltip); browser preview MockHost summaries verified for Simple (`Curvy applied to selected keyframes (preview)`) and Multi (`Multi curve applied · N keys inserted (preview)`); auto-apply ON routes Simple/Multi respectively; auto OFF no call; copy does not trigger auto-apply; warnings open CURVY modal, auto errors toast only. Browser PASS. |
| Preview animations (Eye) | Eye button beside Heart hides graph and shows `#curvyPreview` same stage; clicking preview stage cycles ball glide 0→10 → pendulum ping-pong → ball scale from center → glide. Glide: pill track, 17 even-time dots, 3 same-size ghosts (`r=11`), 0/10 ticks; Pendulum: pivot/rod/bob −68°…+68°, same dots/ghosts, forward cyan `rgb(67,198,216)`, reverse muted `rgb(111,141,149)` via `is-reverse` with dwells, 0/10 labels; Scale: centered ball 25%→100% (`r=60` target), dashed 100% ring + label, **no dots**, no ghosts; timing 1.0 s travel (glide hold 220 ms, pendulum dwell 120 ms); switching presets while preview updates live; Eye again restores graph. Browser preview PASS (all modes, reverse color, scale ring/no dots). |
| Host limits & regression harness | Fake-AE harness PASS after limit updates: Simple in/mid/out messages; Multi scalar overshoot, outer-side preservation, 2D ease dims, colour clamp, spatial path/overshoot/tangents, Shape morph + mismatch warning, text warning, roving/errors, rollback, finite zero-length handles; new `cfCurvyImport` tests PASS. `tools/curvy-host.js` injects into `jsx/host.jsx`; `CF_api` cases `curvyApply`, `curvyApplyMulti`, `curvyImport`; `mockHost` supports all three. |
| Live AE checks (pending) | In Dev 1.3.0: page 3 → CURVY; verify default 12 swatches & full-height grid; split/cut/pull-out/paired/independent/magnetic/reset gestures; save unified curves + restart persistence; Copy from real selected keys (Opacity 2 & 4 keys, Position, Scale, Shape Path, Text fallback, Hold error, multi-property error) and compare loaded graph against timeline; Apply Simple (sections) and Multi (replaces interior keys, overshoot/undershoot outside box); Eye preview three examples; theme Dark Fantasy check. |

## Curvy node repair - default handle lengths (20 Dec 2026)

| Test | Expected |
|---|---|
| Repair evens handles | Alt/Cmd+click an internal node with broken handles aligns both hi/ho along the unit bisector of their directions and resets x lengths to the default one-third of each adjacent time gap (`dxHi = prevDt/3`, `dxHo = nextDt/3`), clamping the common slope to both vertical limits and tip range. Pull-out on an internal node with one collapsed handle derives slope from the live handle and resets both to default gap/3; both-collapsed uses auto tangent + defaults; endpoints use gap/3. Right-click `Smooth Handles` only appears for broken nodes; one undo step + auto-apply. Browser preview PASS: Overshoot node1 with a purpose-made long out handle + Alt+click repair → `hi [0.1867, 0.1137]` (0.56/3), `ho [0.08, 0.0487]` (0.24/3), cross `-0.000004` (paired); menu broken `[Smooth Handles, Delete Node]` → smooth `[Delete Node]`; no console errors. |

## Panel height fit B3, combined Paste tile, Panel 1 headings & Springy Alt labels (20 Dec 2026)

| Test | Expected | Result |
|---|---|---|
| Vertical B3 height fit | At single-column panel widths < 720 px, pages 2/3 use compact chrome + 46 px tiles / 22 px icons / 10.2 px labels; KEYS & EASE is 4 x 2 (8 tiles); Panel 1 panels grow internally via --cf-p1-grow so all three tabs end at the same height, with no inner scrollbar. | Browser preview PASS at 440 / 500 / 560 / 640 / 680 px: Panel 1/2/3 visible heights within 0.5 px (e.g. 500 px: 852.4 / 852.1 / 852.1 px; grow 5.776 px per panel side, floors 741 px); scrollOk true at every width; 80–680 px uses vertical rules. |
| Compact & wide fallback | Compact mode does not inflate Panel 1 padding (falls back to bottom-pad floor); >=720 px / two-column keeps original tile density. | PASS: compact at 500 px grow 0px, panel padding 6/7 px, bottom pad 249 px, pages 852.4 / 852.1 / 852.1; wide 900 px data-columns=2, grow 0px, tile min-height 36 px / row direction, floors 823 px, pages matched. |
| Combined Paste Ease / Paste Values | Paste Values tile removed; Paste Ease has data-alt-meta Paste Values; holding Ctrl/Cmd swaps badge + icon + label to Paste Values; Ctrl/Cmd click routes to pasteValues, normal click routes to pasteEase; release restores. | PASS: 8 KEYS tiles in 4 columns; modifier preview showed label Paste Values, badge Ctrl visible, mod-active true, icon hash changed; recorded CF_BRIDGE.callHost payloads: Ctrl click → { suiteRun: { id: pasteValues, modifier: "" } }, normal click → { suiteRun: { id: pasteEase, modifier: "" } }; release restored Paste Ease and tip "Paste keyframe ease · Ctrl/Cmd: paste values". |
| Springy Alt preview titles | Holding Alt keeps Overshoot / Bounce / Loop / Wiggle / Squash labels (no "Remove Springy" wrap), swaps icon to trashcan, shows Alt badge, and restores on release. | PASS at 500 px: all five labels unchanged in one line (lineH 11 px, tileH 46 px), icons changed and badges shown while Alt held; tips "Overshoot — hold Alt" etc.; keyup restored original tips and removed mod-active; removal action unchanged. |
| Panel 1 section headings | Panel 1 titles show line — TITLE — line centered like suite sections; helper title hints stay centered between the same lines with no panel/height nudge; COLORS title centered with hex at right; compact still hides titles. | PASS: all five .panel-title flex centered (16.4 px high, 459 px wide); COLORS title center offset 0 px, hex abs at right (~10.8 px inset) with panel-bg mask; SHAPE hover hint lines equal (142.7 / 142.7 px), panel heights identical before/after hover; MATCH / RIG tool / CONTROLLER / RIG / COLORS hints had symmetric lines and no overflow; compact kept grow 0 and padding 6/7. |
| Build & staging | Dev 1.3.0 rebuild/install + production staging build complete. | npm run test PASS (Dev 1.3.0 installed, integrity PASS); npm run build PASS (dist/ControlFreaky_CEP staged, 75 files, 1.3.0). |

## Panel scale normalisation — Proposed 100% (21 Dec 2026)

| Test | Expected | Result |
|---|---|---|
| Zoom table | Vertical <720 px: P1 0.870 / P2 1.104 / P3 1.0235 at SIZE 100%. Wide >=720 px: P1 1.007 / P2 1.2535 / P3 0.989. SIZE 80–130% scales all proportionally. | PASS: browser iframe checks at 500 px: page1 zoom 0.870, page2 1.104, page3 1.0235; 875 px: 1.007 / 1.2535 / 0.989; slider 104–120% gave 0.9048 / 0.9396 / 0.9744 / 1.0092 / 1.044 on P1 with no overflow. |
| Single column everywhere + controls removed | Panel 1 always single-column; footer column-cycle button and Settings Advanced Column switch removed; settings modal opens cleanly. | PASS: workspace class single + data-columns 1 at all widths; #columnCycleBtn / #columnModeSelect / #advancedSettings absent; theme overlay opens with no console errors. |
| Shared height, Panel 1 growth, suite gap spread | Tallest natural page = target. Panel 1 blocks grow via --cf-p1-grow in Roomy (5 blocks) and Compact (4 blocks incl. compact shape card); shorter suite pages split spare height into their section gaps; content bottoms align and no inner scrollbars. | PASS: 500 px vertical Roomy heights 782.13 / 781.63 / 781.95 px; content bottoms 829.7 / 832.0 / 831.1 px; P1 grow 8.38 px/side; P2 gap 7.1 px, P3 4 px. 420 px: P1/P2/P3 783.87 / 783.84 / 784.0 px; P3 gap 12.96 px; bottoms 831.6 / 833.7 / 833.5 px. 440/560/640/680 px all equal (within 0.6 px). |
| Compact matched height | Compact natural height matches Roomy at same zoom/font sizes; no height jump Roomy↔Compact; taller picker/rows/buttons at unchanged typography. | PASS: 500 px compact tabs 782.13 / 781.63 / 781.95 px; grow 10.475 px/side × 4 blocks; picker 267 px (246 + 2×grow); compact toggle synchronous (immediate grow/picker updated); 420 px compact tabs 783.9 / 783.8 / 784.0 px; 875 px wide compact 819.7 / 819.8 / 819.9 px. |
| Wide single-column + row tiles | Wide 720–1100 px keeps Panel 1 single column with wide zoom table; pages 2/3 row tiles; all three pages equal and content aligned. | PASS: 875 px: P1 819.7, P2 819.79, P3 819.88 px; grow 0; gaps P2 6.64 / P3 6.95 px; tile row flex / min-height 36 px; 720/760/1000/1100 px consistent. |
| Tab switch & slider stability | Tab switches apply new page zoom immediately; SIZE slider sweep has no alternating layouts, transient tall state/overflow. | PASS: immediate after tab.click() zoom is already 1.104 / 1.0235 / 0.870; slider sweep 104–120% each input produced expected zoom + grow synchronously, scrollHeight == clientHeight throughout; settled scrollOk true. |
| One-time SIZE reset | First boot under new build resets saved uiScale to 100 once via cfUiScaleRebase100V1; subsequent slider values persist (code path). | PASS: cfUiScaleRebase100V1 set to 1 on boot; slider 100%; settings save called via migration return path. |
| Regression | Panel 1 title lines/hints, combined Paste Ease Ctrl/Cmd, Springy Alt titles still intact. | PASS: title/hint tests from previous section unchanged; combined tile retained 8 × 4-col grid; Springy alt labels unchanged; no console errors. |
| Build & staging | Dev 1.3.0 rebuilt/installed; production staging 75 files. | npm run test PASS (integrity PASS); npm run build PASS (75 files, 1.3.0). |

## Gap-spread cap + section padding balance (21 Dec 2026)

| Test | Expected | Result |
|---|---|---|
| Cap gap growth, pad sections instead | Shorter suite page gets at most +4 logical px per gap; remaining spare height shared equally into section top/bottom padding via --cf-section-extra; total page heights still equal and content bottoms align. | Browser preview PASS: 420 px P2 gap 4 / pad 4 px; P3 gap 8 px + 1.98 px pad, padded 5.98/5.98 px (heights 783.87/783.84/784.0; bottoms 831.6/833.7/833.4). 500 px P2 gap 7.1 px pad 0 (spare < cap; heights 782.13/781.63/781.95). 560 px P2 gap 8 px + 3.02 px pad, padded 7.02/7.02 (heights 811.71/811.44/811.64; bottoms 859.4/861.8/861.1). 640 px P2 gap 8 px + 7.54 px pad, padded 11.54/11.54 (heights 851.73/851.18/851.55). 875 px unchanged: P2 gap 6.64 / P3 6.95, pad 5/6; heights 819.7/819.79/819.88. scrollOk true everywhere; no console errors. |

## Auto-fit panel height + footer Auto/Manual SIZE toggle (21 Dec 2026)

| Test | Expected | Result |
|---|---|---|
| Auto-fit default heights | Footer SIZE slider hidden; auto-fit solves scale 72–130% so tallest page + padding fills scroll area; clamps at 72% (scroll) / 130% (spare); no overflow inside range. | PASS (500 px wide): 850 high -> 93% spare 6.8 px fits; 1000 -> 115% spare 12.6; 520/680 -> clamp 72% (scroll 642/437, 642/597); 1150/1300 -> clamp 130% spare 32.1 / 182.1. Wide 875: 850 -> 91% spare 7.5; 1300 -> clamp 130% spare 131.8. Compact 1000 -> 115% spare 11.6. |
| Footer Auto/Manual toggle | #scaleModeBtn sits before .scale-control on all tabs; Auto hides slider with Auto tooltip; click enters Manual with slider visible initialized to current fit rounded; toggle off returns to Auto and hides slider. | PASS: auto tooltip Size: Auto-fit (93%) — click for manual SIZE slider, scale hidden; toggle on -> active, tooltip Size: Manual (93%) — click for auto-fit, slider visible range 72–130 value 93; toggle off -> auto 93% hidden. |
| Manual slider | Manual range 72–130; value updates layout, may scroll; double-click resets 100%; auto-fit disabled while manual. | PASS: 100% target 776.9 px scroll 793 > 767; 72% spare 124.9 px; dblclick resets label/slider 100% and scroll needed; auto re-enable hidden slider. |
| Tabs / compact / wide | Equal heights/tab switching with auto scale; compact toggle keeps auto scale and fits; wide layout uses wide table; solver never overflows due to wrap jump. | PASS: vertical 500x850 tabs zoom 0.8096 / 1.0274 / 0.9525 all scrollOk; compact1000 same auto 115% and fit; wide850 single-column + row tiles fit; solver best non-overflow fix verified at wide 850/852/853 (91% spare 7.5, not 72%). |
| Persistence fields | uiScaleAuto saved/bootstrapped (default true) with manual uiScale; host-api bootstrap and saveSettings keys updated; jsx host rebuilt. | Code: state.uiScaleAuto true, settingsPayload includes it, mock bootstrap includes it, tools/host-api.js loadSetting(uiScaleAuto, 1) + keys includes uiScaleAuto; build:host regenerates jsx/host.jsx. |
| Regression | Existing equalisation/gap cap/compact/panel headings/Paste+Springy intact. | PASS: p2 gap/pad spread values in live DOM; no console errors; tabs equal. |
| Build & staging | Dev 1.3.0 rebuilt/installed; production staging 75 files. | npm run test PASS (integrity PASS); npm run build PASS (75 files, 1.3.0). |

## Variant right-click menu + hover three-dot cue (21 Dec 2026)

| Test | Expected | Result |
|---|---|---|
| Cue marking | 18 suite tiles (non-planned with data-alt-*), MATCH/RESET/CREATE/EXTRACT and 8 RIG buttons get .has-variants + 3-dot .variant-cue; planned tiles excluded; no one-time tip DOM. | PASS: 30 marked (18 tiles, 8 RIG, 4 buttons), 30 cues, 3 <i> each, planned 0, no .variant-tip. RIG marked via MutationObserver/timers after render. |
| Cue look & modifier suppression | No box/background/border; dots colored section accent (or theme accent for panel controls); opacity 0 default -> .85 hover/focus-visible; hidden when modifier preview active. | PASS: cue backgroundColor transparent, border 0, color/dot rgb(67,198,216) on Anchor/Shape cyan tiles, 2.5 px dots; body.mod-shift rule present and hides cue; opacity 0 idle. |
| Suite tile menu | Right-click Fit to Comp/Springy/Paste Ease shows base + modifiers with icons (variant-specific where available), correct key labels; item runs immediately; labels/icon restore after menu. | PASS: Fit to Comp -> Fit to Comp (Click) / Fit Width (Shift) / Fit Height (Ctrl/Cmd), icon hashes 230279460 / 3950355543 / 2409473413; Springy Overshoot -> Remove Springy (Alt) with trash icon hash; Paste Ease -> Paste Values (Ctrl/Cmd) icon; clicking Fit Width closed menu, tile restored to Fit to Comp, no mod-active. |
| Panel controls menu | MATCH/RESET/CREATE/EXTRACT and RIG tools list all variants (incl Alt+Shift, Appearance Ctrl recolor, Controllers Shift/Alt); icons for RIG; items execute via synthetic modifier click. | PASS: CREATE shows 4 items (Click/Shift/Alt/Alt+Shift) no icon; RIG Parenting items parent_light.png / chain_light.png / parent_light.png; selecting Alt+Shift Each in Place closes menu; no console errors. |
| Close/key/guard | Outside mousedown, click, scroll, Tab, Esc, blur/resize close; menu clamped; planned tiles and Curvy graph unaffected; Curvy keeps own menu. | PASS: outside mousedown closes; Escape closes; planned right-click leaves variant menu hidden; Curvy graph right-click leaves variant menu hidden while existing #curvyMenu opens. |
| Build & staging | Dev 1.3.0 rebuilt/installed; production staging 75 files. | npm run test PASS (integrity PASS); npm run build PASS (75 files, 1.3.0). |

## RIG labels, Panel 1 T toggle, spacing polish & Curvy auto-refit (21 Dec 2026)

| Test | Expected | Result |
|---|---|---|
| RIG labels and mode-aware wording | 8 RIG buttons show title-case labels under icons (vertical/compact) or to the right (wide >=720 px); IK/FK labels follow active mode (Work in IK / IK Mode / Switch to FK; Work in FK / FK Mode / Switch to IK) and Shift previews match-only wording; helpers are descriptive and mode-aware. | PASS production preview: default labels Create Rig / Work in IK / Work in FK / Attachment / Joint Pads / Parenting / Appearance / Controllers; clicking toik -> IK Mode / Switch to FK, hover tofk title `Match and switch IK to FK`; clicking tofk -> Switch to IK / FK Mode; Shift labels Match FK to IK / Match IK to FK with `... without switching` helper. |
| Modifier label swaps & destructive color | Shift/Alt/Ctrl swap RIG labels (Duplicate Limb, Remove Rig, Remove Attachment, Align Anchor, Chain Layers, Remove Parenting, Replace Shapes, Recolor Controllers, Tag/Untag Controllers) with white destructive text (red border/badge only) and accent solver label on active mode. | PASS: alt labels Remove Rig/Remove Attachment/Remove Parenting/Untag Controllers white rgb(233,231,226) with .destructive; shift/ctrl lists match; paint preview centred on actual icon; no label clipping at 420-875 px. |
| Focus ring | `.rig-btn:focus-visible` uses themed accent outline, never the browser default orange ring. | PASS: computed outline solid 2px accent (Graphite rgb(143,167,196)) after focus-visible; no UA auto outline. |
| Footer T labels toggle | T button visible on Panel 1; shared hidden state across pages; contextual tooltip Hide/Show RIG labels (page 1) vs Hide/Show tile labels (pages 2/3); RIG button height fixed when labels hide, hidden icon 32 px centred. | PASS: page1 T visible with tip Hide RIG labels; click hides RIG labels, aria-pressed true, tip Show RIG labels, button height stays 72; page2 inherits hidden labels with tip Show tile labels; clicking there restores labels and returning to page1 shows them; no overflow. |
| Sizing & spacing | RIG icons 29 px / labels 13 px; vertical buttons 72 px, wide row 48 px, gaps 8 px roomy / 6 px compact; icon+label group vertically centred; FILL/STROKE 38 px; MATCH/RESET 38 px. | PASS: 500x850 icon top 10.13 px = label bottom 10.13 px; 640x850 9.31/9.31; wide row flex-direction row, button 48 px; FILL/STROKE 38, MATCH/RESET 38; compact 500x850 labels shown, no overflow. |
| Header centring & equalisation | Page 1 headings centred (top padding vs title margin equal); suite headings (pages 2/3) centred; growth split around headings, panel bottoms and gaps; total heights unchanged; Page 3 unchanged at target. | PASS: 500x850 P1 topToTitle 9.78 vs titleToFirst 8.78, lastToBottom 9.78; 640x850 P1 12.11/11.11/12.11; P2 header top 5.75/4.75 (500), 10.34/9.34 (640); 875x850 P1 grow 0, heading 9.02/8.02, panel gap 8; all scroll heights equal available height. |
| Auto-fit scale | Vertical and wide heights stay filled after labels/controls/spacing changes. | PASS: 420x850 96%, 500x850 93%, 640x850 86% (grow 11.86 px), 875x850 89% (baseline 91%), 875x1000 106% (baseline 109%), 875x850 compact 91%; no scroll overflow. |
| Curvy library auto-refit | Toggling the Curvy library on Panel 3 immediately re-solves auto-fit height without resizing; hidden then shown returns scale and fills panel. | PASS: 640x850 86% -> 92% (hidden) -> 86% (shown), scrollOk true; 500x850 93% -> 97% -> 93%, scrollOk true; 875x850 stays 89% (target page unchanged) with layout re-solved; no console errors. |
| Build & staging | Dev 1.3.0 rebuilt/installed; production staging 75 files; temp mockups removed. | npm run test PASS (integrity PASS); npm run build PASS (75 files, 1.3.0). |

## Inline SVG RIG icons, static RIG menus + native Chain Layers / unified Unparent (21 Dec 2026)

| Test | Expected | Result |
|---|---|---|
| RIG inline SVG icons | 8 Page 1 RIG buttons render `.rig-svg-icon svg`; no legacy PNG `<img>`; 29 px logical icons; 8 base kinds/labels match. | PASS headless browser (8 SVGs, 0 imgs; base kinds/labels verified); AE runtime TODO. |
| RIG hover motion | IK loops 2.4 s and FK loops 2.2 s only on hover/focus; all other icons play one-shot springs; IK end controller moves right/up; no idle loops at rest. | PASS headless browser (all 8 hover names/counts, IK end x/y delta, rest animation names none except one-shot swap-in). |
| Shift preview / Duplicate Limb | Shift swaps Parenting→Chain Layers, Joint Pads→Align Anchor, Appearance→Replace Shapes; IK/FK do not loop without hover; Duplicate Limb rests split + copy badge hidden and replays split on each hover enter. | PASS headless browser (static split transforms, copy display none, animationstart 1→2, IK/FK names none). |
| Alt / Ctrl previews | Alt Parenting label `Unparent`, knife icon, no destructive class/badge, hover replays `cfKnifeSlice`; Ctrl Appearance tinted Recolor Controllers SVG (`rgb(40,215,244)` default) with no `.paint-icon`. | PASS headless browser. |
| Static RIG context menus | Right-click each of 8 RIG buttons shows matching labels and inline SVG icons (Parenting: Parenting / Chain Layers / Unparent; icons include chain + knife; Duplicate Limb static split pose; Create Rig base stays bone while Shift held); zero active animations/transitions even when hovered. | PASS headless browser (all 8 menus, labels/icons, static split pose, Shift-held base check, hovered row static). |
| Panel 2 Chain Layers tile | No Daisy Chain tile/label remains; Chain Layers tile uses shared chain-nodes markup and `cfRigNode` stagger (0 / .08 / .16 s); action is `chainLayers`. | PASS headless browser; markup compared to `CF_RIG_ICONS.chain.svg`. |
| Visual Parenting tile | Tile label/action/stroller stay; Alt preview shows `Unparent` + `.cf-ico-knife` + Alt badge and knife hover animation; releasing Alt restores; click routes to native parent action (`toLast`), Alt-click to `unparent`. | PASS headless browser (mock host interceptor calls). |
| Visual Parenting context menu | Alt row reads `Unparent`, knife icon static, no animation. | PASS headless browser. |
| Pin-order modal UI | `runChainLayers` first call shows `#pinOrderOverlay` with pin names, layer name message; up/down and REVERSE reorder rows; CHAIN sends chosen `pinOrder` ids in second `chainLayers` call and closes; CANCEL resolves null with no second call; Escape/backdrop/close wired. | PASS headless browser simulation (reorder Hand/Head/Foot → reverse Foot/Head/Hand → payload `["c","a","b"]`; cancel checked). |
| Shared routing | Panel 2 Chain Layers tile click calls `CF_BRIDGE.runChainLayers` → host `chainLayers`; Panel 1 Shift+Parenting click routes to same action. | PASS headless browser interceptor for both panel paths. |
| Host layer chain | `doChainLayers` 2+ selected layers unparents all first then chains top selected layer as root (A root ← B ← C), summary, single undo group `Control Freaky - Chain Layers`. | PASS mock-AE host harness. |
| Host path point chain | Creates one null per vertex at comp positions (incl. shape group transform), first point root, nulls moved before source layer, unique Layer Control names on source, slider controls only on tangent points, ES3-compatible expression (no let/const/arrow/forEach) with escaped control names, existing path expression rejected before undo, rollback on error. | PASS mock-AE host harness (positions, chain, controls, sliders, expression syntax, guard, group transform); real AE expression playback TODO. |
| Host puppet pin chain | First call returns needsPinOrder + pin ids/names without undo; ordered second call builds nulls in chosen order (first pin root), unique Layer/control names, ES3 pin expressions on every pin; stale order rejected; existing pin expression rejected. | PASS mock-AE host harness; real AE pin expression playback TODO. |
| Preferences / compatibility | Path and pin chains need neither JavaScript expressions engine nor Allow Scripts to Write Files and Access Network (no FFX/file writes; standard slider controls + ES3 expressions). | Code/harness evidence PASS (no file IO, generated expression syntax checked); AE runtime check with Legacy ExtendScript + file access disabled TODO. |
| Reduced motion | `prefers-reduced-motion: reduce` disables RIG swap-in and hover/loop animations (and new suite chain/knife animations). | PASS headless browser emulation (RIG IK upper + svg animation names none). |
| Docs / embedded scripts | `visualParenting` and `daisyChain` removed from `tools/suite-data.json` and generated `jsx/host.jsx`; docs updated; legacy `icons/` PNGs retained only for rollback/reference. | PASS (`JSON` parse, host string scan, `node --check` host copy, docs updated). |
| Build & staging | `npm run test` rebuilds/installs Dev 1.3.0 with `js/rig-icons.js` in bundle and integrity PASS; `npm run build` stages production. | PASS: Dev install integrity PASS; staging 76 files, 1.3.0; AE runtime pending. |

### Fix regression - Chain Layers puppet pins `null is not an object` (21 Dec 2026)

| Test | Expected | Result |
|---|---|---|
| Effect Parade invalidation | Each Layer Control is added by re-acquiring `ADBE Effect Parade`, adding the effect, re-acquiring the new effect at `property(numProperties)`, naming it and writing `property(1)` (fallback matchName). No cached parade/effect reference is reused. | Code evidence PASS (`cfChainAddLayerControl`, host syntax PASS); live AE runtime TODO. |
| Pin re-acquire | After Layer Controls exist, puppet pins are rebuilt from `allPuppetPositionPins(layer)`, matched by ordinal → id → name, and expressions are written to fresh `pin.position` refs. | Mock-AE harness PASS 20/20; live AE runtime TODO. |
| Rollback | Added Layer Controls are removed by name with fresh Effect Parade lookup; created nulls removed; undo group closed. | Code evidence PASS; error path not AE-tested. |

## Chain Layers options, controller helpers & pin identification (21 Dec 2026)

| Test | Expected | Result |
|---|---|---|
| Shared modal trigger | Path-point and puppet-pin Chain Layers first call returns `{needsChainModal:true, mode, layerName, ...}` without applying; layer mode stays direct (no modal, no helpers). Second call carries `confirmed:true`, `expectedMode`, `useNulls`, Panel 1 `state`, and `pinOrder` for pins. | PASS browser preview + mock-AE harness; layer mode direct verified by harness/browser routing. |
| Use nulls checkbox + persistence | Modal shows `Use nulls`; first run default checked (`cfChainUseNulls` absent); confirm saves chosen value; next modal restores last confirmed choice. | PASS browser preview (default checked; uncheck confirm → localStorage 0; next modal unchecked; cancel leaves stored choice). |
| Null vs controller helpers (paths) | Checked creates nulls as before; unchecked creates real controllers via `createControl` with Panel 1 preset + FILL/STROKE/colour/size/stroke/opacity/offset/rotation/scale style, comp positions, chain root/order, layer controls, tangent sliders and ES3 expression. | PASS mock-AE host harness (circle preset, 3 controllers, positions, parent chain, controls/expression; null path still PASS); live AE runtime TODO. |
| Null vs controller helpers (pins) | Unchecked pin chain creates ordered controllers with Panel 1 style, first chosen pin root, pin expressions set on fresh pin.position refs, markers cleaned. | PASS mock-AE host harness (roundedRect preset, chosen order Two→One, controllers + expressions, markers 0); live AE runtime TODO. |
| Pin SVG map | `#pinMap` draws numbered dots at normalised comp positions + dashed chain lines; row focus/hover highlights matching dot; reorder/reverse updates dot order/numbers and list together. | PASS browser preview (dots `a1,b2,c3` → `b1,a2,c3` → `c1,a2,b3`; focus highlights `a`). |
| Comp-viewer markers | First pins call creates 2 guide marker layers per pin (badge shape + digit text), shy, dark fill/cyan stroke/white digit, `CFCHAINMARKER|id|kind` comments, size/offset/clamp; numbers 1..N; updateMarkers renumbers live; cleanup on confirm/cancel/stale/next run. | PASS mock-AE harness (6 marker layers, guide/shy, texts 1/2/3 → 2/3/1, confirm/cancel cleanup, undo groups balanced); live AE visual/undo-step check TODO. |
| Modal confirm/cancel payloads | Confirm sends `confirmed`, `useNulls`, `expectedMode`, `state`, and `pinOrder` for pins only; cancel sends `{cancelPreview:true}`, resolves null, no chain call. | PASS browser preview. |
| Path modal | Shows point/path counts + layer name, checkbox; hides pin list, map, and REVERSE; confirm has no pinOrder. | PASS browser preview. |
| Layer mode | Direct layer chaining unchanged; no modal, no controllers/helpers. | PASS mock-AE harness; browser routing with layer-mode host response. |
| Regression | Existing 51 UI checks (RIG SVG icons/animations, static menus, parenting/unparent routing, Chain Layers tile/icon) + marker hardening stay green; reduced motion/no console errors. | PASS browser preview 56/56; mock-AE harness 28/28; syntax PASS. |
| Build & staging | Dev 1.3.0 rebuilt/installed + production staged with updated host/docs. | npm run test integrity PASS; npm run build 76 files, 1.3.0. |

## Chain Layers viewport markers removed - modal-only pin map (21 Dec 2026 fix)

The previous comp-viewer marker tests are superseded. Root cause of the reported error (`host.jsx` line 2024 / `doChainLayers` `info.mode === "none"`): creating/removing temporary marker layers disturbed `comp.selectedLayers`, so the confirm call found no selection and threw `Chain Layers: select 2+ layers, a path with 2+ points, or 2+ puppet pins.` Markers were also too large, slow and added undo steps.

| Test | Expected | Result |
|---|---|---|
| No marker layers or side effects | First pin modal call returns `{needsChainModal, mode:"pins", layerName, pins:[{id,name,x,y}]}` only; creates/removes no AE layers and starts no undo group. `updateMarkers`/`cancelPreview` actions removed. | PASS mock-AE harness 24/24 (first call comp layers unchanged, undo 0/0); host syntax PASS. |
| Modal-only pin map | SVG pin map + numbered rows still render; reorder/reverse updates list/map; row focus highlights dot; no host call on reorder/reverse. | PASS browser preview 56/56 (extra host calls 0). |
| Confirm / cancel | Confirm re-detects the original selection and chains normally (nulls or controllers); cancel resolves null with no further host call; layer/path modes unchanged. | PASS browser preview + mock-AE harness 24/24 (null/controller paths+pins, selected layer preserved); live AE runtime check pending. |
| Regression | All RIG icon/animation/context-menu/unparent checks, Use nulls persistence, controller helper harness checks, reduced motion and zero console errors remain green. | Browser preview 56/56; mock-AE harness 24/24; `npm run test` integrity PASS; `npm run build` 76 files, 1.3.0. |

## Header settings menu, Appearance modal, Hide footer, compact pages 2/3 & Option A live resize (21 Dec 2026)

| Test | Expected | Result |
|---|---|---|
| Settings dropdown | Header #themeBtn opens #settingsMenu (Appearance…, Compact mode, Show labels, Show size slider, Hide footer, Check for Updates…), not the modal; checkable rows stay open and update aria-checked, action rows close; keyboard Down/Up/Home/End, Escape returns focus to button, Tab/outside click close. | PASS browser preview: labels/order exact; initial states compact false, labels true, slider false, footer false; focus first row; Escape/outside close; menu positioned under button. |
| Appearance modal | Appearance… closes menu and opens dedicated APPEARANCE modal with Theme dropdown + 5-swatch strip only; no software row, divider, version or dev testing; theme applies live; DONE/x/Escape/backdrop close and restore focus. | PASS browser preview (title APPEARANCE, themeRow visible, removed blocks absent, options Graphite/Dark Fantasy, DONE focused, theme switch live, focus returns). |
| Compact mode linked + pages 2/3 | Footer Compact stays visible on pages 2/3; compact hides `.suite-head` titles/helper lines on pages 2/3; state linked across all pages; toggling auto-adjusts zoom/height both ways with gap above footer matching roomy; menu Compact keeps menu open and refocuses row. | PASS browser preview: page 2 roomy 1.0274 / compact 1.1023 / roomy 1.0274, gap 11.4 vs 11.3 px, heads flex vs none; page 3 roomy 0.9525 / compact 1.0220, gap 12.0 vs 12.6 px; footer Compact visible/active; page 1 linked. |
| Hide footer + Show size slider | Hide footer hides .statusbar, persists `uiFooterHidden` (host bootstrap/save), clears auto-fit cache and refits; Show size slider row disabled with `footer hidden` aside and click no-op; unhide re-enables; Show size slider toggles manual/auto and keeps menu open; compact page 2 still fills scroll with footer hidden. | PASS browser preview (footer display none/hidden attr, scrollH 811 at 850 viewport, slider disabled/aside, labels toggle still works, unhide, manual slider visible/footer button active, auto restore); host unit 7/7; compact footer-hidden contentScroll 811 = scrollH 811, last section to page bottom 0.4 px. |
| Show labels | Menu row reflects `#appContent.hide-labels`; click calls shared CF_SUITE.toggleLabels, persists cfHideLabels, syncs footer T button, keeps menu open/focus. | PASS browser preview (hidden true, checked false, footer aria-pressed true, localStorage cfHideLabels=1, menu open; toggled back). |
| Check for Updates | Menu action closes menu, shows `Checking for updates…` toast; up-to-date shows `Control Freaky v1.3.0 is up to date` toast; newer version shows existing update banner; failure opens message modal. | PASS browser preview with stubbed fetch for all three paths (toast text exact, banner Version 1.4.0, error modal body); automatic startup check unchanged. |
| Option A live resize | During panel drag, live frame applies provisional zoom from the last exact fit with no page measurements (0 offsetHeight reads, <=10 clientHeight reads); exact auto-fit runs after ~150 ms settle and fills viewport; width drag keeps scale with no measurements then settles; manual SIZE holds scale live and settles layout. | PASS browser preview: height drag 500x850→500x790 live zoom 1.0274→0.9449 (86%, live frame ~9-18 ms, 0 offsetHeight reads, 4 clientHeight reads), exact 0.9046 (82%, 132 offsetHeight reads, scroll 707/707); width 620×790 live unchanged, exact 0.8704 (79%); manual live unchanged 0 offsetHeight, exact 12 reads; zero console errors/exceptions. |
| Regression & build | All prior RIG SVG/icon/menu/Chain Layers tests stay green; host syntax; Dev 1.3.0 rebuilt/installed; production staging 1.3.0. | Existing browser preview 56/56 (3 consecutive runs); mock-AE harness 24/24; host unit 7/7; `npm run test` Dev install + integrity PASS; `npm run build` PASS (76 files, 1.3.0). Live AE runtime validation pending. |

## Settings menu icons/narrow width + compact Panel 1 polish (21 Dec 2026)

| Test | Expected | Result |
|---|---|---|
| Settings menu icons + width | Six rows each show a 15 px inline line icon (palette, compact collapse, label T, sliders, docked panel/chevron, refresh arrows) after the check slot; menu min-width 208 px (260 max) with tighter padding/rows/aside; rows fit without clipping; icons soft → accent on hover/focus. | PASS browser preview: 6 icons, width 208.0 px, all rows `scrollWidth <= clientWidth + 1`; footer-hidden aside still fits (~218 px); hover/focus accent; no layout/behaviour regressions. |
| Compact Panel 1 shape picker + preview | Single-column compact Shapes picker base min-height 246→190 px; selected shape preview 72→112 px so it fills the picker comfortably; no overlap with chips/chevrons; auto-fit/equaliser keeps pages filled. | PASS browser preview at 500×850 compact: picker 176.3 px, shape 103.9 px (~58% fill), no overlap; scroll 767/767; auto-fit shared scale now 106% at this viewport; 420×720 also fits. |
| Compact drag-field names | Compact shows full Width / Height / Stroke / Opacity labels (not W / H / Str / O); no label/value overlap at narrow preview. | PASS browser preview: labels exact; roomy unchanged; measured no overlap at 420×720. |
| Balanced compact buttons | Compact MATCH / RESET and CREATE / EXTRACT share the same 38 px min-height (30/46 → 38 each); rendered heights equal; combined height unchanged so layout/auto-fit unchanged; roomy heights unchanged. | PASS browser preview: all four 35.3 px (spread 0), previous 27.8 vs 42.6 px; panel total/scale unchanged (106%); scroll filled. |
| Regression & build | All prior settings/compact/footer/update/Option A + RIG regression checks stay green; Dev rebuilt/installed; staging 1.3.0. | Settings suite 33/33; existing UI 56/56; host settings 7/7; mock-AE Chain Layers 24/24; `npm run test` Dev 1.3.0 integrity PASS; `npm run build` 76 files, 1.3.0 PASS. Live AE runtime validation pending. |

## Unparent knife stab + connected goo splash (21 Dec 2026)

| Test | Expected | Result |
|---|---|---|
| RIG Alt preview (rest) | `unparent` glyph includes `.cf-rig-knife`, `.cf-knife-goo`, `.cf-knife-goo-drip`; goo opacity 0 at rest; `filter: url(#cfGoo)` and `clip-path: url(#cfKnifeClip)` resolve to shared defs; label Unparent, no destructive class/badge. | PASS browser preview: goo present, opacity 0, filter `url("#cfGoo")`, clip `url("#cfKnifeClip")`. |
| RIG hover stab + goo | Hover/focus triggers one-shot `cfKnifeStab` (.68 s, straight diagonal no rotation) on knife, `cfKnifeGoo` (1 s, delay .24 s) on goo, `cfKnifeGooDrip` (1 s, delay .24 s) on drip; goo paths are white fill/no stroke; splatter clipped inside blade, drip extends outside and fades back to plain knife. | PASS browser preview: animation names/counts/durations exact; fill rgb(255,255,255), stroke none; goo/drip verified in mockup (smooth in-blade stain + curved drip, fades ~1.24 s). |
| Suite Visual Parenting Alt preview | Alt preview uses `.cf-ico-knife` with goo/drip markup; tile SVG overflow visible via `has-goo`; hover/focus plays stab + goo + drip; goo follows the tile colour (pink) and Panel 1 stays white; static context-menu Alt row shows plain knife with goo opacity 0 and zero active animations. | PASS browser preview: overflow visible, names `cfKnifeStab`/`cfKnifeGoo`/`cfKnifeGooDrip`; `iconColor` and goo fill both `rgb(226, 130, 174)`; `#cfGoo` matrix is `1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 16 -5` (preserves RGB); rendered Panel 2 goo is pink; menu goo opacity 0, moving 0. |
| Reduced motion | `prefers-reduced-motion: reduce` disables knife stab, goo and drip animations; goo stays hidden at rest. | PASS browser preview: knife/goo/drip animationName none, goo opacity 0. |
| Regression & build | Existing UI/settings/host/Chain Layers checks stay green; mockup removed; Dev rebuilt/installed; staging 1.3.0. | UI 61/61; settings suite 33/33; host settings 7/7; Chain Layers 24/24; `npm run test` Dev 1.3.0 integrity PASS; `npm run build` 76 files, 1.3.0 PASS. Live AE runtime validation pending. |

## Semantic Panel 2/3 hover/focus animations + Precompose/Decomp + caps reorder + compact action spacing (21 Dec 2026)

| Test | Expected | Result |
|---|---|---|
| Caps order + morph | Panel 2 SHAPE row is Round Cap → Butt Cap → Projecting Cap; hover/focus holds the starting shape for 0.30 s then morphs with overshoot/settle (Round: butt→round, Butt: projecting→butt, Projecting: butt→projecting); resets on leave/blur; reduced motion keeps the static default; Shift join previews are not overwritten. | PASS browser hover: order `Round,Butt,Projecting`; Round holds butt `H16.5` at 130 ms, mid-morph path differs, settles to default round; leave resets; reduced motion keeps round; Shift preview safe via mod-active skip. |
| Precompose / Decomp | Precompose base sun r 2.8 at 9/9; finished picture at rest; hover/focus plays outside→in with 0.30 s hold then 1.00 s spring. Alt Decomp shows sun r 2.8, separated rest sun `translate(-5px,-0.2px)` / mountain `translate(5px,5px)`; hover plays full→separated with same delay/duration. | PASS browser hover: base rest none, hover `cfPreSunIn` delay 0.3 s duration 1 s still offset at 120 ms, settles identity; Alt label Decomp, rest matrix (-5,-0.2)/(5,5), hover `cfPreSunOut` delay 0.3 s duration 1 s holding identity during hold. |
| Panel 2/3 semantic animations | Fit to Comp corners contract/expand; Shift Fit Width arrows/shaft extend sideways; Ctrl/Cmd Fit Height vertically; New Null cross/frame spring; Track Matte + filled Set Matte slide together; Depth Camera right→left; True Comp one centred square splits to two; Purge lid lifts + lines empty; Springy overshoot/bounce/loop/wiggle/squash; Copy/Paste/Fade/Remove Expressions/Extend/Time Remapper/Freeze/Reverse/Snap/+5s+10s/Smoke/String/Sweat; Curvy toolbar 8 icons; Anchor + Align. | PASS computed animation-name audit 38/38 (includes `line:nth-child(2)` clock hand for Time Remapper, eraser body for Remove Expressions, +5s `cfClockTick` in both base and Ctrl/Cmd +10s alt icon); no idle animations missed. |
| Remove Expressions | Icon split into fixed baseline + eraser body (2 paths); hover/focus sweeps eraser left→right→left with slight rock along the fixed line. | PASS DOM `.cf-erase-line` + `.cf-erase-body` (2 paths); hover animation `cfEraserSweep` (0.86 s). |
| Compact action buttons | Fit to Comp / New Null and Fit Width / Fit Height modifier labels keep 7 px icon-label gap in vertical compact layout; no overflow; labels swap correctly. | PASS at 500x850 compact: gap 7 px (visual 7.19 px) all states, labels `Fit to Comp`/`Fit Width`/`Fit Height`, no clipping. |
| Reduced motion | `prefers-reduced-motion: reduce` disables Precompose slide, cap morph, new suite tile animations, Curvy toolbar/auto glyph, Anchor glyph and Align highlight animations. | PASS browser: cap stays round default, Precompose transform none with animation none, Copy Ease path/line animation none. |
| Regression & build | Existing UI/settings/host/Chain Layers checks stay green; temporary mockup files removed; Dev rebuilt/installed; staging 1.3.0. | UI 61/61; new animations 19/19; computed audit 38/38; settings suite 33/33; host settings 7/7; Chain Layers 24/24; `npm run test` Dev 1.3.0 integrity PASS; `npm run build` 76 files, 1.3.0 PASS. Live AE runtime validation pending. |

## Keymaster tools: To Playhead, Clone, Nudge Keys, Stretch Keys (21 Dec 2026, local 1.4.0 work)

| Test | Expected | Result |
|---|---|---|
| Page 3 tiles + icons | KEYS & EASE To Playhead, Clone, Nudge Keys, Stretch Keys active (no planned/SOON); Page 3 has no planned tiles; Page 2 keeps 4 planned. Nudge icon = larger centre keyframe + fainter left/right arrows; on hover arrows fade out and keyframe plays left-right-left nudge. Stretch icon = larger start/end keyframes on fainter line; on hover end key compresses toward start key (anticipation) then snaps right 2.2 px and stays stretched, returning smoothly on unhover. | PASS browser: actions `keyToPlayhead`, `keyClone`, `keyNudge`, `keyStretch`; hover checks: arrows opacity 0 + translate -3/+3 px + key animation `cfKmNudgeKey`; inner `cfKmStretchAnticipate` + outer matrix 2.2 px then none; rail opacity .4. |
| Routing + Nudge modifiers | Clicks call `keymaster` `{op:"toPlayhead"}`, `{op:"clone"}`, `{op:"nudge", frames:1}`; Shift-click `frames:10`; Alt-click `frames:-1`; preview labels `Nudge +10f`/`Nudge -1f` with Shift/Alt badges restore to Nudge Keys. | PASS browser payload capture and modifier badge checks. |
| Stretch slider modal | Click calls stretchBegin, opens `#keyStretchOverlay` titled STRETCH KEYS with focused rail, 3 key diamonds at 0/10/20% for 100%, label `Stretch 100%`. ArrowRight -> 101% and diamonds 0/10.13/20.27%. Dragging rail to 200% updates label/diamonds (0/23.33/46.67%) visually with dragging highlight; host stretchPreview is sent only on pointerup/keyup release. Cancel/close/backdrop/Escape restores originals; Apply commits final percent; begins with friendly message modal when selection lacks two times. | PASS browser: slider defaults/keyboard/drag/cancel/drag-150%-apply all pass (16/16 UI checks); host session verifies preview/cancel/commit restore and incremental one-cycle preview. |
| Host engine (mock AE) | To Playhead shifts selected block by global min-to-playhead delta preserving values/eases/interpolation/labels/spatial data and selection, leaves unselected keys; Clone copies block at playhead and selects clones only; Nudge ± frames with collision/negative guards; repeated Nudge across multiple layers/properties asserts selected layers and all moved keys selected each time. Stretch session: Begin normalized points, Preview 200% (1,3,5), re-preview 50% (1,1.5,2), 100% restores; Cancel restores originals; collision preview reports error and keeps previous preview; Commit applies final percent from originals in one undo group; single-time selection rejects with friendly message. | PASS keymaster-host-test 40/40; balanced undo groups, originals preserved on failures; incremental preview uses one remove/add cycle (6 mutations for 3 keys); no expressions added on edits. |
| Jitter handling | Temporary literal-expression value pin removed after live AE feedback (could leave expressions/undo broken); key edits no longer touch expressions. Slider updates visually during drag and sends stretchPreview only on pointerup/keyup release; host preview still rescales current preview in one remove/add cycle; Commit restores originals then applies final percent in one undo group. | PASS host tests: no expression added on edits, existing expression preserved, incremental one-cycle preview (6 mutations for 3 keys); host 40/40; UI 16/16. Live AE visual/undo check pending. |
| Regression | Existing UI, semantic animations, settings/compact checks stay green; Dev rebuilt/installed; staging built. | UI 61/61; semantic animations 19/19; settings 33/33; `npm run test` Dev integrity PASS; `npm run build` 76 files 1.3.0 PASS. Live AE runtime validation pending. |

## Release 1.3.0 published (21 Dec 2026)

| Test | Expected | Result |
|---|---|---|
| Release command | `npm run release -- 1.3.0` stamps/builds, commits, tags v1.3.0, pushes main + tag. | PASS commit `727a53a` "Release v1.3.0"; tag v1.3.0 pushed; GitHub Actions run 50776817233 success (Windows + macOS signing, GitHub Release created, Pages/updates.json deployed). |
| Release assets | Release page has signed Windows/macOS ZXPs (+ sha256), updates.json reports 1.3.0. | PASS: ControlFreaky_CEP-Windows.zxp (700,683 B), ControlFreaky_CEP-macOS.zxp (693,659 B), sha256 files, updates.json; https://naowx09.github.io/controlfreaky-cep/updates.json version 1.3.0. Published without AE runtime checks per user direction. |

## Quick Renamer (21 Dec 2026, local 1.4.0 work)

| Test | Expected | Result |
|---|---|---|
| Page 2 tile state | Quick Renamer tile active (no planned/SOON), action `quickRenamer`, tooltip mentions batch rename/side-limb; Page 2 keeps 3 planned tiles (Trim Paths, End Arrows, Dispatch). | PASS browser: class `suite-tile`, action `quickRenamer`, planned `Trim Paths,End Arrows,Dispatch`. |
| Modal open + defaults | Click opens `#quickRenamerOverlay` titled QUICK RENAMER, target "3 selected layers" (mock), preview shows 3 unchanged rows, summary `0 of 3 will change`, Find focused, numbering fields disabled. | PASS browser: title/target/rows/summary/focus/disabled all exact. |
| Live transform preview | Find/Replace updates preview live; Prefix/Suffix wrap body while side token stays at end; Side None strips `_L`, Side R replaces to `_R`; Limb Leg maps Arm family (Arm_L→Leg_L, UpperArm_L→UpperLeg_L, Hand_L unchanged); Limb None removes limb words keeping Upper/Lower modifiers; numbering Start/Step/Pad appends `_001/_003/_005`. | PASS browser: exact previews for Find Arm→Limb (2 of 3 changed), CHR_/+_Rig_ side placement, None/R side, Leg/None limb, numbering sequence. |
| Modal close/reset/apply | Cancel/Escape/Backdrop close; reopening resets all fields/preview; Rename closes modal and runs apply without error. | PASS browser: all close paths, reopened defaults + 0 of 3, Apply closed with no message modal. |
| Host inspect/apply | Inspect prefers comp selected layers else project selection items; friendly error when none; apply renames layers or items, trims whitespace, rejects count mismatch/empty names/missing names/unknown op without mutations, balances undo group. | PASS quick-renamer-host-test 9/9. |
| Regression | Keymaster UI updated for 3 planned tiles; existing suites stay green; Dev/staging rebuilt. | Quick Renamer UI 17/17; Keymaster UI 16/16; UI 61/61; semantic 19/19; settings 33/33; `npm run test` Dev integrity PASS; `npm run build` 76 files 1.3.0 PASS. Live AE runtime validation pending. |

## Trim Paths + End Arrows (21 Dec 2026, local 1.4.0 work)

| Test | Expected | Result |
|---|---|---|
| Page 2 tiles | Trim Paths + End Arrows active (`trimPaths` / `endArrows`), no planned/SOON; Page 2 keeps only Dispatch planned. | PASS browser + shape-tools-ui-test (planned `Dispatch`). |
| Modal open + defaults | Trim Paths reads host begin: stroke width, 0–100, Simultaneously, animate Off, taper off card, sharp demo stage, 8 px ribbon, 6 grips. End Arrows: none/Triangle, size 4, stroke 8, dashes off, butt caps, marching off, ghost start + Triangle end. | PASS browser: all values exact. |
| Trim Paths live controls | Fields/preview, trim handle drag, taper toggle + width/length/ease 1-D grips (Shift mirror), Animate Off/End/Start/Offset (Offset seeds 20–60 when full, hides handles/grips), Reset, Apply state, Escape/backdrop cancel. | PASS shape-tools-ui-test 29/29 (shared with arrows checks). |
| End Arrows live controls | Ghost add, click cycles both, Shift single, Alt remove, drag resizes both, stroke width slider, line click Solid→Dashed (13/15)→Long dash (27/17), Dash/Gap sliders, Round/Butt caps, dots via 0.1 + Round, marching animation, drag = dash only, Shift-drag = gap only, Reset, Apply, Escape cancel. | PASS browser: all interactions and host payloads. |
| Host engine | Trim: CF Trim Paths created/named, type, taper, width scaling, End/Start/Offset linear keys over in/out, existing op readback, key/op restore on cancel, apply one balanced undo group. Arrow: CF Arrow End/Start geometry for all 5 styles, end/start tangents, fill/stroke styling, width scaling, dashes/caps/marching expression, follows static and keyed Trim Paths, Trim Paths re-syncs existing arrows + cancel restores, readback of styles/size/dash/cap/marching, apply/cancel restore. | PASS shape-tools-host-test 63/63 (includes expression evaluation: arrowheads follow path edits, animated Trim Offset, hidden when empty, baked group transform, dash add/remove on cancel). |
| Regression | Existing suites stay green after activating two tiles. | Existing UI 61/61; Keymaster UI 16/16; Quick Renamer UI 17/17; semantic 19/19; settings 33/33; Keymaster host 40/40; Quick Renamer host 9/9. `npm run test`: Dev installed, 71 embedded files, integrity PASS; `npm run build`: staging 77 files 1.3.0. |
| Live AE runtime | Host property paths, taper, keyframes, CF Arrow groups, marching expression, undo/Cancel — requires real After Effects. | PENDING (user to test Control Freaky Dev). |

## Shape tools AE runtime fixes (22 Dec 2026, local 1.4.0 work)

| Test | Expected | Result |
|---|---|---|
| Symptom | AE report: Trim taper + stroke width did not apply live/after Apply; End Arrows dashes/caps/stroke width did not apply (arrows did); arrowheads did not follow edited path ends. | Root causes: AE invalidates shape Contents property references after addProperty/remove, so session-held stroke references went stale after the Trim operator / CF Arrow groups were created; stock AE Dashes groups are empty so Dash/Gap properties must be added with addProperty before setting; static baked arrowheads cannot follow edits. |
| Fix: fresh resolution | Every preview/apply re-resolves strokes, taper, dashes and operators by index path from the layer root; snapshots store index paths; created operator removed by scanning root on Cancel; dash props created on demand are removed again on Cancel. | PASS host harness 63/63 incl. repeated previews after contents changes, dash add/remove on cancel, operator removal with shifted indices. |
| Fix: expression arrowheads | CF Arrow groups appended below the root Trim operator; Position/Rotation/Scale expressions use pointOnPath/tangentOnPath + Trim Paths start/end/offset at time; source path-group transforms baked into the expression. | PASS host harness: expressions evaluated in a mock content environment for end/start placement, tangent rotation, path edit follow, animated/keyed Offset at t=0 and t=1, hidden empty range, non-default group transform (scale 200%, rot 90, anchor/pos). Live AE retest pending. |
| UI + build | No UI changes required; rebuild Dev + staging. | shape-tools-ui-test 29/29; docs updated; npm run test (Dev installed, integrity PASS) + npm run build (77 files) rerun. Live AE retest pending. |

## Shape tools compact redesign + round 2 fixes (22 Dec 2026, local 1.4.0 work)

| Test | Expected | Result |
|---|---|---|
| Compact slider rows | Trim/End Arrows numbers use CONTROLLER-style drag-field sliders (label + value inside track), no number inputs; drag/click scrubs (absolute), zero-centered fill for negative ranges, right-click opens inline input, Enter applies, keyboard arrows step. | PASS browser: End 40% drag, right-click type 65, Offset 25% drag -> -180°, ArrowRight step, Stroke width typed 14, Dash 0.1 dots, Gap 20, Speed -60. |
| No height jump | Taper and Dashes sections always visible; disabling dims fields only; modal height identical on/off; animate hint line height reserved. | PASS browser: Trim modal 710px on/off Taper; End Arrows 560px on/off Dashes; hint height stable. |
| Caps everywhere | Trim Paths has Caps Butt/Round; End Arrows caps apply even with dashes off; both read opening cap and Reset restores it. | PASS browser + host harness (71/71). |
| Arrow size | Size field removed; tip drag resizes both + helper shows e.g. 7×w; right-click tip opens inline editor, typing 6 sets 6×w; Alt/Shift/click/drag/ghost unchanged. | PASS browser. |
| First open live preview | Opening End Arrows immediately sends preview (begin + preview) so arrowheads appear without clicking. | PASS browser: callCount 2, last op preview, Triangle end. |
| Jitter fix (expressions) | Rotation expression uses pointOnPath one-sided finite difference instead of tangentOnPath; host harness asserts pointOnPath only and evaluates rotation for straight/edited paths. | PASS host harness. |
| Dash robustness | Ensure dash children sets value on the addProperty result, resolves via match/name fallback, ensures Offset for marching; dash props removed on Cancel. | PASS host harness (71/71). Live AE retest pending. |
| Regression | Existing suites stay green. | shape-tools-host 71/71; shape-tools-ui 40/40; UI 61/61; Keymaster UI 16/16; Quick Renamer UI 17/17; semantic 19/19; Dev/staging rebuilt after docs. |

## Shape tools round 3 + dashes root-cause fix (22 Dec 2026, local 1.4.0 work)

| Test | Expected | Result |
|---|---|---|
| Hidden dash children | Mock AE Dashes group has seven hidden children; addProperty reveals Dash 1/Gap 1 and setValue writes; preview shows values; cancel hides/zeroes session-created props. | PASS host 76/76. Live AE retest pending. |
| Existing user dashes | Opening reads user's existing Dash 1/Gap 1; solid preview + cancel restores them visible with original values (not removed as session-added). | PASS host 76/76. |
| Compact Trim Paths main modal | Main modal shows only preview, helper, Stroke width, Caps, Animate, Taper toggle; Start/End/Offset/Multiple/Taper fields not laid out until popover opens; height stays fixed when Taper on/off and when popover opens. | PASS browser: main height < 560 px (old ~710); Taper toggle height identical; popover is absolute. |
| More settings popover | Right-click preview opens tiny More settings popover with Start/End/Offset/Multiple/Taper; right-click toggles; x / click outside / Escape close it first; Apply closes modal + popover. | PASS browser 50/50. |
| Indicator sliders | Bipolar sliders (Trim Offset, Taper Ease, End Arrows Speed) render inset indicator layer + centre tick, no fill; unipolar sliders keep fill; 25% Offset drag -> -180° with indicator at 25%. | PASS browser. |
| End Arrows unchanged | Compact layout, initial preview, caps with dashes off, dash/gap/speed, tip right-click size, line gestures still pass. | PASS browser 50/50; regression UI 61/61, Keymaster 16/16, Quick Renamer 17/17, semantic 19/19. |

## Shape tools round 4 + arrow flicker fix (22 Dec 2026, local 1.4.0 work)

| Test | Expected | Result |
|---|---|---|
| In-place arrow updates | Dash/gap/cap preview keeps the same CF Arrow group object; stroke width/size preview rescales geometry in place; only style change rebuilds; cancel restores. | PASS host 85/85. Live AE retest pending. |
| Trim previews with arrows | First preview places arrows below created Trim op; later taper previews do not rebuild arrow groups; width previews scale geometry in place; cancel restores original arrow geometry. | PASS host 85/85. |
| Stage DOM reuse | Dash/gap/cap preview reuses the same SVG arrow hit node (no DOM flicker). | PASS browser 56/56. |
| Arrow size popover | Right-click tip opens tiny Size slider popover inside stage (Size 7×w, fill style); typing 6, dragging to 10.5, Escape-first, x close, Apply closes popover; old inline input absent. | PASS browser 56/56. |
| Regression | Existing suites stay green. | UI 61/61, Keymaster 16/16, Quick Renamer 17/17, semantic 19/19; Dev + staging rebuilt. |

## Shape tools round 5 (22 Dec 2026, local 1.4.0 work)

| Test | Expected | Result |
|---|---|---|
| Arrow style cycle past Dot | Dot → Square → Bar → Triangle each updates geometry in place (no stuck Dot); mock host verifies vertex counts/tangents. | PASS host 87/87. Live AE retest pending. |
| Arrowhead focus outline | Focused arrowhead hit polygon has computed outline-style none; right-click blurs/prevents focus so no square outline appears. | PASS browser 56/56. |

## Shape tools round 6 (22 Dec 2026, local 1.4.0 work)

| Test | Expected | Result |
|---|---|---|
| Reopen + Cancel keeps applied dashes | Layer has visible Dash 1=13/Gap 1=15 at begin (even when AE-style canAddProperty reports addable and addProperty returns existing); open preview + cancel leaves dash children visible with original values. | PASS host 89/89. Live AE retest pending. |
| Ghost/outline arrow drag cue | Adding is-dragging to ghost tip group keeps transparent ghost fill (no accent rgb 143,154,168) and uses only reduced opacity. | PASS browser 57/57. |

## Shape tools round 7 (22 Dec 2026, local 1.4.0 work)

| Test | Expected | Result |
|---|---|---|
| Fresh dashes reveal with hidden canSetExpression=false | Mock hidden dash children now report canSetExpression=false until addProperty reveals them; fresh dash preview reveals Dash1/Gap1 and sets values; solid/cancel hides/zeroes. | PASS host 91/91. Live AE retest pending. |
| Applied marching survives reopen + cancel | Offset expression time*40 preserved even when Offset reports canSetExpression=false; dash 1/gap 1 values kept. | PASS host 91/91. |
| Arrow drag highlight | Ghost drag highlight has accent stroke (computed theme accent), keeps transparent ghost fill, filter none, opacity .75; chevron fill none/accent stroke; filled tips accent fill. | PASS browser 57/57. |

## Shape tools round 8 (22 Dec 2026, local 1.4.0 work)

| Test | Expected | Result |
|---|---|---|
| Dash/Gap tiers | Data attrs 60/200/1000 and aria-valuemax 1000; drag past right edge gives 200px with full bar; typed 500/750 accepted; 1500 clamps 1000; ArrowLeft 1000 -> 999.9. | PASS browser 64/64. |
| Host long values | Preview accepts dash 500/gap 750; 1500/5000 clamp to 1000; Apply + reopen reads back 500/750. | PASS host 94/94. Live AE retest pending. |

## Shape tools round 9 (22 Dec 2026, local 1.4.0 work)

| Test | Expected | Result |
|---|---|---|
| Overflow slider memory | At 100px, click without move stays 100; +20px drag goes to ~126; -60px drag crosses smoothly below 60. | PASS browser 67/67. |
| Trim preview caps | Opening butt has 0 cap circles; selecting Round adds >=2 cfs-ribbon-cap circles with radius strokeWidth/2 (7 at width 14); Reset restores butt + 0 caps. | PASS browser 67/67. Live AE preview retest pending. |
| Taper pill in preview | tpsTaperToggle lives inside stage, label Taper + state Off/On; toggling updates state, enables/disables popover fields, grips, no height jump; Reset sets Off. | PASS browser 67/67. |

## Shape tools round 10 (22 Dec 2026, local 1.4.0 work)

| Test | Expected | Result |
|---|---|---|
| Rounded Triangle geometry | Filled closed 6-vertex shape with non-zero tangents; readback keeps style and size 4; all style readbacks pass. | PASS host 97/97. Live AE retest pending. |
| Rounded Triangle UI cycle | Cycle after Triangle goes Rounded Triangle then Chevron; stage tip renders Q path; shift-click continues to Dot. | PASS browser 69/69. |

## Shape tools round 11 (22 Dec 2026, local 1.4.0 work)

| Test | Expected | Result |
|---|---|---|
| Roundness geometry/readback | 50→100 updates geometry in place (same group); 0 gives base middle = 0.84L and still detects style; apply roundness 80 + reopen keeps style, size 4, roundness 80. | PASS host 100/100. Live AE retest pending. |
| Roundness popover UI | Right-click Rounded Triangle shows Roundness 50% with Size 4×w; edit 85% previews live and changes Q path; non-rounded tip hides row; Reset returns 50%. | PASS browser 71/71. |

## Dark Urge theme + layout refresh + footer menu (22 Dec 2026, local 1.4.0 work)

| Test | Expected | Result |
|---|---|---|
| Theme rename/migration | Appearance dropdown options are Graphite + Dark Urge (no Dark Fantasy); old saved Dark Fantasy migrates to Dark Urge; data-cf-theme stays dark-fantasy. | PASS browser: options 2, Dark Urge selected; migration mapping present. |
| Theme switch height refresh | Switching Graphite → Dark Urge in Appearance on Page 1 and then viewing Page 2 leaves content fitting viewport and last section reaching footer (no resize/tab-switch workaround). | PASS dark-urge 15/15: scrollHeight <= clientHeight, gap <= 30px. |
| Dark Urge visuals | Texture data URI bg, gradient border-image + inner outline, soft gold titles, polygon gradient heading dividers, vibrant category colors (blue #2590d6 etc.), gold filigree #duCorners aligned 2px inside app-scroll, Georgia 400 buttons with blue/dark ridge pseudo layers. | PASS browser assertions + screenshots. |
| Footer right-click menu | Right-click footer opens small Hide footer menu at cursor; click hides footer + refits layout; Settings → Hide footer restores; Escape closes menu keeping footer. | PASS dark-urge 15/15. |
| Regression | Existing suites stay green. | settings 33/33, UI 61/61, Keymaster 16/16, Quick Renamer 17/17, shape-tools UI 71/71, semantic 19/19, host suites green. |

## Dark Urge polish round 2 (22 Dec 2026, local 1.4.0 work)

| Test | Expected | Result |
|---|---|---|
| Header diamond removed | No app-header::before diamond; header rule remains gradient trim. | PASS screenshot + CSS audit. |
| Darker control surfaces | Preset buttons/rig buttons/suite tiles rgb(26,19,17), drag field rgb(16,12,10), drag fill rgb(36,27,22); active preset/tile states preserved. | PASS dark-urge-prod-test 16/16. |
| Spell-slot tabs mockup | Current numbered tabs vs I/II/III beveled slots with cyan pips (4/3/1), active glow; interactive click switching; zoom detail. | Mockup created (dark-urge-tabs-mockup.html + preview). |

## Dark Urge texture visibility fix (22 Dec 2026, local 1.4.0 work)

| Test | Expected | Result |
|---|---|---|
| Texture visible | Deeper mottled leather tile (#14..#43) at 280px, panels .68/.66 and header .74/.88 / footer .86 opacity so grain shows in cards + gutters. | PASS screenshot inspection + dark-urge-prod-test 16/16. |
| Spell-slot tabs | Not implemented (user skipped). | N/A (mockup only). |

## Dark Urge compact spell-slot page tabs (22 Dec 2026, local 1.4.0 work)

| Test | Expected | Result |
|---|---|---|
| Graphite tabs unchanged | Graphite shows plain 1/2/3 tabs with 5px radius; slot content hidden. | PASS dark-urge 17/17. |
| Dark Urge spell slots | 26×22 square tabs, Roman I/II/III at top:-5px half outside, centered 1/2/3 pips, active cyan #66d8ff glow, idle dark teal #173542, aria labels. | PASS dark-urge 17/17 + screenshot. |
| Regression | Existing tab click routing/layout suites green. | UI 61/61, Keymaster 16/16, Quick Renamer 17/17, shape-tools UI 71/71, semantic 19/19, settings 33/33. |

## Durge rename + modal theme mockup (22 Dec 2026, local 1.4.0 work)

| Test | Expected | Result |
|---|---|---|
| Theme rename | Dropdown shows Graphite + Durge (no Dark Urge / Dark Fantasy options); THEMES key Durge keeps id dark-fantasy; saved Dark Fantasy and Dark Urge names map to Durge. | PASS dark-urge-prod-test 18/18. |
| Settings + theme switching | Settings/theme regression unaffected by rename. | PASS settings-prod-test 33/33. |
| Modal theme mockup | Every overlay (Appearance, Edit Appearance, Message, Create Rig, Chain Layers, Quick Renamer, Stretch Keys, Trim Paths, End Arrows, Springy, Color) mocked in Durge with gold frames/filigree corners, espresso fields/cards, BG3 blue/dark ridge buttons, blue-ridge segments/toggles; interactive chooser toolbar. | Mockup created (durge-modals-mockup.html + docs/previews/durge-modals-mockup.png); awaiting approval before production CSS. |

## Durge modal theme applied (22 Dec 2026, local 1.4.0 work)

| Test | Expected | Result |
|---|---|---|
| Graphite modals unchanged | Graphite modal stays 12px radius, flat background, no border-image, no pseudo button layers. | PASS dark-urge-prod-test 22/22. |
| Durge Appearance modal | Gradient-gold border-image, filigree corner SVG background, gold inner outline; MedievalSharp gold title; DONE primary button Georgia 400 with blue-ridge pseudo layers; dark select (#100c0a / #514030 / 2px); square bronze close button. | PASS dark-urge-prod-test 22/22 + screenshot. |
| Durge Quick Renamer | Recessed target/preview (#1a1311 / #100c0a), dark fields, Georgia ridge primary/secondary buttons, dark toggle. | PASS dark-urge-prod-test 22/22. |
| Durge Trim Paths | Recessed stage gradient, blue-ridge active segment, dark toggle, ridge RESET dark / APPLY blue. | PASS dark-urge-prod-test 22/22 + contact sheet. |
| Full modal gallery | All 11 overlays rendered in Durge mockup; approved and applied. | Mockup approved; production CSS applied. |
| Regression | Existing UI/settings/Keymaster/Quick Renamer/shape-tools/semantic suites. | PASS UI 61/61, settings 33/33, Keymaster 16/16, Quick Renamer 17/17, shape-tools UI 71/71, semantic 19/19. |

## Durge button polish (22 Dec 2026, local 1.4.0 work)

| Test | Expected | Result |
|---|---|---|
| Graphite label case | Markup is sentence case; Graphite CSS text-transform uppercase keeps ALL CAPS labels; modal flat/rounded unchanged. | PASS dark-urge-prod-test 26/26. |
| Durge main buttons | Labels Create Controllers / Extract Controls / Fill / Stroke / Match / Reset; Georgia 400 unchanged (text-stroke 0); dark outline ring + 0 2px 4px drop shadow; blue ::after contains rgb(15, 64, 82) centre and no rgb(21, 86, 108); brown match ::after contains rgb(74, 59, 46) and no old rgb(64, 52, 43). | PASS dark-urge-prod-test 26/26 + page 1 screenshot. |
| Durge modal buttons | Done label + text-transform none + outline ring/shadow + dark centre gradient; Georgia 400. | PASS dark-urge-prod-test 26/26. |
| Hover highlight | CSS uses brightness(1.38) saturate(1.08) on main and modal buttons (>=2 rules) with #fff8ea label. | PASS dark-urge-prod-test 26/26 + mockup hover cells. |
| Dynamic labels | main.js emits Create Controllers / Extract Controls / Match all / Reset all / Create each unparented / Copied strings. | PASS dark-urge-prod-test 26/26. |
| Regression | Existing suites stay green after label + style changes. | PASS settings 33/33, UI 61/61, Keymaster 16/16, Quick Renamer 17/17, shape-tools UI 71/71, semantic 19/19. |

## Durge button typography unified (22 Dec 2026, local 1.4.0 work)

| Test | Expected | Result |
|---|---|---|
| Unified main button type | Fill/Stroke, Match/Reset, Create/Extract all 15px with .7px letter-spacing in Durge; Georgia 400 kept; outline ring + drop shadow unchanged. | PASS dark-urge-prod-test 26/26 + page 1 screenshot. |
| Modal button type | Durge modal buttons 14px with .6px letter-spacing, Done label, outline ring. | PASS dark-urge-prod-test 26/26. |
| Graphite unchanged | Graphite keeps ALL CAPS + existing styling. | PASS dark-urge-prod-test 26/26 + settings 33/33. |
| Regression | Existing UI suites green with new sizes. | PASS UI 61/61, Keymaster 16/16, Quick Renamer 17/17, shape-tools UI 71/71, semantic 19/19. |

## Distinct category colours + brighter Durge (22 Dec 2026, local 1.4.0 work)

| Test | Expected | Result |
|---|---|---|
| Graphite distinct colours | 9 sections, 9 unique --cat values; Curvy #4a7df2, Timing #de7a36; Anchor & Align stays #43c6d8; original 7 colours otherwise. | PASS dark-urge-prod-test 28/28. |
| Durge distinct + brighter | 9 sections, 9 unique --cat values = #4bb8ff, #ff9f3d, #ff62a6, #ff5c55, #ffcf4a, #6494ff, #46de85, #ee7628, #b07fff; section head colour rgb(75, 184, 255). | PASS dark-urge-prod-test 28/28 + screenshot. |
| Existing Durge styling | Theme rename/migration, texture, frames, tabs, buttons, modal theme, footer menu unchanged. | PASS dark-urge-prod-test 28/28. |
| Regression | Existing suites green. | PASS settings 33/33, UI 61/61, Keymaster 16/16, Quick Renamer 17/17, shape-tools UI 71/71, semantic 19/19. |

## Sequence Layers + Page 3 button moves (22 Dec 2026, local 1.4.0 work)

| Test | Expected | Result |
|---|---|---|
| Graphite Timing orange | Timing --cat #f5862a; Durge maps #f5862a -> #ee7628; 9 distinct per theme still. | PASS dark-urge-prod-test 28/28. |
| Page 3 moves | KEYS & EASE = Copy Ease, Paste Ease, To Playhead, Clone, Time Reverse Keys, Stretch Keys, Fade In'N'Out, Remove Expressions (no Nudge Keys). TIMING = Extend to Playhead, Time Remapper, Freeze Last Frame, Sequence Layers, Snap Selected Keys, +5s Duration. | PASS sequence-layers-ui-test 21/21, keymaster-ui-test 14/14. |
| Sequence tile icon + hover | 3 sharp bars 14x5 at x=1/5.4/9.8 y=16.2/9.5/2.8 (no rounding); hover/focus runs cfSeqStep with delays 0/.09/.18s and clears on unhover. | PASS sequence UI 21/21. |
| Sequence modal | Opens from tile, target '5 selected layers', 5 preview bars staggered; Offset 3f / Step 1 layer defaults; icon order buttons 24px; Bottom->Top reverses; Random is a permutation; keyboard changes Offset/Step and hint; step 2 groups pairs; Apply toast 'Sequenced 5 layers (4f offset, step 2)'; prefs remembered; Escape/backdrop close; Durge gold frame + gradient bars + order icon colors. | PASS sequence UI 21/21. |
| Sequence host | Inspect guards (no comp, <2 layers), count/label; apply top-down sorted by index, step pairs, bottom-up, random supplied/fallback, invalid ranks fallback, cumulative repeat, preserves base start times, validates offset 1-120/step 1-10/order/count, balanced undo + one group, selection reassert. | PASS sequence-layers-host-test 15/15. |
| Regression | Existing suites green after move/removal. | PASS dark-urge 28/28, settings 33/33, UI 61/61, Quick Renamer 17/17, shape-tools UI 71/71, semantic 19/19; host suites 100/100, 40/40, 24/24, 9/9, 7/7. |

## Sequence Layers preview + repeat-Apply fix (22 Dec 2026, local 1.4.0 work)

| Test | Expected | Result |
|---|---|---|
| Offset visibly changes preview | Offset 3 -> 4 stretches bar transforms (fixed 4-frame tail buffer scaling). | PASS sequence UI 26/26. |
| Live pointer drag | Pressing/dragging Offset updates aria-valuenow + preview bar transforms during the drag (no transition lag). | PASS sequence UI 26/26. |
| Repeat Apply | Apply keeps modal open + shows summary toast; second Apply stays open; Close button, Escape and backdrop close the modal; prefs remembered. | PASS sequence UI 26/26. |
| Regression | Existing suites green. | PASS dark-urge 28/28, settings 33/33, UI 61/61, Keymaster 14/14, Quick Renamer 17/17, shape-tools UI 71/71, semantic 19/19, host suites 100/40/24/9/7/15. |

## Icon refresh: playhead / clone / trim paths / end arrows / quick renamer (22 Dec 2026, local 1.4.0 work)

| Test | Expected | Result |
|---|---|---|
| Extend to Playhead | Real rect timeline bar visible (width > 0), dotted trail 0.1 2.4, no chevron arrow, slim dim playhead; hover bar scaleX 1.84 grows >1.6x and dots fade. | PASS icon-refresh-ui-test 21/21. |
| To Playhead | Keyframe diamond + dotted trail + slim dim playhead; hover diamond translateX 7.2 / scale 1.04, trail opacity .3. | PASS 21/21. |
| Clone | Two keyframe diamonds; hover copy animation cfKeyCloneCopy .54s. | PASS 21/21. |
| Trim Paths | Dotted rail + trim segment + handles; hover right handle -5.5px and segment scaleX .5. | PASS 21/21. |
| End Arrows | 3 r=2 dots + large arrowhead; hover dot delays 0/.18/.36s then arrowhead .62s, not all visible at 90ms. | PASS 21/21. |
| Quick Renamer | Full rect frame + grouped serif caret + mask; hover cfQrTypewriter .9s, opacity stays 1 (no blink), mask follows Graphite control/hover and Durge #1a1311/#291f1a. | PASS 21/21 + screenshots. |
| Shift alt icon | Shift swaps to Include Precomps (2 bars, 2 dot trails, badge), hover both bars scaleX 2.36/2.08 + dots fade; release restores base. | PASS 21/21. |
| Regression | Existing suites green. | PASS dark-urge 28/28, settings 33/33, UI 61/61, keymaster 14/14, Quick Renamer 17/17, shape-tools UI 71/71, semantic 19/19, sequence UI 26/26, host suites 100/40/24/9/7/15. |

## Durge icon fills: Precompose + Set Matte (22 Dec 2026)

| Test | Expected | Result |
|---|---|---|
| Precompose rest | Sun + mountain fills match Durge rest tile bg rgb(26,19,17). | PASS icon-refresh-ui-test 25/25. |
| Precompose hover | Sun + mountain fills match Durge hover tile bg rgb(41,31,26). | PASS 25/25. |
| Set Matte (Shift) | Ellipses fill brown active tile rgb(44,33,27) at rest and hover, not grey. | PASS 25/25. |

## Time Reverse Keys + Freeze Last Frame Option B + Durge destructive rig (22 Dec 2026)

| Test | Expected | Result |
|---|---|---|
| Time Reverse Keys | Rail + filled left key + outlined right key (no old arrow); hover cfTimeReverseL/R .58s, keys swap +10/-10px. | PASS icon-refresh-ui-test 31/31. |
| Freeze Last Frame Option B | Snowflake + end-stop bracket (5 paths, 0 rects); hover cfFreezeFlake .58s settles at 60deg, cfFreezeStop .5s. | PASS 31/31. |
| Durge destructive rig | Alt rig buttons (Remove Rig / Remove Attachment / Untag) brown rgb(26,19,17) rest, rgb(41,31,26) hover, red border preserved; occlude vars #1a1311/#291f1a. | PASS dark-urge-test 30/30. |

## Footer helper line (22 Dec 2026)

| Test | Expected | Result |
|---|---|---|
| Idle | Footer blank: no selection status, no placeholder, no data-tip. | PASS helper-footer-ui-test 21/21. |
| Header/page-tab button | Hover shows helper in footer, floating tooltip hidden (footer-only for buttons). | PASS 21/21. |
| Normal layout suite tile | In-place section head hint shown, footer stays blank (no repetition). | PASS 21/21. |
| Normal layout title trigger | MATCH/RESET etc. title hint shown in panel title, footer blank. | PASS 21/21. |
| Normal layout no in-place hint | CREATE (action pad) helper shown in footer; footer control (Compact) shows own hint. | PASS 21/21. |
| Compact suite tile | Section heads hidden -> footer shows hint with category colour token; Shift chips formatted. | PASS 21/21. |
| Compact live modifiers | Holding/releasing Shift refreshes footer (Extend to Playhead / Include Precomps). | PASS 21/21. |
| Compact Page 1 title triggers | RESET shows short data-title-tip phrasing in footer (not long click tip). | PASS 21/21. |
| Compact rig buttons | Hover updates #rigHint and footer stays blank; keyboard focus footer shows when #rigHint not updated; blur clears. | PASS 21/21. |
| Modals | Modal button hover keeps floating tooltip, footer blank (main panel only). | PASS 21/21. |
| Durge | Footer key chip brown #2c211b bg / #6b5537 border with category colour; single-line footer height stable. | PASS 21/21 + screenshot. |
| Regression | Existing UI suites green. | PASS dark-urge 30/30, settings 33/33, prod-ui 61/61, keymaster 14/14, quick-renamer 17/17, shape-tools 71/71, anim 19/19, sequence 26/26, icon-refresh 31/31. |

## Durge compact shape picker (22 Dec 2026)

| Test | Expected | Result |
|---|---|---|
| Compact shape row | Brown rgba(35,32,30,.68) card with gold border-image + inner gold outline. | PASS dark-urge-test 31/31. |
| Shape picker | Espresso #1a1311 bg, #564433 border, 3px radius. | PASS 31/31. |
| Chips + popover | modeChip/currentSwatchBtn #2c211b/#6b5537; shape-popover brown panel with gold border-image. | PASS 31/31 + screenshot. |

## Footer helper scope + hidden labels (22 Dec 2026)

| Test | Expected | Result |
|---|---|---|
| Excluded controls | CREATE/EXTRACT, colour swatches, shape presets, curvy preset tiles -> footer blank. | PASS helper-footer-ui-test 31/31. |
| Kept Curvy toolbar | Compact Apply curve shows hint + Shift chip, no label prefix. | PASS 31/31. |
| Hidden labels | Rig hint + compact/normal suite helpers prepend label (in-scope only); Extend to Playhead duplicate collapsed (label once + Shift precomps). | PASS 31/31. |
| Regression | Existing UI suites green. | PASS dark-urge 31/31, settings 33/33, prod-ui 61/61, keymaster 14/14, quick-renamer 17/17, shape-tools 71/71, anim 19/19, sequence 26/26, icon-refresh 31/31. |

## Curvy x Copy Ease bridge (22 Dec 2026)

| Test | Expected | Result |
|---|---|---|
| Clipboard host conversion | Simple 2-key, multi 4-key linear, spatial, numeric array, multi-property first-supported; Hold/missing/invalid/>12 keys graceful skipped errors. | PASS curvy-clipboard-host-test 11/11. |
| Copy Ease flow | Clicking Copy Ease calls suiteRun then curvyImportClipboard, never curvyApply; auto-loads graph, enables undo, toast + pill `Copied ease · 2 keys · Simple`. | PASS curvy-copy-ease-ui-test 14/14. |
| Pill lifecycle | Pill overlay absolute top-left click-through; cleared by Undo, preset load, Curvy Copy from selection; fallback keeps graph + pill hidden + no modal; multi toast mentions first of 2 properties. | PASS 14/14. |
| Durge pill | Brown #2c211b / #6b5537 with Curvy blue text. | PASS 14/14 + screenshots. |

## Copy Ease feedback tweak (22 Dec 2026)

| Test | Expected | Result |
|---|---|---|
| No overlay pill | No #curvySourcePill element; graph stays unobstructed. | PASS curvy-copy-ease-ui-test 12/12. |
| Graph pulse | Copy Ease load adds .is-copied-flash; animation cfCurvyGraphFlash .9s; class auto-clears after ~1s. | PASS 12/12. |
| Fallback / multi / Undo | Fallback no pulse + toast; multi toast; Undo restores graph; no residue. | PASS 12/12. |
| Reduced motion | Pulse class present but animation disabled. | PASS 12/12. |
| Clone mockup | Mockup only: Clone alternatives Option A/B added to icon-refresh mockup. | Reference preview checked. |

## Clone icon Option A + key bounce (22 Dec 2026)

| Test | Expected | Result |
|---|---|---|
| Clone rest | Keyframe + plus visible; copy diamond hidden (4 paths, no rects). | PASS icon-refresh-ui-test 33/33. |
| Clone hover | cfClonePlusOut .42s, cfCloneCopyMorph .54s delay .1s, cfCloneKeyBounce .54s; final copy visible + plus hidden + key settled. | PASS 33/33 + mockup preview. |

## Copy Ease feedback v2 (22 Dec 2026)

| Test | Expected | Result |
|---|---|---|
| Outline | .is-copied-load outline solid 1.5px accent, no filter/glow, cfCurvyEdgeOutline 1.25s. | PASS curvy-copy-ease-ui-test 13/13. |
| Curve draw | .curvy-curve pathLength 1, cfCurvyCurveDraw .72s delay .04s stroke-dash draw. | PASS 13/13 + mid-draw screenshot. |
| Cleanup / fallback / Durge / reduced motion | Clears after 1.25s; fallback no animation; Durge same; reduced motion disables animations and curve stays visible. | PASS 13/13. |

## Comp Packager native modal (22 Dec 2026)

| Test | Expected | Result |
|---|---|---|
| Host inspect/browse | Requires open+saved project/selection; returns comps metadata/ids/label/export name/Documents; browse select/cancel. | PASS comp-packager-host-test 19/19. |
| Package validation/safety | Rejects empty name/missing folder/changed ids/existing folder before save; success creates tree/AEP/report/fonts, saves original+temp, reopens original, removes temp; failure rolls back root + reopens original. | PASS 19/19. |
| Fonts report/collection | Report always has FONTS USED; collect on copies locatable font to 03 Documents/Fonts, marks missing install manually + licensing note; off lists not collected and skips copy; openFolder executes. | PASS 19/19. |
| Modal UI | Tile opens inspect modal (not suiteRun); defaults/content/labels; toggles + proxies disable; browse; inline validation; Escape/backdrop/x/Cancel; export payload/success message/busy cleared/toggles off/failure message/inspect failure; Durge styling. | PASS comp-packager-ui-test 23/23 + screenshots. |
| Regression | Existing UI suites green. | PASS dark-urge 31/31, settings 33/33, prod-ui 61/61, keymaster 14/14, quick-renamer 17/17, shape-tools 71/71, anim 19/19, sequence 26/26, icon-refresh 33/33, helper-footer 31/31, curvy-copy-ease 13/13. |

## Comp Packager clarity tweaks (22 Dec 2026)

| Test | Expected | Result |
|---|---|---|
| Count chip | No target strip; Compositions header shows 3 selected chip. | PASS comp-packager-ui-test 25/25. |
| New folder clarity | Export name tag new folder + .aep; Create new folder in; preview must-not-exist label; live path/name updates on name/folder/Browse. | PASS 25/25 + screenshots. |
| Durge styles | Count chip/destination card brown + gold; highlighted name. | PASS 25/25. |

## Dispatch native modal (22 Dec 2026)

| Test | Expected | Result |
|---|---|---|
| Host inspect/browse | Requires open saved project + selected/active comps; package `01 Project` (from real path last segment, ignoring misleading Folder.name; case-insensitive; drive-root safe) -> sibling `04 Output`, non-package -> `<project folder>\\Renders`; browse select/cancel. | PASS dispatch-host-test 29/29. |
| Host dispatch validation | Rejects missing folder/changed ids/missing output template/empty file base/duplicate names (case-insensitive); unknown op fails cleanly. | PASS 29/29. |
| Host dispatch success | ProRes applies Best Settings + Apple ProRes 422 HQ; H.264 built-in targets Best Settings + 15 Mbps (never 10 Mbps fallback; missing template errors + rolls back); PNG Sequence adds `_[####]`; Work area sets timeSpanStart/Duration; nested folder created; renderNow reports Rendered N / partial counts + render failure; apply/add failures roll back queued items. | PASS 29/29. |
| Modal UI | Tile active + routed to dispatch inspect; title/count/comps/auto base names/ext chips; pills + add; package default locked field + helper note; Cancel/Queue only/Render now; first input focused. | PASS dispatch-ui-test 58/58 + Graphite/Durge screenshots. |
| Pill switching + session | Pill click swaps extension chips, preserves manual base names; Cancel closes with no dispatch; reopen remembers selected pill, regenerates names, restores default folder. | PASS 58/58. |
| Folder default/browse | Package default locked; Browse -> custom editable folder + inline Use default restores lock; non-package uses `<project folder>\<folder template>` with `{date}` token resolution. | PASS 58/58. |
| Preset editor + prefs | Built-in edit (name/folder/file/output/render/range) live preview + token insert + validation; custom `+` creation; duplicate/reset/delete via right-click menu; localStorage `cfDispatchPresetsV1` persists selected/builtins/custom. | PASS 58/58. |
| Dispatch payload/errors | Queue only sends renderNow false, Render now true, preset output/render/range/ext + items; inline duplicate/empty errors preflight; host failure inline retry succeeds; Escape/backdrop layered menu -> editor -> modal; inspect failure message modal. | PASS 58/58. |
| Durge theme | Gold modal/title, espresso list/fields, brown file inputs/ext chip + pills, blue-ridge active pill/range, brown preview/tokens; Graphite unchanged. | PASS 58/58 + screenshots. |
| Live AE check | User confirmed Dispatch works in Windows AE 22 Dec 2026 (package detection resolved `01 Project` -> sibling `04 Output` after path-based fix). |
| Regression | Existing UI/host suites green; Page 2 planned-tile assertions updated to 0 (Dispatch now active). | PASS dark-urge 31/31, settings 33/33, prod-ui 61/61, keymaster 14/14, quick-renamer 17/17, shape-tools 71/71, anim 19/19, sequence 26/26, icon-refresh 33/33, helper-footer 31/31, curvy-copy-ease 13/13, comp-packager 25/25; hosts comp-packager 19/19, curvy-clipboard 11/11, keymaster 40/40, quick-renamer 9/9, sequence-layers 15/15, settings 7/7. |

## In-panel updater + release prep 1.4.0 (23 Dec 2026)

| Test | Expected | Result |
|---|---|---|
| Node bridge helpers | `fileExists` true/false/empty/null/undefined/throwing; checksum parsing; filename sanitization; SHA-256 vector. | PASS update-bridge-test 43/43. |
| Node HTTPS download | HTTPS-only (direct + redirect target), <=5 redirects, non-200 error, 30 s timeout destroys request, ZXP 40 MB + checksum caps, temp fallback. | PASS 43/43. |
| Verify before save | Requests `.sha256` then ZXP; reports `verifying`; checksum mismatch / manifest hash mismatch / invalid checksum saves nothing; saved path verified after write. | PASS 43/43. |
| Launch helpers | Windows `cmd.exe /c start "" <zxp>` (hidden), `explorer.exe <folder>` with `windowsHide:false`, `open`/`open -R`, detached+unref, spawn error rejects. | PASS 43/43. |
| Preview bridge | Saved-path set supports simulated deletion (`removeFile`), `failNext`, recorded `openInstaller`/`revealInFolder`/`openUrlExternal` calls. | PASS 43/43. |
| Banner + busy states | Manual check shows available banner; Dismiss hides and re-check restores; Download click enters Downloading (action + dismiss disabled); Verifying renders before completion; ready bar shows Install update. | PASS update-ui-test 42/42. |
| Asset selection + ready modal | macOS asset URL + manifest SHA-256 sent; Update Ready message/path/selectable path/restart hint; Release Page / Show in Folder / Open Installer (primary); Show in Folder reveals + keeps modal; Release Page opens URL + closes; Open Installer launches + toasts restart guidance. | PASS 42/42. |
| Reopen + no hijack | Escape closes modal but keeps ready bar; Install update reopens modal with no new fetch/download; completion during another open modal toasts and leaves bar ready without hijacking it. | PASS 42/42. |
| Failure + retry | Checksum failure shows Update Failed exact error + Release Page/Close/Try Again; saves nothing; Try Again succeeds to Update Ready; failed modal Release Page/Close work; up-to-date manual check toasts and hides banner. | PASS 42/42. |
| Missing-file guard | Deleted saved file: Install update shows exact missing message, clears ready bar, zero downloads/fetches/launches/toasts on that click; Try Again re-downloads; Open Installer and Show in Folder show Update Failed with zero launches; update check and window focus/render prune silently to available/Download update. | PASS 42/42. |
| Theme + badge | Header badge `v1.4.0` with full version tooltip/aria-label; Durge overrides path box (#514030 / #100c0a) and badge (#100c0a / 2px radius). | PASS 42/42. |
| Regression | Existing suites green; Dev installed with manifest flags + bridge; production staging includes `js/update-bridge.js`. | PASS updater 42/42, prod-ui 61/61, dark-urge 31/31, shape-tools 71/71, keymaster 14/14, true-comp-ui 17/18 (known busy-state timing artifact), true-comp-host 35/35, curvy-multi-host 30/30; `npm run test` Dev 1.4.0 integrity PASS; `npm run build` 78 files 1.4.0 PASS. Live AE runtime validation pending. |

## Release 1.4.0 published (23 Dec 2026) — single platform-neutral ZXP

| Test | Expected | Result |
|---|---|---|
| Workflow | Single Windows-signed platform-neutral ZXP avoids stalled macOS runner queue; old release.yml tag trigger disabled. | PASS `release-single.yml` run 51264137834 attempt 1: build+sign 28 s, release+Pages 18 s. Old tag run 51260545192 cancelled after macOS queued 14+ min twice; no macOS runner assigned. |
| Release assets | One `ControlFreaky_CEP.zxp` + `.sha256` + `updates.json` on v1.4.0; no stale per-platform assets. | PASS: `ControlFreaky_CEP.zxp` 902,794 B, `ControlFreaky_CEP.zxp.sha256` 89 B, `updates.json` 8,993 B; release list shows v1.4.0 Latest. |
| Checksum | Local download hash matches `.sha256`, GitHub asset digest and updates.json. | PASS local `shasum -a 256`: `72aed2aeb05afca768487d1e384a3d59456c1f5c2c564a1b02a33fc102149dd4`; GitHub digest `sha256:72aed2...`; sidecar and feed match. |
| Pages feed | Production `updates.json` reports 1.4.0 and both platform keys point to same single asset URL/hash. | PASS `https://naowx09.github.io/controlfreaky-cep/updates.json`: version 1.4.0, `downloads.windows` and `downloads.macos` both `ControlFreaky_CEP.zxp` with matching SHA-256 and release URL. |
| Live AE check | Install published single ZXP on Windows and macOS After Effects, restart, smoke test. | HUMAN GATE PENDING — Windows-signed ZXP has not yet been installed on macOS AE; validate before relying on single-ZXP install path. |

## Comp Packager layered PSD/AI relink fix (23 Dec 2026, pending live AE test)

| Test | Expected | Result |
|---|---|---|
| Layered PSD packaging | Layered stills (PSD/PSB/AI/PDF) are copied once and relinked via AEPX fullpath patch; stored layer binding + custom/renamed item names survive; flat PNG keeps normal replace() relink. | PASS mac comp-packager-host-test 28/28 (forAE_bg/05_membubuh.psd + renamed Custom BG Name + duplicate basename from another folder + flat PNG). |
| XML safety | XML-escaped paths (folder with `&`), duplicate basenames get unique copies, only fileReference fullpath changes, temp `.aepx` cleaned, working copy closed/reopened, original restored. | PASS 28/28. |
| Failure paths | Missing fileReference or AEPX reopen failure aborts export, removes partial package root, reopens original, never flattens PSD, cleans temp files. | PASS 28/28. |
| Report | Report records layered stills relinked via project XML and patched source paths; existing sections/font reporting unchanged. | PASS 28/28. |
| UI regression | Comp Packager modal flows unchanged. | PASS mac comp-packager-ui-test 25/25. |
| Live AE check | Package a real project with layered PSD (e.g. forAE_bg/05_membubuh.psd), open resulting AEP, confirm layer item remains layer-bound and renders correctly; repeat Windows/macOS and ideally AI layer test. | HUMAN GATE PENDING. If app.open(.aepx) fails in target AE, fall back to layered re-import (ImportAsType.COMP / COMP_CROPPED_LAYERS). |

## Comp Packager Legacy AEP copy (24 Dec 2026, pending live AE test)

| Test | Expected | Result |
|---|---|---|
| Inspect targets | Host returns previous major versions from `app.version` + `app.findMenuCommandId` (`Save a Copy As <major>.x...`) with labels/years; unavailable targets omitted. | PASS mac comp-packager-host-test 36/36. |
| Export with target | Main `<Export>.aep` plus `<Export>_AE<year>.aep` in `01 Project`; native command 4170 invoked; report LEGACY VERSION COPY section; success message names copy; original reopened. | PASS 36/36. |
| Custom filename normalisation | Copy saved under another name in `01 Project` is normalised to `<Export>_AE<year>.aep` (old file removed, content intact). | PASS 36/36. |
| Cancel / outside save | Main package still succeeds with report note `Legacy copy created: No` and message fallback; original restored. | PASS 36/36. |
| Unsupported target | Export rejected before creating folder. | PASS 36/36. |
| UI dropdown | Options card row Off / AE 2026 (26.x) / AE 2025 (25.x), Off default, one-line hint with live filename, Off hides hint, payload `legacyTarget`, reopen resets to Off, Durge recessed select/gold caret. | PASS mac comp-packager-ui-test 33/33. |
| Live AE check | On AE 2027: open Comp Packager, pick AE 2026 (26.x), Export; native Save dialog appears; save into 01 Project; package contains 2027 AEP + `_AE2026.aep`; open 2026 copy in AE 2026 and verify assets/render; also test cancel. | HUMAN GATE PENDING. If `findMenuCommandId` label differs on target AE, adjust probe labels/command ID. |

## Comp Packager Legacy AEP copy — dialog folder / temp pickup (24 Dec 2026, pending live AE test)

| Test | Expected | Result |
|---|---|---|
| Temp working files | Working `.aep`/`.aepx` saved inside `01 Project` and removed before native Save dialog; only main `<Export>.aep` visible at dialog time; no temp files left after export. | PASS mac comp-packager-host-test 38/38. |
| Temp-folder pickup | If AE's Save dialog writes the legacy `.aep` into `Folder.temp` (remembered temp folder), host moves it into `01 Project` and normalises to `<Export>_AE<year>.aep`; temp source removed; report records created copy. | PASS 38/38. |
| Regression | Existing legacy inside-project, custom filename, cancel, outside-save, unsupported target, layered PSD/AEPX, fonts and UI checks stay green. | PASS host 38/38, UI 33/33. |
| Live AE check | Dialog opens in `01 Project` (preferred) or temp; clicking Save lands copy in `01 Project` automatically. | HUMAN GATE PENDING. |

## Release 1.4.1 published (24 Dec 2026) — Comp Packager fixes

| Test | Expected | Result |
|---|---|---|
| Release workflow | Single platform-neutral ZXP via release-single.yml on tag v1.4.1. | PASS run 51494582398 success: build/sign 28 s, release/Pages 21 s; tag `v1.4.1` → commit `3292fa4`. |
| Assets | `ControlFreaky_CEP.zxp` + `.sha256` + `updates.json` attached to one GitHub Release. | PASS: `ControlFreaky_CEP.zxp` 916,333 B, `ControlFreaky_CEP.zxp.sha256` 89 B, `updates.json` 3,318 B; v1.4.1 is Latest. |
| Checksum & feed | Local hash matches sidecar, GitHub digest and feed; live Pages feed reports 1.4.1 with both platform keys pointing at the same asset. | PASS local `shasum -a 256`: `a5e1b44726fbcb8cf60a74fa3b098024d176463fa1edca095f59050566e9bcc5`; GitHub digest matches; sidecar/local updates.json/live Pages feed all match and report 1.4.1. |
| Regression | Comp Packager fixes + existing suites stay green at 1.4.1. | PASS comp-packager-host 38/38, comp-packager-ui 33/33, update-bridge 43/43, update-ui 42/42, prod-ui 61/61, dark-urge 31/31, shape-tools-ui 71/71, keymaster-ui 14/14, true-comp-host 35/35, curvy-multi-host 30/30; `npm run test` Dev 1.4.1 integrity PASS; `npm run build` 78 files 1.4.1. |
| Live AE check | Install signed v1.4.1 ZXP on Windows/macOS AE, restart, verify Comp Packager layered PSD + Legacy AEP copy and in-panel updater from 1.4.0. | HUMAN GATE PENDING — both Comp Packager changes user-confirmed live on macOS Dev before release. |
