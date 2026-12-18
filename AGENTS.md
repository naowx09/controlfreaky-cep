# Control Freaky — Agent Guide

## What this is

Control Freaky is an Adobe After Effects CEP panel for IK/FK and puppet rigging.
Current version: 1.3.0 (`package.json`, `CSXS/manifest.xml`) — release prepared locally, not yet published.
Git baseline: `origin/main` at `031de64 Prepare v1.2.0 release`; local `main` is ahead with the 1.3.0 checkpoint commits (`407e35c` feature snapshot + release-prep commit).
Remote: https://github.com/naowx09/controlfreaky-cep.git

The repository root is this folder.

## Read first

1. `README.md` — overview, install, build/test commands.
2. `docs/ROADMAP.md` — current state, remaining release steps, backlog and fixed decisions.
3. `docs/HANDOVER.md` — architecture and handover notes.
4. `docs/TEST_MATRIX.md` — what has been tested and what is still pending.
5. `RELEASE_NOTES.md` — prepared 1.3.0 release notes.
6. `Archive/Handoff_2026-12-17_extras/README_FIRST.md`, `UNCOMMITTED_CHANGES.md`, `PORTING_TO_WINDOWS.md` — historical context for the macOS handoff snapshot.

## Current local state — preserve this

- The post-1.2.0 work is committed locally on `main`: suite pages, Springy tools/modal polish/removal, layout controls, Dark Fantasy theme + Theme dropdown, sentence-case wordmark, SIZE 55–160%, panel 1 85% balance and the compact shape-only card with corner chips.
- Release prep for **1.3.0** is complete locally: version stamped, `RELEASE_NOTES.md` updated, production staging built, **Control Freaky Dev 1.3.0** installed. `origin/main` remains at v1.2.0 until a release is explicitly approved and pushed.
- Pending before publishing: final macOS After Effects dev pass for the new features (Windows user-confirmed 18 Dec 2026), then user-approved `npm run release -- 1.3.0`.
- Do NOT run `git reset`, `git checkout -- .`, `git clean`, or otherwise discard/revert committed or uncommitted work.
- `Archive/` holds historical files only (old v0.5.0 JSX, PuppetTools, handoff extras, old clone leftovers). It is reference/rollback material — never edit or load it for current work.
- No `npm install` is required (Node 18+, built-in modules only).

## Layout

- `source/ControlFreaky.jsx` — ExtendScript engine source (input for `build:host`).
- `js/` — panel JavaScript (`main.js`, `suite.js`, `springy.js`, generated config/shapes/paint-icons).
- `css/styles.css`, `index.html` — panel UI (themes live here + `THEMES` in `js/main.js`).
- `jsx/host.jsx` — generated ExtendScript host; do not hand-edit.
- `pseudo-effects/` — Springy `.ffx` presets.
- `fonts/` — bundled Baloo 2, McLaren, Coptic Eyes Latin, MedievalSharp + OFL licenses.
- `tools/` — build, test, packaging and handoff scripts.
- `dev/` — dev/pseudo-effect reference material.
- `docs/` — documentation listed above.
- `ControlFreaky_CEP_WindowsBuilder.ps1/.txt`, `dist/` — generated outputs; do not hand-edit.

## Build / test / release

- `npm run test` (= `npm run dev:install`) — stamps version, rebuilds config/presets/host/shapes/paint,
  builds the Windows Dev installer, installs Control Freaky Dev and verifies hashes.
  Restart After Effects afterwards.
- `npm run build` — production staging build only (`dist/ControlFreaky_CEP`); no signing or publishing.
- `npm run release -- <version>` — release flow; only after Windows and macOS AE dev tests pass
  and the working tree is committed/pushed cleanly. It commits, tags and pushes, triggering GitHub Actions signing.
- More detail: `README.md`, `docs/WORKFLOW_HANDOVER.md`,
  `Archive/Handoff_2026-12-17_extras/PORTING_TO_WINDOWS.md`.

## Rules for AI sessions

- Follow the user's `script-slave` protocol: discuss → explicit agreement → build → validate → delivery report.
- Keep generated files generated: never hand-edit `jsx/host.jsx`, `js/config.js`, `js/shapes.js`,
  `js/paint-icons.js`, `docs/SHA256SUMS.txt`, `ControlFreaky_CEP_WindowsBuilder.*` or `dist/`.
- ExtendScript/host code must stay ES3-compatible; see `PORTING_TO_WINDOWS.md` section 7.
- Never copy or commit signing certificates, passwords or tokens.
- Do not commit, push, tag or publish a release unless the user explicitly asks.
