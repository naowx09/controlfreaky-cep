# Control Freaky 1.2.0

**After Effects 2025 or newer (AEFT 25.0+, CEP/CSXS 12) · Windows & macOS**

## Requirements change

- The minimum supported host is now **After Effects 2025 (CEP 12 / Chromium 99)**. This build is validated on After Effects 2026 and 2027. Users on After Effects 2020–2024 should stay on 1.1.4.

## New

- **Fixed footer layout controls** — a pinned status bar now holds a 2/1 column switch, a Compact layout toggle and a Size slider (55–100%, continuous 1% steps; double-click the slider or readout to reset to 100%). All three persist between sessions.
- **Roomy layout reflow** — independent column stacks remove row gaps; single-column order stays SHAPE → CONTROLLER → COLORS → NAMING → RIG.
- **Compact layout** — shape picker tile with inner chevrons and an enlarged preview icon; clicking the icon opens a floating shape palette (click or press-drag-release to choose, Esc/outside to close); COLORS becomes a full-card colour tile with a quick swatch popover (palette + custom tile + recent colours); CONTROLLER stacks W/H/Str/O with MATCH/RESET; NAMING stays one line; RIG becomes a 4×2 toolbar with larger icons; actions become stacked full-width CREATE / EXTRACT buttons. Compact two-column sits at roughly 90% of roomy height, while compact single-column renders larger so its height matches roomy single-column at every Size value.
- **In-panel COLOR modal** — replaces the native colour dialog with a saturation/value field, hue slider, editable 3- or 6-digit hex, Copy, swatches, recent colours and live preview. COLOR and SETTINGS modals now align near the top of the panel.
- **Preset memory** — each shape remembers its Width, Height and link state; Rounded Rect defaults to 100 × 60 unlinked.
- **Borderless header icons** — header settings and the Edit Appearance reset icon are plain icons with a hover fill and keyboard focus ring.

## Improvements

- Dev installer now lists **Control Freaky Dev** separately from production.
- Development builds and `npm run test` stamp the version from `package.json` / the tag, so dev panels no longer report a stale version or show a false update banner.
- Settings saves are queued so rapid changes are never dropped.
- Host operations show a busy state: panel controls dim, the status bar shows a spinner, and status/key polling pauses while the panel is hidden.
- Edit Appearance keeps live preview; after Apply, one Ctrl/Cmd+Z returns the controller to how it looked before the editor opened.
- Modal focus moves into the dialog, Tab/Shift+Tab are trapped, and toast/update status expose accessible live regions.
- Update-banner testing uses a separate development channel, so production `updates.json` is never replaced by test data.
- Removed the shortcuts sheet, header `?` button and global keyboard hotkeys to reduce tool overload; drag-field/hue keyboard support and modifier clicks remain.

## Validation

- After Effects development build: manual validation PASS for compact/roomy layouts, shape palette, quick colour popover, COLOR/SETTINGS modals, appearance editor undo and rig actions.
- Headless Chromium checks PASS for popover interactions, compact/roomy height alignment at 520–580 px widths, modal alignment, focus trapping, persistence boundaries and removed shortcuts.
- Development install integrity and production staging verified on macOS.

## Install

Download the signed ZXP for your platform from the GitHub Release, install it with ZXP Installer, restart After Effects, then open **Window > Extensions > Control Freaky**.
