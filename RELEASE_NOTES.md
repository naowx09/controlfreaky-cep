# Control Freaky 1.3.0

**After Effects 2025 or newer (AEFT 25.0+, CEP/CSXS 12) · Windows & macOS**

## New

- **Suite pages** — the header tabs `1 · 2 · 3` switch between Rigging, Utility and Animate.
  - **Utility:** Anchor & Align (9-point anchored grid, 8 alignment actions and New Null that parents the selection at its anchor centre), Shape tools (Butt / Projecting / Round caps with Shift joins, Toggle Fill/Stroke, Shape↔Mask, Explode, Merge), Project scripts (Fit to Comp / Width / Height, Visual Parenting, Daisy Chain, Set Matte, Depth Camera, Precompose, Create Folder Structure, Comp Packager, True Comp Duplicator) and System (Purge Disk & Memory Cache).
  - **Animate:** Springy, an interactive Curvy curve preview, Timing scripts (Extend to Playhead, Time Remapper, Freeze Last Frame, Time Reverse Keys, Snap Selected Keys, +5s Duration), Keys & Ease scripts (Fade In'N'Out, Copy/Paste Ease, Paste Values, Remove Expressions) and Special Effects (Smoke, String, Sweat).
  - Pages 2/3 use a fixed icon grid with a footer labels toggle, modifier previews with key badges, silent success, and a friendly error modal with collapsed technical details.
- **Springy tools** — Overshoot, Bounce, Loop, Wiggle and Squash each open a parameter modal and apply a grouped **Springy – &lt;Tool&gt;** pseudo-effect plus expression. The modal uses a quiet target header, segmented choices and toggle switches. Existing controls trigger an Override/Cancel prompt, and Springy controls can be removed with **Alt+click** on any Springy tile or the **REMOVE** link in the modal (clears the expression and prunes the unused effect in one undo step).
- **Dark Fantasy theme + Theme dropdown** — Settings → Appearance now has a **Theme** dropdown with a live 5-swatch palette strip. Themes are **Graphite** (unchanged) and **Dark Fantasy**: neutral deep-grey palette, warm-grey text, MedievalSharp display headings, double frames, ornate modal corners, retro-vibrant category colours and a two-tone sentence-case wordmark. The pink Control Freaky logo keeps its original colour in every theme; older saved theme names fall back to Graphite.
- **Sentence-case wordmark** — the header now reads **Control Freaky** on page 1 and **Freaky Controls** on pages 2/3 in Coptic Eyes Latin.
- **Panel balance** — panel 1 (Rigging) renders at 85% of the suite pages at the same SIZE value, with panel titles and naming fields tuned so typography reads level across all three tabs.
- **SIZE slider expanded** — the footer SIZE slider now runs from 55% to 160% (step 1, wider track) with double-click reset to 100%; 100% renders exactly as before.
- **Compact shape-only card** — in compact view the SHAPE card is just the shape picker with two 32 px corner chips: a **mode chip** (fill disc / stroke ring in the current colour, click to toggle Fill ↔ Stroke) and an **eyedropper chip** (click for the quick colour popover / COLOR modal). Single-column compact uses a taller 150 px picker with a 72 px preview; roomy view is unchanged.

## Improvements

- Settings saves are queued, modal focus is trapped, and toast/update status are live regions.
- Edit Appearance keeps live preview; Apply commits so one undo restores the previous controller appearance.
- The in-panel COLOR modal replaces the native colour dialog.
- The packaged fonts are Baloo 2, McLaren, Coptic Eyes Latin and MedievalSharp (OFL licenses in `fonts/`).

## Validation

- Windows **Control Freaky Dev** build: user-confirmed working in After Effects (18 Dec 2026) for suite pages, Springy tools and removal, Dark Fantasy theme + Theme dropdown, sentence-case wordmark, panel 1 85% balance and the compact shape-only card with corner chips.
- Browser preview checks PASS for theme switching, Graphite preservation, logo colour, sentence-case wordmark, SIZE 55–160% zoom, compact chip geometry and popover interactions.
- Build/install integrity verified by `npm run test` and production staging via `npm run build`.

## Install

Download the signed ZXP for your platform from the GitHub Release, install it with ZXP Installer, restart After Effects, then open **Window → Extensions → Control Freaky**.
