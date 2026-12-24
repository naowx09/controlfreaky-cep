# Control Freaky

Control Freaky is an After Effects panel for IK/FK and puppet rigging.

It keeps the original Control Freaky rigging engine in a clean HTML panel, so you can create controllers, build IK/FK rigs and adjust appearance without leaving After Effects.

## What it does

- **Controllers** — turn selected artwork into a rig controller with your chosen shape, fill, stroke, colour, opacity and naming.
- **IK/FK rigging** — build IK/FK rigs from presets, choose the end control, and work in IK or FK mode from the panel.
- **RIG tools** — create controllers, build rigs and extract controls from existing artwork.
- **Appearance editing** — adjust shapes, fill, stroke, colours, controller width, height, stroke and opacity; match or replace shapes on existing artwork.
- **Tool hints and modifiers** — hover a tool for a quick hint, and hold Shift, Alt or Ctrl for alternate actions.
- **Suite pages** — tabs `1 · 2 · 3` in the header switch between Rigging, Utility and Animate. Utility hosts Anchor & Align (two equal-width 170 px-tall pads filling the section: 3×3 anchor pad with dots → AE-style anchor-point glyph on hover/focus; align pad with blue guide line(s) + box — a flat blue d20 in Dark Fantasy; below them two equal blue buttons: **Fit** = Fit to Comp by default, Shift = Fit Width, Ctrl/Cmd = Fit Height, plus **New Null** parenting the selection at its anchor center), Shape (stroke caps/joins, fill/stroke toggle, Shape↔Mask — Ctrl/Cmd converts masks back to shapes — Explode/Merge), Project (Visual Parenting — Alt unparents - Chain Layers, Track Matte — Shift sets matte, Alt removes mattes — Depth Camera, Precompose — Shift adds padding, Alt decomp — Quick Renamer planned, Create Folder Structure, Comp Packager, True Comp Duplicator) and System scripts; Animate hosts Springy (Overshoot, Bounce, Loop, Wiggle, Squash — each opens parameter controls and adds a grouped Springy pseudo-effect plus expression; Alt+click a Springy tool, or use REMOVE in its modal, to remove it again), Curvy (one unified 520 × 260 node/Bezier editor for Simple and Multi curves: tabs 1 Simple presets (5: Linear, Ease, Ease In, Ease Out, Ease In-Out), 2 Multi presets (7: Anticipation, Overshoot, Back, Bounce, Elastic, Sharp Bounce, Heavy Bounce) and 3 Saved (both kinds); bordered 0…1 grid box that fills the height by default and auto-scales continuously to show overshoot; Kease-style graph gestures: drag nodes/handles (paired by default), Alt/Cmd+drag independent handle, Alt/Cmd+click pulls out collapsed handles, Shift+drag magnetic axis guide, Ctrl/Option+click splits the curve at the pointer or cuts a node, double-click empty resets to Ease In-Out, endpoints keep visible handles; Undo/Redo, Copy from selected keyframes (one property, whole span including interior keys, all property types attempted with warnings), Eye preview cycling ball glide 0→10, pendulum ping-pong (muted return) and centre scaling (press-and-hold Eye for a quick peek, release returns to graph), Library toggle, heart save to unified library with legacy migration, A auto-apply, Apply routing by curve type — Simple sections with Shift/Ctrl-Cmd/Alt, Multi replaces keys between anchors and ignores modifiers). KEYS & EASE is green and sits before TIMING as a 4 + 4 grid of 8 tiles (Copy Ease, Paste Ease, To Playhead, Clone, Reverse Keys, Stretch Keys, Fade In'N'Out, Remove Expressions; Paste Ease folds Paste Values behind Ctrl/Cmd with icon/label swap), Timing, Keys & Ease and Special effects scripts. Both suite headers are removed to save vertical space; pages 2/3 use a fixed icon grid that switches to icon-left/label-right on wide panels, a footer labels toggle, the shared SIZE slider, refined Lucide-style icons (caps/joins, animated Shape↔Mask, Explode/Merge, Toggle Fill/Stroke, Precompose, Comp Packager and Create Folder Structure), section-line hints with boxed key chips instead of floating tooltips over buttons (Shift/Alt/Ctrl-Cmd hints swap in place while held), and shared page-height equalisation: per-layout/per-page zoom tables, Panel 1 internal block growth, and capped gap growth with the remainder added to section padding.
- **Header & logos** — the Control Freaky logo now stands alone without the rounded square frame at 32 px; pages 2/3 swap in the normalized single-colour pink hand logo at matching height. The header stays 38 px tall, and the sentence-case wordmark animates between `Control Freaky` and `Freaky Controls` on tab switches. Suite tiles/presets show section-line hints with accent key chips; Panel 1 workspace controls and CREATE/EXTRACT have no floating tooltips. On Panel 1, hover/focus on MATCH/RESET, the NAMING fields or RIG tools swaps the panel title to a matching helper line, and hovering any of the five panel titles shows what that section does; helper text is scaled for Panel 1's 85% zoom so it matches the suite pages' on-screen size (RIG roomy helper line and NAMING helper text removed; compact RIG keeps its helper line below).
- **Layout controls** — a fixed footer holds the Compact layout toggle, an Auto / Manual size toggle (sliders icon) and, only in Manual mode, a 72-130% SIZE slider (double-click the slider or readout resets manual scale to 100%). Default is Auto-fit: the panel measures its scroll area and solves a common scale inside 72-130% so the tallest page fills the available height without scrolling; below 72% it stops shrinking and scrolls normally, above 130% it stops growing and leaves clean spare space. Click the footer toggle to reveal the SIZE slider initialized to the current fit percentage (no jump); click again to hide it and resume auto-fit. Defaults are the vertical (<720 px) zoom table (Panel 1 0.870 / Panel 2 1.104 / Panel 3 1.0235 at 100%) and the wide (>=720 px) table (1.007 / 1.2535 / 0.989); Panel 1 is always single-column. Panel 1 panels grow internally and shorter suite pages cap gap growth then spread spare height into section padding so content ends level. Compact matches Roomy natural height with taller shape card, rows and buttons at unchanged zoom and font sizes. Palette swatches stay on one row: shrink then scroll with arrows when needed, eyedropper pinned at right. The slim fixed header sits outside the zoomed content; uses Coptic Eyes Latin Control Freaky on page 1 and Freaky Controls on pages 2/3; stacks to two small lines before hiding at very narrow widths. Compact keeps the same header and remembers its state when switching tabs.
- **Comp Packager & Legacy AEP copy** — Comp Packager packages selected compositions into a clean `01 Project` / `02 Assets` / `03 Documents` / `04 Output` / `05 Bin` folder tree with optional footage, proxy and font collection. Layered PSD/PSB/AI/PDF stills keep their layer bindings when relinked (no flattening), including renamed layer items. The options card includes a **Legacy AEP copy** dropdown (`Off` or the previous AE versions offered by the running AE) that invokes After Effects' own **Save a Copy As** once during export to include an older-version project alongside the current-version AEP in `01 Project`.
- **Settings menu, Appearance & smooth resize** - the header sliders button opens a compact dropdown with **Appearance…**, **Compact mode**, **Show labels**, **Show size slider**, **Hide footer** and **Check for Updates…**; every row carries a small line icon (palette, collapse, label T, sliders, docked panel, refresh arrows) and the menu is narrower (208 px min). Checkbox rows keep the menu open while switching; **Show size slider** is disabled while **Hide footer** is on. **Appearance…** opens a dedicated theme-only dialog. **Hide footer** removes the footer and lets auto-fit reclaim the space. Compact mode is linked across all three pages, keeps the Compact button in the footer on pages 2/3, hides their section titles and hover helper lines, and adjusts scale/height immediately in both directions. In compact Panel 1 the Shapes picker is shorter (190 px base) with a larger 112 px shape preview, drag fields use full **Width / Height / Stroke / Opacity** names, and MATCH / RESET / CREATE / EXTRACT share the same button height. Dragging the AE panel edge updates the zoom provisionally at once (no page measurements during the drag) and settles the exact auto-fit about 150 ms after release.
- **Variant right-click menus** - right-click any modifier-aware suite tile or panel control (MATCH, RESET, CREATE/EXTRACT, 8 RIG tools) to pick its base or modifier version immediately, with icons and modifier key labels; a subtle three-dot cue in the section accent appears on hover/focus and hides while a modifier preview is active. Planned tiles and the Curvy graph keep their existing behaviour.
- **RIG button labels, Panel 1 T toggle & balanced spacing** - all eight RIG buttons carry title-case labels under their icons (to the right of the icon in wide panels), swap labels while Shift/Alt/Ctrl is held, and use mode-aware IK/FK wording (`Work in IK` → `IK Mode` / `Switch to IK`; `Work in FK` → `FK Mode` / `Switch to FK`) with descriptive helpers on hover; destructive Alt labels stay white with a red border/badge. The footer `T` labels toggle is visible on Panel 1 and shares its hidden state across every tab (RIG labels on page 1, tile labels on pages 2/3) with contextual tooltips. RIG buttons use the themed accent focus ring, FILL/STROKE and MATCH/RESET are taller (38 px), section headings stay centred with equalisation height shared between heading bands, panel/section bottoms and gaps, and toggling the Curvy library re-solves the auto-fit height immediately.
- **Inline SVG RIG icons, static RIG context menus, native Chain Layers & unified Unparent** - all eight Page 1 RIG buttons render 24x24 inline SVGs (29 px, stroke 2, round caps/joins, `currentColor`) with springy one-shot hover animations, hover-only IK/FK loops, a Replace Shapes card-swap loop and a Duplicate Limb split replay; right-click RIG menus show the same icons statically. Parenting and Panel 2's Visual Parenting tile share the native parent action; Alt on both panels shows an animated knife icon labelled **Unparent**. Panel 2's Daisy Chain tile is renamed **Chain Layers** and shares a native chain engine with Panel 1 Shift+Parenting. Path-point and puppet-pin runs open a Chain Layers modal with a remembered **Use nulls** checkbox (checked by default): unchecked creates real controllers using the current Panel 1 controller style, while layer mode stays direct. Puppet-pin mode also shows a numbered SVG pin map (matching comp positions, live with order/reverse) inside the modal. Path points and puppet pins create null or Panel 1 controller helpers with expressions and tangent controls, with no JavaScript-expression-engine or file-write preference needed.
- **Unparent knife stab + goo drip** - when Alt shows **Unparent** (Page 1 Parenting button or Panel 2 Visual Parenting tile), hover/focus plays a straight top-right → bottom-left stab with no chop rotation. A connected goo splatter is clipped smoothly inside the knife blade while a chunky goo drip stretches out/falls, then fades back to the plain knife (~1.24 s total). The goo is solid white on Page 1 and follows the tile colour (pink) on Panel 2. Static context menus stay plain knife; reduced-motion disables it.
- **Two themes** - choose from the **Theme** dropdown in the **Appearance** dialog (with a live palette strip): **Graphite** (the original soft dark panel) and **Durge** (formerly Dark Urge / Dark Fantasy: subtle deep leather texture, double gradient-gold frames, four filigree content corners, ornamental spear-diamond heading dividers, brighter distinct category colours and BG3-inspired sharp-pointed buttons). The pink logo stays the same in every theme; older saved theme names (including Dark Urge and Dark Fantasy) migrate automatically.
- **In-panel updates** - a compact banner lets you know when a newer version is available; **Check for Updates…** in the Settings menu shows progress and up-to-date toasts, or opens the banner / error message. **Download update** downloads the signed ZXP and its `.sha256` file, verifies SHA-256 before saving to Downloads (temp fallback), and opens an **Update Ready** modal with **Show in Folder**, **Release Page** and **Open Installer**; **Install update** reopens the modal without downloading again. The header shows the visible version badge (for example `v1.4.0`, with the full version on hover). Deleted or moved downloads are caught before any launch and show **Update Failed** with a **Try Again** action.

