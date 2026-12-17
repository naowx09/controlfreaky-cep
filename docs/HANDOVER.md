# CONTROL FREAKY CEP - Handover

## Summary

CONTROL FREAKY 1.2.0 is an After Effects CEP panel that preserves the original
ScriptUI panel's rigging engine and workflows. The interface is rebuilt in
HTML/CSS/JavaScript. The ExtendScript engine is unchanged apart from a thin
CEP API layer, collected alert messages, JSON support, and optional dialog
overrides so the HTML panel can own the modals.

## Folder layout

- `CSXS/manifest.xml` - CEP manifest, bundle `com.controlfreaky.cep`
- `index.html` - panel markup and HTML modals
- `css/styles.css` - six soft themes and panel layout
- `js/CSInterface.js` - minimal CEP bridge used by the panel
- `js/shapes.js` - generated shape preview paths
- `js/main.js` - panel state, drag fields, rendering, modifiers, modals, host calls
- `js/paint-icons.js` - generated data-URL masks for the tinted paintbrush icon
- `jsx/host.jsx` - original AE engine plus JSON polyfill and `CF_api`
- `fonts/` - bundled Baloo 2 and McLaren WOFF2 files plus their OFL licenses
- `icons/` - extracted light/dark PNG tool icons
- `docs/` - build notes, handover, test matrix, checksums

## Host bridge

The panel calls:

```js
CF_api(action, JSON.stringify(payload), JSON.stringify(extra))
```

`CF_api` returns a JSON string with:

- `ok` - boolean
- `summary` - optional status text
- `error` - optional error text
- `alerts` - collected `cfAlert()` messages
- `selection` - compact selection summary
- `ikBlend` - `ik`, `fk`, `mixed`, or `null`
- action-specific fields such as `kind`, `naming`, `width`, `height`, etc.

Actions:

- `bootstrap`
- `saveSettings`
- `status`
- `createControllers`
- `preflightIK`
- `createIK`
- `switchSolver`
- `ikBlend`
- `parent`
- `jointPads`
- `attachment`
- `tag`
- `replace`
- `extract`
- `match`
- `getAppearance`
- `applyAppearance`

## Dialog overrides

The HTML panel owns rig naming and puppet setup. The engine accepts optional
overrides:

- `doCreateIK(presetKey, options, cfNamingOverride, cfSetupOverride)`
- `doCreateLayerIK(..., cfNamingOverride)`
- `createDirectPuppetIK(..., cfSetupOverride)` with `{ endIndex, naming }`
- `cloneCleanIKArtworkPhase1(presetKey, options, cfSetupOverride)` with
  `{ name, side, limb }`

`cfPuppetSetupFromOverride` maps `endIndex` 0 to `[b, mid, a]` and 1 to
`[a, mid, b]`.

## Modifier map

- CREATE: Shift per-layer, Alt no-parent, Alt+Shift each unparented
- EXTRACT: Alt remove extraction
- RIG CREATE: Shift duplicate limb, Alt remove rig
- IK/FK: Shift match only
- ATTACH: Alt remove
- JOINT PADS: Shift align anchor
- PARENT: Shift chain, Alt unparent
- APPEARANCE: Ctrl/Cmd recolor, Shift replace shapes
- CONTROLLERS: Shift tag, Alt untag
- MATCH: Shift full recipe
- RESET: Shift all settings

## Panel UI (1.0.7)

- Typography: Baloo 2 (400-800) for UI text and McLaren for the brand
  wordmark and modal headings. Both are bundled locally under the OFL.
- The header logo is the user-supplied traced rose figure in its hand-drawn
  square. It is vector and has no glow or shadow.
- Six soft themes: Graphite, Midnight Blue, Plum, Light Parchment, Slate,
  Sage. Saved names from the original set are migrated on load.
- No decorative glow, drop shadow, or text shadow is used anywhere. Active
  states use flat borders and solid/translucent fills.
- CONTROLLER and EDIT APPEARANCE values use drag bars. Drag or click the
  bar to set a value; right-click or double-click the value to type. Arrow
  keys step, Shift+arrow steps faster, Home/End jump to the limits. Negative
  ranges fill from the centre.
- Width/Height use full-width bars with a bold vertical Lucide link-2 icon
  directly on the seam. No circle or halo.
- RIG hover hints show one short title. Holding Shift, Alt, or Ctrl over a
  tool changes the title to that modifier's action. Mouse events update the
  modifiers immediately; the host polls ScriptUI keyboard state while the
  pointer is inside the panel.
