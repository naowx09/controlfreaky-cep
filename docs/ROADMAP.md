# CONTROL FREAKY — Roadmap & Handover Notes

Status date: 18 December 2026
Current version: 1.3.0 (release prepared locally, not yet published)
Last published release: v1.2.0 (untouched)

## Where we are

- **User-confirmed live in After Effects on Windows (Control Freaky Dev, 18 Dec 2026):**
  - Suite pages, Springy tools (Overshoot, Bounce, Loop, Wiggle, Squash), Springy modal polish (context header, segmented choices, toggle switches) and removal (Alt+click / modal REMOVE).
  - Dark Fantasy theme + Settings Theme dropdown and palette strip; Graphite remains unchanged; sentence-case wordmark `Control Freaky` / `Freaky Controls`.
  - SIZE slider 55–160%; panel 1 at 85% of the suite pages with typography balance.
  - Compact shape-only card with 32 px mode and eyedropper corner chips; single-column picker 150 px / 72 px preview.
- **Earlier live confirmation:** macOS After Effects (17 Dec 2026) confirmed Springy preset application, grouped Effect Controls and expression playback.
- **Checkpoint history:** feature snapshot committed locally on `main` at `407e35c` ("Add suite pages, Springy tools, Dark Fantasy theme and compact shape card"); `origin/main` remains at `031de64 Prepare v1.2.0 release` until the release is pushed. Release-prep commit follows this document.
- **Release prep complete locally:** version bumped to `1.3.0`, package/manifest/host/builder stamped, `RELEASE_NOTES.md` written, production staging built (`dist/`), **Control Freaky Dev 1.3.0** installed with integrity PASS.

## Remaining before publishing 1.3.0

1. Final macOS After Effects dev pass for the new features confirmed on Windows (roadmap rule: Windows and macOS AE dev tests pass before release).
2. User go-ahead to publish: `npm run release -- 1.3.0` confirms, commits, stamps, builds, tags `v1.3.0`, pushes `main` + tag; GitHub Actions signs the Windows/macOS ZXPs and updates GitHub Pages.
3. Check the GitHub Release page and `updates.json` after Actions finish.

## Feature backlog (existing SOON tiles and follow-ups)

- **Curvy engine (next):** turn the interactive Curvy preview into a host action that applies cubic-bezier easing to selected keyframes; keep the local custom-curve library.
- **Quick Renamer:** batch rename utility with side/limb token awareness.
- **Keymaster tools:** move keys to playhead, clone keys, reverse keys, stretch key timing.
- **Shape extras:** Trim Paths and End Arrows remapping.
- **System/Project extras:** Dispatch script; optional polish for Comp Packager's own dialog.
- **Polish ideas:** further Springy presets/tuning after real use, additional suite shortcut modifier coverage, accessibility and older-AE-floor checks for compatibility-sensitive changes.

## Fixed architectural decisions

- Springy uses Control Freaky-owned pseudo-effect `.ffx` presets in `pseudo-effects/` (`Pseudo/CFSpringyOvershoot`, `Pseudo/CFSpringyBounce`, `Pseudo/CFSpringyLoop`, `Pseudo/CFSpringyWiggle`, `Pseudo/CFSpringySquash`) and writes expressions such as `effect("Springy - Overshoot")("Bounce")`.
- The panel passes its extension root with `CSInterface.getSystemPath(SystemPath.EXTENSION)` through `CF_BRIDGE.getExtensionPath()`; `tools/springy-host.js` normalizes `file://` and Windows paths, with `$.fileName` as fallback.
- `layer.parent = newParent` relies on After Effects' automatic transform counterbalance; do not add manual offsets on top.
- Generated outputs (`jsx/host.jsx`, `js/config.js`, `js/shapes.js`, `js/paint-icons.js`, builder scripts, `dist/`) are rebuilt, never hand-edited.
- `.ffx`, fonts and icons are binary assets: transfer them in a zip/archive, not as plain text.
- Themes: `THEMES` in `js/main.js` holds Graphite (`id: "graphite"`) and Dark Fantasy (`id: "dark-fantasy"`); `applyTheme()` writes the palette CSS variables (including `--solver`) and sets `document.body[data-cf-theme]`. The Dark Fantasy-only look lives in the `body[data-cf-theme="dark-fantasy"]` block at the end of `css/styles.css` (MedievalSharp display headings/buttons, frames, retro category colours, modal ornaments). The `.logo` is intentionally not themed and stays pink in every theme. Old saved theme names fall back to Graphite.
- Wordmark uses bundled Coptic Eyes Latin in sentence case (`BRAND_WORDS` in `js/main.js`); Dark Fantasy colours it two-tone.
- SIZE formula remains `(SIZE / 100) × 1.15 × pageFactor`, where `PAGE1_ZOOM_FACTOR = 0.85` applies only to panel 1; `effectiveWorkspaceWidth()` and tab-switch layout refreshes use the same page-adjusted zoom.
- Compact shape card: `syncCompactSwatch()` moves `#currentSwatchBtn` into `#shapePicker` while compact and back to `.color-row` in roomy; `#modeChip` toggles `setMode()` and shows a coloured fill disc / stroke ring; both chips are identical 32 px surfaces; single-column picker min-height 150 px with chips before the next chevron.

## Known risks / watch items

- **macOS validation pending for 1.3.0 features:** user-confirmed on Windows AE; complete a macOS AE dev check before publishing the release.
- **Local commits not pushed yet:** `origin/main` is still at v1.2.0 (`031de64`); publishing is an explicit user-approved release step.
- **ExtendScript is ES3:** avoid reserved words as unquoted object keys (for example use `def` instead of `default`) and avoid unescaped `/` inside regex character classes in host code.
- **AE host reload:** after rebuilding/reinstalling the Dev extension, fully restart After Effects so `jsx/host.jsx` reloads.
- Release signing is handled by GitHub Actions from a `v*` tag; never store signing certificates or passwords in the repository.
