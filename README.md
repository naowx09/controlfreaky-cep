# Control Freaky

Control Freaky is an After Effects panel for IK/FK and puppet rigging.

It keeps the original Control Freaky rigging engine in a clean HTML panel, so you can create controllers, build IK/FK rigs and adjust appearance without leaving After Effects.

## What it does

- **Controllers** — turn selected artwork into a rig controller with your chosen shape, fill, stroke, colour, opacity and naming.
- **IK/FK rigging** — build IK/FK rigs from presets, choose the end control, and work in IK or FK mode from the panel.
- **RIG tools** — create controllers, build rigs and extract controls from existing artwork.
- **Appearance editing** — adjust shapes, fill, stroke, colours, controller width, height, stroke and opacity; match or replace shapes on existing artwork.
- **Tool hints and modifiers** — hover a tool for a quick hint, and hold Shift, Alt or Ctrl for alternate actions.
- **Layout controls** — a fixed footer holds a 2/1 column switch, a Compact layout toggle and a 55–100% Size slider (double-click the slider or readout to reset to 100%). Compact mode swaps the shape grid for a chevron picker whose icon opens a floating shape palette (click or press-drag-release to choose), turns COLORS into a clickable colour tile with a quick swatch popover, stacks the controller fields with W/H/Str/O labels and MATCH/RESET, keeps naming on one line, lays the eight RIG tools in a 4×2 grid and turns the main actions into stacked CREATE / EXTRACT buttons. Compact single-column renders larger so its height lines up with roomy.
- **Six soft themes** — Graphite, Midnight Blue, Plum, Light Parchment, Slate and Sage.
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

- **Fonts:** Baloo 2 and McLaren, both under the SIL Open Font License. Their license files are in `fonts/`.

## Development

The panel is a CEP extension built with plain HTML, CSS and JavaScript. The rigging engine lives in `source/ControlFreaky.jsx`; the panel UI is in `index.html`, `css/` and `js/`.

- `npm run build` — stamp version, rebuild host/config/previews and stage the production extension in `dist/`
- `npm run test` — build and install **Control Freaky Dev** for local testing
- `docs/HANDOVER.md` — engine and host bridge notes
- `docs/TEST_MATRIX.md` — test matrix
- `docs/WORKFLOW_HANDOVER.md` — split workstation workflow
- `docs/MAINTENANCE_AND_RELEASE_CYCLE.md` — maintenance and release cycle

Releases are built and signed by GitHub Actions on `v*` tags. Local development uses the separate **Control Freaky Dev** extension, so it can coexist with the signed production panel.

For version history, see [Releases](https://github.com/naowx09/controlfreaky-cep/releases).

MIT License. See [LICENSE](LICENSE).