- Custom theme-aware tooltips replace native title tooltips on hover and
  focus, including the RIG modifier hints.
- WORK IN IK / WORK IN FK use one flat soft-teal tint for the active mode,
  with no underline or glow. A mixed chain dims both buttons.
- All RIG overlays use one 22 px rounded badge at the top right. The equals,
  copy, and remove glyphs are SVG for consistent centring. The copy glyph is
  the thinner Lucide copy form.
- Shift+APPEARANCE "Replace Shapes" uses a light/dark Lucide clipboard-pen
  icon with a stroke weight matched to the other RIG tools.
- EDIT APPEARANCE has an X close beside Reset; it restores the original
  appearance, exactly like Cancel.
- Ctrl+APPEARANCE shows the APPEARANCE brush tinted with the selected colour.
- Shape previews for Foot and Double Arrow are enlarged inside their buttons.
- `js/paint-icons.js` embeds the brush as a data URL because CEP cannot load
  `file://` CSS masks.

## Settings

The original keys are preserved:

`preset`, `size`, `stroke`, `opacity`, `namingName`, `sideMode`, `limbMode`,
`mode`, `fill`, `color`, `theme`, `settingsVersion`.

## Runtime notes

- After Effects ExtendScript has no native `JSON`; `jsx/host.jsx` embeds a
  JSON polyfill before the engine.
- `CF_api` is published to `$.global` because CEP `evalScript` runs in the
  global scope.
- The original `alert()` calls are collected as panel messages.
- The panel polls `status` every 1.6 seconds while idle.

## Test status

- Host engine headless test in After Effects 2027: PASS
  - Created a comp, 3 shape layers, 1 controller, an IK/FK rig.
  - `bootstrap`, `createControllers`, `preflightIK`, `createIK`, `status`
    returned valid results.
- CEP smoke test in After Effects 2027: PASS
  - Panel loaded from `%APPDATA%\Adobe\CEP\extensions\ControlFreaky_CEP_DEV`.
  - Bootstrap, selection status, theme switching, and controller creation
    worked.
  - A live host alert was displayed correctly in the HTML modal.
- CEP panel 1.0.4 live verification in After Effects 2027: PASS
  - Stroke and fill shape previews match the original.
  - Eyedropper sits beside the white swatch.
  - Modifier RIG icons swap correctly (Shift/Alt/Ctrl).
  - Repeated CREATE CONTROLLERS uses the current panel settings.
  - Shift+APPEARANCE replaces with the currently selected shape.
- Panel 1.0.5 headless Chromium UI check: PASS
  - Drag bars update values and mirror linked Width/Height.
  - Right-click edit opens, accepts a typed value, and commits.
  - Appearance modal uses the same drag bars and live values.
  - Shift shows the large "=" badge; normal state has no arrow.
  - Ctrl+APPEARANCE shows the selected-colour paintbrush.
  - 520 px minimum layout has no horizontal overflow.
- Panel 1.0.6 headless Chromium UI check: PASS
  - Baloo 2 and McLaren load from the bundled WOFF2 files.
  - Neon-rose logo renders in dark and light themes.
  - Active IK/FK highlight is a cyan border/tint/glow with no underline.
  - Overlay badges share one 22 px box and top-right position.
  - Modifier previews update from mouse events without clicking the panel.
  - CREATE and EXTRACT buttons are equal width; 520 px layout fits.
  - Width/Height link button sits on the seam and both bars stay full width.
- Panel 1.0.6 in After Effects: pending manual review.
  - Verify ScriptUI keyboard-state polling updates modifiers while the panel
    is unfocused.
  - Verify the shortened IK/FK switch toasts with a live rig.
- Panel 1.0.7 headless Chromium UI check: PASS
  - User-traced rose logo renders flat at 36 px with no glow or shadow.
  - Six new themes load; the Terminal -> Sage migration was verified.
  - No box-shadow, text-shadow, or drop-shadow remains in the stylesheet.
  - Link icon is vertical, transparent, and has no circle/halo.
  - X close is present in EDIT APPEARANCE and closes the editor.
  - Custom tooltips appear, update between targets, and no native title
    attributes remain.
  - Copy badge is thinner; action buttons are equal width; 520 px fits.
- Panel 1.0.7 in After Effects: pending manual review.
  - Verify custom tooltips, theme migration from saved settings, X close
    restore, and the flat solver highlight inside CEP.
- Panel 1.0.8 spacing fix: PASS in headless Chromium.
  - The Height/Stroke gap and the Height/Radius gap match the other 6 px
    drag-row spacing.