## Install

1. Quit After Effects.
2. Install [ZXP Installer](https://aescripts.com/learn/zxp-installer/) from aescripts.
3. Download the signed package from the [latest release](https://github.com/naowx09/controlfreaky-cep/releases/latest):
   - **`ControlFreaky_CEP.zxp`** — one platform-neutral package for both Windows and macOS.
4. Drag the downloaded `.zxp` file into ZXP Installer to install it.
5. Open After Effects, then choose **Window → Extensions → Control Freaky**.

If the extension doesn't appear straight away, restart After Effects.

## Quick start

1. Open the composition with the layers you want to rig or control.
2. Open **Window → Extensions → Control Freaky**.
3. Select your artwork and choose **CREATE CONTROLLERS** to add a controller.
4. Choose **CREATE RIG** to build an IK/FK rig from a preset, or use the RIG tools to extract or adjust controls.
5. Use **EDIT APPEARANCE** and the shape, fill, stroke and colour controls to restyle artwork.
6. Open **Settings** (header sliders button) for Appearance, Compact mode, labels, footer and updates.

## Requirements

- After Effects 2025 or newer (AEFT 25.0+, CEP/CSXS 12+); validated on After Effects 2026 and 2027
- Windows or macOS (signed package for each platform)
- No extra runtime or package installation is required

## Updates

Control Freaky checks for updates when the panel opens. If a newer version is available, a compact banner shows **Download update** and **Dismiss**. **Download update** lists the release, downloads the signed ZXP for your platform plus its SHA-256 checksum, verifies the download before saving, and opens an **Update Ready** modal:

- **Open Installer** launches the saved ZXP, then fully quit and reopen After Effects to finish updating.
- **Show in Folder** reveals the saved file in Downloads.
- **Release Page** opens the GitHub release in your browser.

The panel never installs or restarts After Effects silently. If the download fails verification or the saved file is deleted or moved, the panel shows **Update Failed** with **Try Again**, **Close** and **Release Page**. Updating from 1.3.0 to 1.4.0 is a one-time manual install; later releases can use the in-panel updater.

Older releases remain available on the [Releases page](https://github.com/naowx09/controlfreaky-cep/releases) for rollback.

## Credits

- **Fonts:** Baloo 2, McLaren and MedievalSharp, all under the SIL Open Font License. Their license files are in `fonts/`.

## Development

The panel is a CEP extension built with plain HTML, CSS and JavaScript. The rigging engine lives in `source/ControlFreaky.jsx`; the panel UI is in `index.html`, `css/` and `js/` (including `js/update-bridge.js` for the Node HTTPS download, SHA-256 verification, save and launch helpers).

- `npm run build` — stamp version, regenerate Springy presets, rebuild host/config/previews and stage the production extension in `dist/`
- `npm run test` — build and install **Control Freaky Dev** for local testing
- `docs/HANDOVER.md` — engine and host bridge notes
- `docs/TEST_MATRIX.md` — test matrix
- `docs/WORKFLOW_HANDOVER.md` — split workstation workflow
- `docs/MAINTENANCE_AND_RELEASE_CYCLE.md` — maintenance and release cycle

Releases are built and signed by GitHub Actions on `v*` tags. Local development uses the separate **Control Freaky Dev** extension, so it can coexist with the signed production panel.

For version history, see [Releases](https://github.com/naowx09/controlfreaky-cep/releases).

MIT License. See [LICENSE](LICENSE).
