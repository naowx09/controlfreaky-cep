# CONTROL FREAKY CEP - Handover

## Summary

CONTROL FREAKY 1.3.0 is an After Effects CEP panel that preserves the original
ScriptUI panel's rigging engine and workflows. The interface is rebuilt in
HTML/CSS/JavaScript. The ExtendScript engine is unchanged apart from a thin
CEP API layer, collected alert messages, JSON support, and optional dialog
overrides so the HTML panel can own the modals.

## Folder layout

- `CSXS/manifest.xml` - CEP manifest, bundle `com.controlfreaky.cep`
- `index.html` - panel markup and HTML modals
- `css/styles.css` - themes (Graphite + Dark Fantasy) and panel layout
- `js/CSInterface.js` - minimal CEP bridge used by the panel
- `js/shapes.js` - generated shape preview paths
- `js/main.js` - panel state, drag fields, rendering, modifiers, modals, host calls
- `js/suite.js` - suite tabs/pages, labels toggle, tile modifiers and Curvy preview
- `js/springy.js` - Springy parameter and override modals (Animate page)
- `js/paint-icons.js` - generated data-URL masks for the tinted paintbrush icon
- `jsx/host.jsx` - original AE engine plus JSON polyfill and `CF_api`
- `pseudo-effects/` - Control Freaky's own Springy pseudo-effect presets (`.ffx`)
- `tools/springy-host.js` - Springy validation/application host actions
- `tools/build-springy-presets.js` - regenerates the five Springy `.ffx` presets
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
- `commitAppearance`
- `suiteRun`
- `anchorPoint`
- `butthead`
- `newNull`
- `springyInspect`
- `springyApply`
- `springyRemove`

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
- SPRINGY: Alt+click removes the selected property's Springy control and unused effect

## Panel UI (1.0.7)

- Typography: Baloo 2 (400-800) for UI text and McLaren for modal headings;
  the brand wordmark uses Coptic Eyes Latin (`fonts/CopticEyesLatin-Regular.ttf`).
  All bundled locally. MedievalSharp (OFL, `fonts/MedievalSharp-latin.woff2`) is
  used for display headings/buttons inside the Dark Fantasy theme only.
- The header logo is the user-supplied traced rose figure in its hand-drawn
  square. It is vector and has no glow or shadow. Its rose-pink colour
  (`#ff5f8f`, border `rgba(255,95,143,.38)`) is intentionally not themed and
  stays the same in every theme.