- Panel 1.0.9 icon change: PASS in headless Chromium.
  - Shift+APPEARANCE shows the Lucide clipboard-pen icon at the same RIG
    icon size and comparable stroke weight.
- Panel 1.1.0 OTA/release pipeline:
  - Update banner renders flat and fits at 520 px: PASS (headless).
  - Self-signed certificate created; test ZXP signed and verified: PASS.
  - Local production package + Windows ZXP signing: PASS.
  - GitHub Actions signing/release/Pages: PASS (1.1.0 release).
  - OTA test manifest 9.9.9 detected in the installed 1.1.0 panel: PASS.
- Panel 1.1.1 compact update strip:
  - 24 px green strip, full width, square corners, no shadow: PASS
    (headless preview).
  - Download/Dismiss links implemented.
- Panel 1.1.2 dismiss behaviour:
  - Dismiss hides the strip for the current panel session only: PASS
    (headless: hide, reload, strip returns).
  - Persistent dismissal storage removed.
- Panel 1.1.3 Settings software section:
  - Version and Check for Updates render in Settings: PASS (headless).
  - Update-available status and Download link: PASS (headless).
  - Manual check also shows the top strip: PASS (headless).
  - Dev-only simulate section is controlled by CF_CONFIG.dev.
- Manual workflow matrix: see `TEST_MATRIX.md`.

## Distribution and signing

- Production bundle id: `com.controlfreaky.cep`.
- Development bundle id: `com.controlfreaky.cep.dev` (Windows builder,
  installs to `ControlFreaky_CEP_DEV`, enables PlayerDebugMode).
- Signed production ZXPs are built by `.github/workflows/release.yml` on
  tags matching `v*`. Windows is signed on `windows-latest`; macOS on
  `macos-13`, per Adobe's cross-platform signing guidance.
- The workflow attaches both ZXPs and SHA256 files to a GitHub Release and
  deploys `pages/updates.json` plus the download page to GitHub Pages.
- Signing secrets: `ZXP_CERT_P12` (base64 of the .p12) and
  `ZXP_CERT_PASSWORD`.
- The panel's update banner fetches the Pages `updates.json`, compares
  versions, and opens the release page. ZXP installation remains external
  (ZXP Installer or ExManCmd) and requires an AE restart.
- The 1.1.0 signed release is the first manual install; it contains the
  updater for subsequent releases.

## Rebuild

The original engine source now lives at `source/ControlFreaky.jsx`. Run
`npm run build` to stamp the version, regenerate `js/config.js`, rebuild
`jsx/host.jsx`, regenerate previews, and stage the production extension in
`dist/ControlFreaky_CEP`.

For local development, regenerate the Windows builder with
`node tools/build-windows-builder.js`; it uses the dev bundle id and installs
to `ControlFreaky_CEP_DEV`.

For a release, push a tag matching `v*`. The GitHub Actions workflow signs
both platforms, creates the release, and deploys the Pages update manifest.

After changing `icons/replace_light.png` or `replace_dark.png`, run
`node tools/build-paint-icons.js` to regenerate the embedded tint masks.
The builder embeds everything under `fonts/`; keep the font licenses there.


