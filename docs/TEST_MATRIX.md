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
| Size slider | 55–160%, step 1, slider 100 px wide; 100% renders 15% larger than the previous baseline (`SIZE/100 × 1.15`) and 160% renders 1.84× zoom; smooth zoom with no layout jumps; double-click slider or readout resets to 100%; persists across panel reopen/AE restart; no horizontal overflow at 520 px panel width up to 160% |
| Responsive columns | Workspace Auto uses two columns at ≥680/560/420 px effective width for Earlier/Balanced/Later in roomy and ≥430/340/260 px in compact; one column below; Balanced switches to single before the 8-swatch row wraps; SIZE down widens effective width and can switch to two columns; roomy single order is SHAPE → CONTROLLER → COLORS → NAMING → RIG |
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
| Tabs | Header 1/2/3 tabs switch Rigging, Utility, Animate; pages 2/3 hide workspace/actions and compact toggle but preserve compact/roomy state on return to page 1; header wordmark swaps to `FREAKY CONTROLS` on pages 2/3 |
| Footer pages 2/3 | Only status, labels toggle and SIZE show; labels toggle hides tile labels, grows icons 24->32 px and persists; tiles have tight padding, 24 px icons/10.5 px labels, and switch to icon-left/label-right horizontally at 720 px width |
| Anchored | 9 blended dots, hover-only highlight; click moves only the anchor point — artwork stays visually fixed on shape/precomp layers (unparented, rotated/scaled, parented) via 2D transform-chain anchor target + parent-space Position write; no persistent highlight; undo restores; at narrow widths the anchored card remains square and fully inside its track with no overlap from alignment buttons |
| Butthead | Layout is one row Butt / Projecting / Round caps, Trim Paths + End Arrows below; click sets stroke cap; Shift sets miter/bevel/round join; undo restores |
| Align grid | Top row Align Left/Center H/Align Right/Center in Comp (square + centered crosshair), bottom row Align Top/Center V/Align Bottom/New Null; scripts align without moving artwork |
| New Null | With layers selected: green-labelled null created at average comp-space anchor; unparented selections keep null unparented; parented selections form P → Null → layer (null parented to the selected layer's original parent) and rely on AE's parent-offset calculation so artwork stays fixed even under rotated/scaled parents; nothing selected: null at comp center; no alerts on success |
| Shape↔Mask | Click converts selected shape layer/group shapes (paths, rects, ellipses, polystars) to masks without selecting inner path row; Ctrl/Cmd (mask selected) opens Mask to Shapes Pro; Ctrl/Cmd preview shows alternate icon/label + key badge |
| True Comp / Quick Renamer | True Comp Duplicator is active and duplicates comp hierarchy; Quick Renamer is SOON placeholder and only toasts Planned |
| Script buttons | Every active Utility/Animate tile runs its imported script/menu command in AE; success stays silent (no alert/toast); errors open friendly modal with collapsed Technical details (original error + line); no stray top-level vars break later actions |
| Springy tiles | Overshoot, Bounce, Loop, Wiggle and Squash are active (no SOON badge) and open their parameter modal after host selection validation |
| Modifier previews | Holding Shift/Alt/Ctrl/Cmd visually swaps eligible tiles to alternate icon/label with key badge (caps joins, fill/stroke swap, Mask→Shape, unparent, matte, precomp, extend, fade markers); +5s Duration shows the Motion Dock 5s icon normally and the Motion Dock 10s icon with label +10s Duration while Ctrl/Cmd is held; releasing restores; clicks route modifiers |
| Purge | Runs All Memory & Disk Cache command (with its confirmation) |
| Curvy preview | Handles drag, presets apply, + saves a custom curve with generated icon; labelled SOON (preview only in this build) |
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

## Dark Fantasy theme, sentence-case wordmark and SIZE 55–160% (user-confirmed live in After Effects on Windows, 18 Dec 2026)

| Test | Expected |
|---|---|
| Theme dropdown | Settings → Appearance shows one Theme row with dropdown (Graphite, Dark Fantasy) + 5-swatch palette strip; selecting a theme applies it live and persists as `theme`; no theme card grid and no display-font dropdown exist |
| Graphite untouched | Selecting Graphite restores the original palette, fonts (Baloo 2 / McLaren / Coptic Eyes for headings + wordmark), flat theme and controls; logo stays pink |
| Dark Fantasy look | Body has `data-cf-theme="dark-fantasy"`: neutral grey background (#191818) with subtle texture, panels #252323, controls #302d2c, grey-taupe frames, warm-grey text #d3c6b8, MedievalSharp headings/buttons, double outlines on panels, ornate pixel-corner modals with diamond divider, wine EXTRACT / grey-taupe CREATE |
| Category colours | Dark Fantasy suite pages keep distinct retro-vibrant colours: blue #4a93c4 (Anchor & Align / Curvy / Keys & Ease), orange #d18a4c (Shape), rose #cf6f96 (Project / Timing), red #c0504a (System), brass #d4b35a (Springy), violet #a07fd6 (Special Effects); solver accent green-teal #3f9f88 |
| Display font scope | MedievalSharp applies only inside Dark Fantasy (panel titles, modal headings, suite headings, buttons, Theme row label); wordmark stays Coptic Eyes Latin; body copy stays Baloo 2; Graphite never uses MedievalSharp |
| Wordmark | Header reads `Control Freaky` on page 1 and `Freaky Controls` on pages 2/3 in every theme; Dark Fantasy colours it two-tone (#c8b7a6 + #e0d8cf), Graphite keeps its normal text colour |
| Logo | The rose logo keeps its original pink (#ff5f8f, border rgba(255,95,143,.38)) in both Graphite and Dark Fantasy — switching themes never changes it |
| Migration | Saved old theme names (Midnight Blue, Plum, Light Parchment, Slate, Sage, Warm Graphite, Espresso, Terminal) load as Graphite without error |
| Font bundle | `fonts/MedievalSharp-latin.woff2` + `OFL-MedievalSharp.txt` are embedded in Dev/builder output (fonts count 7) and the heading font renders in CEP |
| SIZE range | Slider min 55 / max 160 / step 1; setting 160% shows `160%` and zoom 1.84; 100% shows zoom 1.15 exactly as before; double-click slider or readout resets to 100% and persists |
| High zoom layout | At 520 px panel width, 160% falls to a single column with vertical scrolling and no horizontal overflow; header/footer stay full size; modals/popovers remain usable; returning to 100% restores two-column Auto when width allows |
| Browser preview | `index.html` preview shows the dropdown, live switching, pink logo in both themes, sentence-case wordmark, SIZE 160% and no console errors |

## Panel balance — page 1 at 85% of suite pages (user-confirmed live in After Effects on Windows, 18 Dec 2026)

| Test | Expected |
|---|---|
| Page 1 zoom | At SIZE 100%, page 1 `#appContent.style.zoom` is `0.9775` (85% of pages 2/3's `1.15`); panels 2/3 stay `1.15`; header, footer and modals are unscaled |
| Shared slider | SIZE slider still runs 55–160% with one shared value and label across all three tabs; 160% gives page 1 zoom `1.564` and pages 2/3 `1.84`; 55% gives page 1 `0.5381` and pages 2/3 `0.633`; double-click still resets to 100% |
| Tab switching | Switching 1 → 2 → 3 → 1 updates `#appContent` zoom immediately (no slider change), columns re-evaluate on page 1, and returning to page 1 restores its 85% factor |
| Columns | With Auto columns on page 1 at SIZE 100%, a panel around 600 px wide can use two columns (page 1 effective width is larger at 85%); at 520 px it stays one column; manual One/Two overrides still win; no horizontal overflow at 520 px from 55% to 160% |
| Typography balance | Page 1 panel titles read visually level with suite section headings in both themes: Graphite `.panel-title` 12 px (vs suite heading 10 px × 1.15 zoom); Dark Fantasy `.panel-title` 14.5 px (vs suite heading 12.5 px × 1.15); naming `.text`/`.select` are 12 px; drag labels/values/hints stay legible; modals/other pages keep their existing sizes |
| Regression | Page 2/3 layouts unchanged at every SIZE value; Graphite/Dark Fantasy switching, Springy modals, drawers and popovers still behave; browser preview has no console errors |

## B4 UI polish (pending runtime validation)

| Test | Expected |
|---|---|
| Preset memory | Size set on one shape returns when switching back; Rounded Rect keeps its own rectangle proportions; RESET restores shape defaults |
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