- Two themes: Graphite and Dark Fantasy. Retired names (Midnight Blue, Plum,
  Light Parchment, Slate, Sage, plus the pre-1.0.7 names) fall back to Graphite
  on load.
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
- Fixed app shell: `#app` is a column containing a non-scrolling, unscaled `.app-header` (`.topbar`), then the scrollable `.app-scroll` (`#appContent`), then the `.statusbar` footer. The header is outside the zoomed `#appContent`, so the SIZE slider never scales it; the footer holds the selection status, Columns cycle button (`#columnCycleBtn`, Auto → One → Two → Auto, left of Compact, hidden on pages 2/3), Compact toggle (`#compactToggleBtn`), labels toggle on pages 2/3 and Size slider (`#uiScaleSlider`, 55–160%, step 1, 100 px wide; double-click resets to 100%). Legacy `uiColumns` settings are ignored; `uiScale`, `uiCompact`, `uiColumnMode` and `uiColumnLayout` persist in app settings.
- Slim shared header: no subtitle; 28 px logo, 28 px Settings button, 26×22 page tabs and 5 px vertical padding (~39 px tall). The wordmark uses bundled **Coptic Eyes Latin** (`fonts/CopticEyesLatin-Regular.ttf`) in sentence case, swapping via `CF_BRIDGE.setHeaderPage(n)`: `Control Freaky` on page 1 and `Freaky Controls` on pages 2/3 (`BRAND_WORDS` in `js/main.js`). `updateHeaderFit()` applies three states on `.topbar` — normal single line, `brand-stacked` (13 px, two lines, same header height), then `brand-hidden` (wordmark hidden, logo + tabs/Settings remain) — identically in roomy and compact.
- Responsive columns: `uiColumnLayout` (`auto` / `one` / `two`) controls the workspace. **One** forces single, **Two** forces double, **Auto** switches from effective workspace width after zoom (`scroll.clientWidth / zoom`, capped at the 920 px content max and minus 20 px padding). Both roomy and compact read the same `uiColumnMode` preset: roomy **early 680 / balanced 560 / later 420 px**; compact **early 430 / balanced 340 / later 260 px**. Scaling SIZE down makes effective width larger, so Auto can move a narrow panel into two columns; scaling up moves it back. Both modes use the same zoom (`(SIZE / 100) × 1.15`, so 100% renders 15% larger than the previous baseline); the old 1.7× compact-single zoom boost was removed so switching modes/columns never changes scale.
- Settings modal: compact 390 px layout with one **Theme** row (`#themeSelect` dropdown listing the themes, plus the 5-swatch `#themeSwatches` palette strip; changes apply live and persist as `theme`), a single-row Version + Check for Updates line, and a collapsed native `<details id="advancedSettings">` **Advanced** section containing one `Column switch` dropdown (`#columnModeSelect`: Earlier / Balanced / Later, no numbers or helper text). Changes update layout live and persist through host settings as `uiColumnMode`.
- Dark Fantasy theme (18 Dec 2026): `THEMES` in `js/main.js` now holds Graphite (unchanged palette, `id: "graphite"`) and Dark Fantasy (`id: "dark-fantasy"`: panel `#191818`, section `#252323`, control `#302d2c`, hover `#3d3a38`, border `#66605b`, text `#d3c6b8`, soft `#a39a91`, accent `#b3a391`, selected `#5a5048`, input `#121111`, track `#383433`, primary `#7d4640`, solver `#3f9f88`). `applyTheme()` writes the 13 palette variables (including `--solver`) to `:root`, sets `document.body[data-cf-theme]` to the theme id, updates the Settings dropdown/swatches, and no longer sets `document.body.style.background` inline (the base `html, body { background: var(--panel) }` rule plus the theme block handle it). The `body[data-cf-theme="dark-fantasy"]` block at the end of `css/styles.css` holds the theme-scoped look: neutral grey background texture, warm-grey header/frames, two-tone Coptic Eyes Latin wordmark (`#c8b7a6` + `#e0d8cf`), MedievalSharp display headings/buttons (`@font-face` + `--df-display`), retro-vibrant category colours (`--cat` overrides via `[style*="#…"] !important`: `#4a93c4` blue, `#d18a4c` orange, `#cf6f96` rose, `#c0504a` red, `#d4b35a` brass, `#a07fd6` violet), green-teal solver highlight, data-URI pixel corner ornaments on `.modal` plus header divider diamond, wine EXTRACT button, and grey-taupe outline frames. The `.logo` is deliberately untouched so it stays pink in every theme.
- SIZE range: slider and clamps now accept **55–160%** (`js/main.js` clamps in `applyUiLayout`, `effectiveWorkspaceWidth` and bootstrap load, plus `index.html` slider max); zoom formula is unchanged (`(SIZE / 100) × 1.15`), so 100% renders exactly as before and 160% renders 1.84× logical zoom. Slider widened from 82 px to 100 px for the larger range; at 520 px panel width the preview shows no horizontal overflow up to 160% and Auto columns reflow to one column.
- Panel balance (18 Dec 2026): panel 1 (Rigging) renders at **85% of the suite pages at the same SIZE value**. `PAGE1_ZOOM_FACTOR = 0.85` in `js/main.js`; `effectiveZoomForScale()` applies `uiZoomForScale(scale) × pageZoomFactor()` where pages 2/3 use 1 and page 1 (or a missing `data-cf-page`) uses 0.85 — so at SIZE 100% panel 1 zoom is `0.9775` and pages 2/3 stay `1.15`; at 160% panel 1 is `1.564` vs `1.84`. The shared SIZE slider, its 55–160% range and double-click reset are unchanged. `effectiveWorkspaceWidth()` uses the page-adjusted zoom, `applyUiLayout()` and `refreshResponsiveLayout()` re-apply it on layout/tab changes (`js/suite.js` `setPage()` already calls `CF_BRIDGE.refreshLayout()`), and header/footer/modals stay unscaled. Typography balance is scoped to `body[data-cf-page="1"] #appContent`: `.panel-title` is 12 px (14.5 px in Dark Fantasy) to match suite section headings, and `.text`/`.select` are 12 px for readable naming fields; drag labels/values/hints already land next to suite sizes after the 0.85 factor.
- Appearance visual-transform handles: `#appOffsetXDrag`, `#appOffsetYDrag` and `#appRotationDrag` carry `data-style="indicator"`. `bindDrag` renders a `.drag-indicator-layer` with a subtle `.drag-center` zero tick and a bold 3 px vertical `.drag-indicator` line instead of `.drag-fill`; `updateDragVisual()` positions the line by value percentage within an 8 px inset layer. Scale and the other fields keep the fill style; drag, keyboard, context-menu/double-click value editing and preview callbacks are unchanged.
- Palette swatches never wrap: `.color-row` is nowrap, `.swatch-strip` holds a horizontal `.swatch-row` plus 14 px `#swatchPrevBtn`/`#swatchNextBtn` arrows, with the eyedropper pinned outside the strip. Swatches use `flex:0 1 26px; min-width:22px` so they shrink gently before overflowing; `updateSwatchScroll()` shows arrows only when minimum content width exceeds the strip width, and `updateSwatchArrows()` enables/disables each end on scroll. Compact hides `.swatch-strip`; the swatch chip moves into the shape picker (see compact SHAPE card).
- Compact SHAPE card (shape-only, corner chips): the compact shape card is just the shape picker (`#shapePicker`); FILL / STROKE buttons and the large colour tile are gone. Two overlaid 32 px chips sit top-right inside the picker: `#modeChip` (left; circle in the selected colour via `--preview` on `#shapePicker` — solid disc = Fill, ring = Stroke; clicking calls `setMode` to toggle and `updateModeChip()` keeps the icon/tooltip in sync) and `#currentSwatchBtn` (right; eyedropper icon in theme text colour; `syncCompactSwatch()` moves it from `.color-row` into `#shapePicker` while compact and back before `.swatch-strip` when leaving compact). The picker preview is 72 px in both column modes. Two-column compact stretches the picker to fill the card (about 176 px tall at a 540 px panel) and trims the next chevron's hit area to a centred 44 px band clear of the chips. Single-column compact uses a 150 px minimum picker height (~161 px card) so the preview is no longer squashed; the two chips sit before the `>` chevron (colour `right: 32px`, mode `right: 70px`, chevron `right: 0`, 6 px gaps, no overlap). `#modeRow` and `.colors-panel` are hidden in compact; roomy keeps the preset grid, FILL / STROKE row, swatch strip, eyedropper and hex. `updateHex()` also writes the current hex into the chip tooltip.
- Anchored card at narrow widths: `.anchor-card` uses `width:100%; max-width:100%; height:auto; align-self:center` with `aspect-ratio:1/1` so it stays square inside its grid track instead of stretching/overflowing under the alignment buttons; `align-grid` tiles stay inside `.anchor-align`.
- Shape palette popover (`#shapePopover`): the inline collapsible grid was removed from compact. Inner chevrons (`#shapePrevBtn` / `#shapeNextBtn`) still cycle `PRESET_KEYS`. Pressing `#shapeCurrentBtn` opens an undimmed 4 × 3 palette under the cursor (10 px below, centred, clamped, flips if near the bottom). Press-drag-release selects the hovered tile on release; releasing outside cancels. A plain click leaves it open for click-select; click outside or Esc closes. Keyboard Enter/Space opens it under the tile. Roomy mode keeps its visible 12-tile grid.
- Quick colour popover (`#colorPopover`): in compact, pressing the eyedropper colour chip (`#currentSwatchBtn`, now inside the shape picker) opens a 3-column undimmed popover with the 8 palette colours, a dashed custom tile (eyedropper) and a RECENT section when recents exist. Same click / press-drag-release interaction as the shape palette. Palette picks apply without touching recents; recent picks restore and move the colour to the front; the custom tile closes the popover and opens the full COLOR modal.
- Compact CONTROLLER (both modes): single-column stack — W / H (link on the seam), Str / O, then stacked full-width MATCH and RESET. Compact NAMING stays one line; compact RIG is 4 × 2 with larger icons. Compact actions are stacked full-width `CREATE` / `EXTRACT` (roomy keeps full labels side by side). Short drag labels W/H/Str/O apply only in compact.
- Top-aligned modals: `#colorOverlay` (COLOR, roomy and compact) and `#themeOverlay` (SETTINGS) use `align-items: flex-start; padding-top: 48px` with adjusted max-height so they sit near the top like the panel content. Other modals stay centred.
- Borderless icon buttons: header settings and the Edit Appearance reset icon have transparent background/borders, hover fill and keyboard focus ring. The header shortcut `?` button, shortcut sheet modal and global C/E/I/F/M/? shortcuts were removed.
- A clean browser-preview copy of the current panel is regenerated at `docs/previews/compact-ui-mockup.html` (gitignored, local only).