## Layout controls (compact UI build)
- Fixed footer shell: `#app` is a column with a scrollable `.app-scroll` containing `#appContent`, then the `.statusbar` footer. The footer holds the selection status, a 2/1 column toggle (`#colTwoBtn` / `#colOneBtn`), the Compact layout toggle (`#compactToggleBtn`, shrink icon) and the Size slider (`#uiScaleSlider`, 55–100%, step 1; double-click slider or `#uiScaleValue` resets to 100%). All three persist as `uiScale`, `uiColumns`, `uiCompact` in app settings. Column choice is explicit; there is no automatic narrow-screen stack.
- Size applies as CSS `zoom` on `#appContent` only; modals, tooltips, popovers, toasts and the footer stay at 100%. Compact layout is a manual toggle (`#appContent.compact`), not a zoom threshold.
- Height compensation: compact two-column naturally fills about 90% of roomy height. Compact **single-column** renders internally at `SIZE × 1.7` so its content height matches roomy single-column at every SIZE value (no horizontal overflow at the 520 px minimum panel width).
- Compact SHAPE card: `.shape-row` becomes the combined card (`.shape-panel` and `.colors-panel` dissolve via `display: contents`). Two-column compact places picker tile + colour tile on the top row and stacks full-width FILL / STROKE underneath; single-column compact uses a wide row (picker | stacked FILL/STROKE | colour tile). The picker preview is enlarged (44 px single-column, 56 px two-column).
- Shape palette popover (`#shapePopover`): the inline collapsible grid was removed from compact. Inner chevrons (`#shapePrevBtn` / `#shapeNextBtn`) still cycle `PRESET_KEYS`. Pressing `#shapeCurrentBtn` opens an undimmed 4 × 3 palette under the cursor (10 px below, centred, clamped, flips if near the bottom). Press-drag-release selects the hovered tile on release; releasing outside cancels. A plain click leaves it open for click-select; click outside or Esc closes. Keyboard Enter/Space opens it under the tile. Roomy mode keeps its visible 12-tile grid.
- Quick colour popover (`#colorPopover`): in compact, pressing the colour tile (`#currentSwatchBtn`) opens a 3-column undimmed popover with the 8 palette colours, a dashed custom tile (eyedropper) and a RECENT section when recents exist. Same click / press-drag-release interaction as the shape palette. Palette picks apply without touching recents; recent picks restore and move the colour to the front; the custom tile closes the popover and opens the full COLOR modal.
- Compact CONTROLLER (both modes): single-column stack — W / H (link on the seam), Str / O, then stacked full-width MATCH and RESET. Compact NAMING stays one line; compact RIG is 4 × 2 with larger icons. Compact actions are stacked full-width `CREATE` / `EXTRACT` (roomy keeps full labels side by side). Short drag labels W/H/Str/O apply only in compact.
- Top-aligned modals: `#colorOverlay` (COLOR, roomy and compact) and `#themeOverlay` (SETTINGS) use `align-items: flex-start; padding-top: 48px` with adjusted max-height so they sit near the top like the panel content. Other modals stay centred.
- Borderless icon buttons: header settings and the Edit Appearance reset icon have transparent background/borders, hover fill and keyboard focus ring. The header shortcut `?` button, shortcut sheet modal and global C/E/I/F/M/? shortcuts were removed.
- A clean browser-preview copy of the current panel is regenerated at `docs/previews/compact-ui-mockup.html` (gitignored, local only).

## 1.2.0 release
Release preparation for v1.2.0 from `main`; changelog in `RELEASE_NOTES.md`. Minimum host is After Effects 2025 / CEP 12; users on AE 2020–2024 remain on 1.1.4. Git tag `v1.2.0` and GitHub Actions are the authority for signed ZXP assets and GitHub Pages update metadata.

## 1.1.4 release
Released from `v1.1.4` on 10 December 2026. Git tag `v1.1.4` and GitHub Actions are the authority for signed ZXP assets and GitHub Pages update metadata.

## Current development baseline
- Supported host floor raised to After Effects 2025 / CEP 12 (AEFT 25.0+), matching the declared CSS baseline; validated hosts remain AE 2026 and AE 2027.
- `npm run build` and `npm run test` (dev install) both stamp the version from `package.json` / the tag, so development builds no longer report a stale version.
- Development builds check the Pages test channel `test/updates.json`; the production `updates.json` is never modified by the update-banner test workflow.
- Settings persist Width, Height and the Width/Height link state alongside the existing keys.
- Controller Width/Height, link state, theme, preset, mode, colour, stroke, opacity and naming round-trip through After Effects app settings.
- Panel shows a busy state while host operations run and pauses status/key polling while hidden.
- EDIT APPEARANCE keeps live preview (each preview is still an individual `applyAppearance` undo step while editing). APPLY now calls `commitAppearance`, which restores the original appearance and then applies the final options: after committing, one Ctrl/Cmd+Z returns the controller to how it looked before the editor opened, while CANCEL/×/Escape restore the original in one step.
- Preset memory: each shape remembers its own Width, Height and link state (`presetDims` setting). New shapes inherit the current size; Rounded Rect defaults to 100 × 60 unlinked. RESET controller restores the current shape to those defaults and clears the other remembered sizes.
- Modal polish: `openOverlay` focuses the modal primary action (specific modals still focus their first field), Tab/Shift+Tab is trapped inside the open modal, and toast/update status are `role="status"` live regions.
- Browser preview harness: `mockHost` mirrors all CF_api responses (bootstrap/settings, create/extract, IK preflight + naming/duplicate modals, solver highlight, match, appearance get/apply/commit, rig tool summaries) so `index.html` can be clicked through in a plain browser.
- COLORS uses an in-panel picker modal (saturation/value field, hue slider, editable hex with 3- or 6-digit input, Copy hex, swatches, last 8 recent colors persisted as `recentColors`). The native `<input type="color">` dialog was removed. The eyedropper and the hex readout both open the modal; CANCEL, Escape, backdrop click and the close button revert, DONE commits.
