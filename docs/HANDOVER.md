# CONTROL FREAKY CEP - Handover

## Summary

CONTROL FREAKY 1.0.9 is an After Effects CEP panel that preserves the original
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
- Manual workflow matrix: see `TEST_MATRIX.md`.

## Distribution and signing

This development builder installs with integrity checks and enables
PlayerDebugMode. For internal distribution:

1. Complete the runtime test matrix.
2. Zip the installed extension folder.
3. Sign the ZIP with your Adobe certificate and `ZXPSignCmd` if required.
4. Keep the unsigned development builder for local rebuilds.
5. Change `ExtensionBundleVersion` and `BuildVersion` for each release.

## Rebuild

The builder file is self-contained. To change source, edit the project folder
and regenerate `ControlFreaky_CEP_WindowsBuilder.txt` with
`tools/build-windows-builder.js`. The generator rebuilds the checksum
inventory and embeds every file as base64.

After changing `icons/replace_light.png` or `replace_dark.png`, run
`node tools/build-paint-icons.js` to regenerate the embedded tint masks.
The builder embeds everything under `fonts/`; keep the font licenses there.