## Build A - Suite pages (Utility / Animate)
- Header tabs `1 - 2 - 3` (js/suite.js) switch between the existing Rigging workspace and two fixed-grid script pages. Pages 2/3 hide the workspace/actions and Compact button but leave the compact/roomy state intact, so returning to page 1 restores whichever mode was active; they show only the footer status, a tile-labels toggle and SIZE (labels hidden -> labels display none, icons grow 24 -> 32 px, persisted as localStorage `cfHideLabels`; suite tiles use tighter padding with 24 px icons/10.5 px labels, and switch to horizontal icon-left/label-right tiles at viewport width 720 px). The header wordmark swaps to `FREAKY CONTROLS` on pages 2/3.
- Utility page: ANCHOR & ALIGN (Anchored 3x3 blended pad + alignment grid in 4x2: Align Left/Center H/Align Right/Center in Comp on top, Align Top/Center V/Align Bottom/New Null below; New Null averages the selected layers' anchors in comp space, creates a green-labelled null and parents selection with visual position preserved, or creates at comp center when nothing is selected), SHAPE (Butt/Projecting/Round Caps side by side with Shift = miter/bevel/round joins; Trim Paths and End Arrows SOON directly below; then Toggle Fill/Stroke, Shape↔Mask, Explode, Merge), PROJECT (Fit to Comp/W/H, Visual Parenting, Daisy Chain, Set Matte, Depth Camera, Precompose, Quick Renamer SOON, Create Folder Structure, Comp Packager, True Comp Duplicator active) and SYSTEM (Purge All Memory & Disk Cache; Dispatch SOON).
- Icons: New Null uses Lucide `square-dashed-plus`; Center in Comp uses a rounded square with centered crosshair; the duration tile uses the Motion Dock 5s arrow SVG with the 10s modifier SVG used for the Ctrl/Cmd preview.
- Animate page: SPRINGY (Overshoot, Bounce, Loop, Wiggle, Squash active — see Springy section below), CURVY (interactive preview graph with handles, five curve presets and localStorage curve library; engine later), TIMING (6 scripts), KEYS & EASE (Keymaster x4 SOON; Fade In'N'Out, Copy/Paste Ease, Paste Values, Remove Expressions) and SPECIAL EFFECTS (Smoke, String, Sweat).
- Modifier previews: holding Shift/Alt/Ctrl/Cmd swaps eligible suite tiles to the alternate icon + label with a small key badge (caps joins, fill/stroke swap, Mask → Shape, unparent, set/remove matte, precomp padding/decomp, include precomps, +10s, fade markers). Shape↔Mask routes Ctrl/Cmd to the Mask to Shapes Pro payload; +5s routes Ctrl/Cmd to +10s. Shape→Mask (`ShapeToMask_Group.jsx` payload) walks selected shape groups/Contents recursively and converts path groups plus parametric rectangles, ellipses and polystars without requiring an inner path row selection.
- Host: `tools/suite-data.json` holds the approved script/menu payloads extracted from the user's AEbar data; `tools/suite-host.js` adds `cfSuiteRun` (eval with `#target` stripped, alert capture, human-friendly thrown errors + suppressed success alerts), `cfAnchorPoint` (2D anchor reposition maps the new anchor through the current transform chain and writes the layer Position directly in parent space so artwork stays fixed without depending on `sourcePointToComp` refresh timing; 3D falls back to probe correction), `cfNewNull` (green null at averaged comp-space anchor or comp center; sets the null at that comp point, parents the null to the selected layers' shared parent (P → Null → layer), then parents each selected layer to the null using AE's `parent` attribute, which counterbalances transform offsets so neither the null nor layers jump visually; supports 2D and 3D and mixed-parent selections), and `cfButthead` (stroke cap click / stroke join Shift). `tools/build-host.js` injects suite data + host before host-api; `tools/host-api.js` exposes `suiteRun`, `anchorPoint`, `butthead`, `newNull`. Panel exposes `window.CF_BRIDGE` (callHost/toast/showMessage/getMods) for js/suite.js; browser preview falls back to mockHost.
- Messaging: successful suite actions are silent (no alert or success toast). Failures open the panel message modal with the friendly message, and technical lines (original error/line/file) live inside a collapsed "Technical details" disclosure. Toast is a non-blocking top-center pill (`pointer-events:none`, auto-hides after 2.4s) so footer controls are never blocked.
- Runtime caveat: some imported scripts create ScriptUI palettes/dialogs or rely on their own persistence; these need AE dev testing and per-script fixes if they misbehave under the CF host. Comp Packager (Picky Packer) still opens its own JSX dialog; its dialog is simple enough to rebuild as a panel HTML modal in a later build if desired.

## Springy (Animate page)
- Five active tiles replace the old SOON placeholders: Overshoot, Bounce, Loop, Wiggle and Squash. Clicking a tile first calls `springyInspect`; selection/validation failures open the panel message modal and never open the parameter modal.
- Selection rules: one selected Timeline property per click; no selection, multiple selected properties, locked layers, non-numeric/color properties, Springy control properties and properties that cannot take an expression are rejected. Overshoot/Bounce/Loop require at least two keyframes; Wiggle needs none; Squash requires the layer's Scale property and Position with two or more keyframes or an expression.
- Parameter modal (`#springyOverlay`, `js/springy.js`): compact target line `Property · LayerName`, grouped numeric filled drag fields (drag, keyboard, right-click/double-click edit), dropdowns for choices and checkboxes for toggles. Starting values are the schema defaults:
  - Overshoot: Bounce 0–100% (50), Settle 0–100% (50), Speed 0.5–8 Hz (2.5, step 0.1)
  - Bounce: Height 0–95% (60), Gravity 1–100 (50)
  - Loop: Mode Cycle / Ping-pong / Offset / Continue (Cycle), Loop In off
  - Wiggle: Amount 0–500 (30), Speed 0–20/s (2, step 0.1), Loop 0–20 s (0 = Off), Axis Both / X / Y, Jagged off
  - Squash: Strength 0–100% (50), Direction Follow / Vertical (Follow)
- Apply/Cancel modal actions; while the host works, Apply shows `APPLYING…` and modal controls are disabled. Success is silent and closes the modal. Cancel, ×, Escape and backdrop close without changing the property (Escape inside a drag-field edit only cancels the edit).
- If the selected property already has a Springy or other expression, the modal still opens and shows the helper `This property already has an existing control.` On Apply a themed Override/Cancel prompt appears (`#springyOverrideOverlay`); Cancel returns to the parameter modal with values intact, Override replaces the old Springy control/expression (or external expression, keeping unrelated effects) and applies the new settings.
- Host (`tools/springy-host.js`): `springyInspect` returns `{ target, existing }`; `springyApply` returns `{ summary }`, `{ needsOverride: true, existing }` unless `override: true`, or an alert error. Each tool owns a pseudo-effect preset in `pseudo-effects/` with matchNames `Pseudo/CFSpringyOvershoot`, `Pseudo/CFSpringyBounce`, `Pseudo/CFSpringyLoop`, `Pseudo/CFSpringyWiggle`, `Pseudo/CFSpringySquash`. Presets add grouped Effect Controls named `Springy - Overshoot`, etc., via `layer.applyPreset(new File(...))`; the panel sends the extension root through `CF_BRIDGE.getExtensionPath()` (`CSInterface.getSystemPath(SystemPath.EXTENSION)`) in the `springyApply` payload, and `cfSpringyPresetFile` normalizes `file://` URLs/native Windows paths (with `$.fileName` as fallback). Layer/property selection is captured and restored around the apply. Expressions begin with `// CF Springy <tool>` and read the pseudo-effect controls, e.g. `effect("Springy - Overshoot")("Bounce")`. Reusing the same tool updates the existing effect; switching tools prunes the old Springy effect only when no other property on the layer still uses it. Failed applies roll back the expression, newly added effect and any modified control values.
- `tools/build-springy-presets.js` regenerates the five `.ffx` files from its internal writer (self-test against the Motion Dock reference presets is optional via `MOTION_FUN_DATA=... node tools/build-springy-presets.js --self-test`). `npm run build` and `npm run test` include `build:presets`; packaging/install lists include `pseudo-effects/` and `js/springy.js`.
- Modal layout (post-handoff polish): `#springyTarget` is a quiet context header — `#springyTargetProp` shows the property name and `#springyTargetLayer` shows the layer name with a bottom divider (no field-box styling). Choice controls (`Mode`, `Axis`, `Direction`) render as a full-width segmented control (labelled radiogroup above, hidden native radio inputs for keyboard/screen-reader support); boolean controls (`Loop In`, `Jagged`) render as themed toggle switches. All use theme CSS variables and share the 30 px control rhythm of the drag fields.
- Removal: `springyRemove` clears the selected property's expression only when it starts with `// CF Springy <tool>` and removes that tool's `Springy - <Tool>` pseudo-effect when no other property on the layer still references it, inside one `Remove Springy` undo group. It does not apply the tool's key/Scale validation rules, so removal works even after keys change. UI: **Alt+click** any Springy tile (modifier preview swaps the tile to `Remove Springy` with an Alt/⌥ badge and trash icon) or press the `REMOVE` link in the Springy modal when `existing.kind === "springy"`. Success shows the brief `Springy removed` toast; non-Springy expressions are refused with a message modal and never touched.
- Browser preview mock keeps per-tool Springy state so the existing-control helper and Override flow can be exercised without After Effects; `springyRemove` mock clears the active mock control.
- Live verification: user-confirmed working in After Effects on macOS (Springy applied, Effect Controls shown and expression playback worked). Windows After Effects smoke verification of the base handoff happened on 18 Dec 2026; the Springy modal polish and removal flow still need a live Windows AE pass.

## 1.2.0 release
Release preparation for v1.2.0 from `main`; changelog in `RELEASE_NOTES.md`. Minimum host is After Effects 2025 / CEP 12; users on AE 2020–2024 remain on 1.1.4. Git tag `v1.2.0` and GitHub Actions are the authority for signed ZXP assets and GitHub Pages update metadata.

## 1.3.0 release
Release preparation for v1.3.0 from `main` (local commits; `origin/main` remains at v1.2.0 until publish). Changelog in `RELEASE_NOTES.md`: suite pages (Utility / Animate), Springy tools with parameter modals and Alt+click/REMOVE removal, Dark Fantasy theme + Settings Theme dropdown, sentence-case wordmark, SIZE 55–160%, panel 1 at 85% with typography balance, and the compact shape-only card with corner chips. Minimum host remains After Effects 2025 / CEP 12 (AE 2026 and 2027 are the validation targets). User-confirmed on Windows After Effects Dev 18 Dec 2026; final macOS dev pass pending before `npm run release -- 1.3.0`.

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
