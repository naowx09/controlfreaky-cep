# Control Freaky

Control Freaky is an After Effects panel for IK/FK and puppet rigging.

It keeps the original Control Freaky rigging engine in a clean HTML panel, so you can create controllers, build IK/FK rigs and adjust appearance without leaving After Effects.

## What it does

- **Controllers** — turn selected artwork into a rig controller with your chosen shape, fill, stroke, colour, opacity and naming.
- **IK/FK rigging** — build IK/FK rigs from presets, choose the end control, and work in IK or FK mode from the panel.
- **RIG tools** — create controllers, build rigs and extract controls from existing artwork.
- **Appearance editing** — adjust shapes, fill, stroke, colours, controller width, height, stroke and opacity; match or replace shapes on existing artwork.
- **Tool hints and modifiers** — hover a tool for a quick hint, and hold Shift, Alt or Ctrl for alternate actions.
- **Suite pages** — tabs `1 · 2 · 3` in the header switch between Rigging, Utility and Animate. Utility hosts Anchor & Align (9-point anchored grid + layer alignment + New Null that parents selection at its anchor center), Shape (stroke caps/joins, fill/stroke and Shape↔Mask conversion — Ctrl/Cmd converts masks back to shapes — Explode/Merge), Project (including True Comp Duplicator; Quick Renamer planned) and System scripts; Animate hosts Springy (Overshoot, Bounce, Loop, Wiggle, Squash — each opens parameter controls and adds a grouped Springy pseudo-effect plus expression; Alt+click a Springy tool, or use REMOVE in its modal, to remove it again), Timing, Keys & Ease and Special effects scripts, plus an interactive Curvy curve preview. Pages 2/3 use a fixed icon grid that switches to icon-left/label-right on wide panels, a footer labels toggle, and the shared SIZE slider.
- **Layout controls** — a fixed footer holds the Compact layout toggle and a 55–160% Size slider (double-click the slider or readout to reset to 100%). Columns are automatic: the workspace uses two columns when its effective width (after SIZE zoom) is wide enough and stacks to one column when narrow, in both roomy and compact modes. 100% SIZE renders 15% larger than the previous baseline, and panel 1 (Rigging) renders at 85% of the suite pages at the same SIZE value, with panel 1 headings and naming fields bumped slightly so typography stays matched across all three tabs. A collapsed **Advanced** section in Settings offers Earlier / Balanced / Later for when Panel 1 switches to one column (applies to both roomy and compact). A **Columns** button beside Compact cycles Auto → One column → Two columns → Auto; manual One/Two override responsive switching. Palette swatches stay on one row: they shrink gently and then scroll horizontally with arrows only when needed, with the customized-colour eyedropper pinned at the right. The slim fixed header sits outside the zoomed content (so SIZE never scales it), uses Coptic Eyes Latin `Control Freaky` on page 1 and `Freaky Controls` on pages 2/3, and stacks to two small lines before hiding only at very narrow widths. Compact keeps the same header and remembers its state when switching tabs; it changes only the control layout: shape-only picker card with overlaid mode and eyedropper chips (the mode chip toggles Fill/Stroke in the current colour; the eyedropper chip opens the quick swatch popover; single-column grows the picker to 150 px with a 72 px preview), compact controller fields with W/H/Str/O labels and MATCH/RESET, one-line naming, 4×2 RIG grid and stacked CREATE / EXTRACT buttons.
- **Two themes** — choose from the **Theme** dropdown in Settings (with a live palette strip): **Graphite** (the original soft dark panel) and **Dark Fantasy** (neutral deep-grey overhaul with warm-grey text, MedievalSharp display headings, double frames, ornate modal corners, retro-vibrant category colours and a two-tone sentence-case wordmark). The pink logo stays the same in every theme; older saved theme names fall back to Graphite.
- **In-panel updates** — a compact banner lets you know when a newer version is available.

## Install

1. Quit After Effects.
2. Install [ZXP Installer](https://aescripts.com/learn/zxp-installer/) from aescripts.
3. Download the signed package for your platform from the [latest release](https://github.com/naowx09/controlfreaky-cep/releases/latest):
   - **Windows:** `ControlFreaky_CEP-Windows.zxp`
   - **macOS:** `ControlFreaky_CEP-macOS.zxp`
4. Drag the downloaded `.zxp` file into ZXP Installer to install it.
5. Open After Effects, then choose **Window → Extensions → Control Freaky**.

If the extension doesn't appear straight away, restart After Effects.

## Quick start

1. Open the composition with the layers you want to rig or control.
2. Open **Window → Extensions → Control Freaky**.
3. Select your artwork and choose **CREATE CONTROLLERS** to add a controller.
4. Choose **CREATE RIG** to build an IK/FK rig from a preset, or use the RIG tools to extract or adjust controls.
5. Use **EDIT APPEARANCE** and the shape, fill, stroke and colour controls to restyle artwork.
6. Open **Settings** to switch themes or check for updates.

## Requirements

- After Effects 2025 or newer (AEFT 25.0+, CEP/CSXS 12+); validated on After Effects 2026 and 2027
- Windows or macOS (signed package for each platform)
- No extra runtime or package installation is required

## Updates

Control Freaky checks for updates when the panel opens. If a newer version is available, a compact banner shows **Download** and **Later**. **Download** opens the GitHub release page; install the new ZXP with ZXP Installer, then restart After Effects.

Older releases remain available on the [Releases page](https://github.com/naowx09/controlfreaky-cep/releases) for rollback.

## Credits

- **Fonts:** Baloo 2, McLaren and MedievalSharp, all under the SIL Open Font License. Their license files are in `fonts/`.

## Development

The panel is a CEP extension built with plain HTML, CSS and JavaScript. The rigging engine lives in `source/ControlFreaky.jsx`; the panel UI is in `index.html`, `css/` and `js/`.

- `npm run build` — stamp version, regenerate Springy presets, rebuild host/config/previews and stage the production extension in `dist/`
- `npm run test` — build and install **Control Freaky Dev** for local testing
- `docs/HANDOVER.md` — engine and host bridge notes
- `docs/TEST_MATRIX.md` — test matrix
- `docs/WORKFLOW_HANDOVER.md` — split workstation workflow
- `docs/MAINTENANCE_AND_RELEASE_CYCLE.md` — maintenance and release cycle

Releases are built and signed by GitHub Actions on `v*` tags. Local development uses the separate **Control Freaky Dev** extension, so it can coexist with the signed production panel.

For version history, see [Releases](https://github.com/naowx09/controlfreaky-cep/releases).

MIT License. See [LICENSE](LICENSE).
