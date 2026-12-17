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


## Layout controls and compact layout (pending runtime validation in AE)

| Test | Expected |
|---|---|
| Fixed footer | Status bar stays pinned at the bottom while the area above scrolls; footer controls stay full size at every zoom |
| Size slider | 55–100%, step 1; smooth zoom with no layout jumps; double-click slider or readout resets to 100%; persists across panel reopen/AE restart |
| Column toggle | 2/1 buttons switch layout immediately and persist; no automatic switch at narrow width; roomy single-column order is SHAPE → CONTROLLER → COLORS → NAMING → RIG |
| Compact toggle | Shrink icon toggles roomy/compact with accent active state and persists; drag fields show W/H/Str/O labels in compact and full names in roomy |
| Compact two-column | Top row: combined SHAPE card (picker + colour tile, stacked FILL/STROKE) beside stacked CONTROLLER card; below: full-width NAMING, full-width 4×2 RIG, stacked CREATE / EXTRACT. Content height is roughly 90% of roomy at the same SIZE |
| Compact single-column | Wide shape card (picker | stacked FILL/STROKE | colour tile), stacked controller, naming, 4×2 RIG, stacked CREATE / EXTRACT. Height matches roomy single-column at 100/83/70/55% SIZE; no horizontal overflow at the 520 px minimum panel width |
| Shape picker tile | Chevrons cycle shapes without opening the palette; picker icon press opens the undimmed 4×3 palette under the cursor; plain click keeps it open for click-select; press-drag-release selects the hovered tile on release and cancels when released outside; clicking the icon again, clicking outside or Esc closes; larger preview icon fills the tile |
| Colour tile + quick popover | Compact colour tile opens the undimmed 3-column popover (8 palette colours, custom tile, RECENT when present); click-select and press-drag-release apply palette colours; recents restore and move to the front; custom tile opens the full COLOR modal |
| Top-aligned modals | COLOR modal opens near the top (48 px) in both roomy and compact; SETTINGS modal does the same; other modals stay centred |
| Borderless icons | Header settings icon and Edit Appearance reset icon have no border/background at rest and fill on hover |
| Regression | Roomy layout at 100%, 2 columns matches the previous panel; colour modal, appearance editor and rig actions still work; no shortcut button/sheet remains and C/E/I/F/M keys do nothing outside inputs |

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
