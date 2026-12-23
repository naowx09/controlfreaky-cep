# Maintenance and GitHub Release Cycle

## Development loop
1. `git pull --ff-only` and confirm `git status --short` is empty.
2. Make one focused change.
3. Run `npm run test`; restart After Effects and test **Control Freaky Dev**.
4. Test the oldest and newest supported AE versions for compatibility-sensitive changes.
5. Review `git diff`, update notes/tests, commit with a focused message, and `git push origin main`.
6. Run `npm run export:full` from the clean pushed commit when a Copilot/safekeeping checkpoint is needed.

## Release-candidate loop
1. Choose the semantic version: patch for compatible fixes, minor for compatible features, major for breaking changes.
2. Update `package.json` and `RELEASE_NOTES.md`. `npm run build` stamps production version fields.
3. Run `npm run test` and the release regression matrix in supported AE versions.
4. Commit `Prepare vX.Y.Z release` and push `main`.
5. Confirm GitHub Actions secrets `ZXP_CERT_P12` and `ZXP_CERT_PASSWORD`, and GitHub Pages source **GitHub Actions**.
6. Create and push the annotated tag: `git tag -a vX.Y.Z -m "Control Freaky X.Y.Z"` then `git push origin vX.Y.Z`. The historical per-platform `release.yml` is manual-dispatch-only (tag trigger disabled); do not dispatch it.
7. Run the single-package workflow on `main` with the tag version: `gh workflow run release-single.yml -R naowx09/controlfreaky-cep --ref main -f version=X.Y.Z` (or trigger `Release (single platform-neutral ZXP)` from the Actions tab). It checks out the tag, builds and signs one platform-neutral `ControlFreaky_CEP.zxp` (+ `.sha256`), verifies the signature, creates the GitHub Release with `updates.json`, and deploys `updates.json` + the download page to GitHub Pages.
8. Download the single release ZXP from GitHub, verify SHA256, install it like a user on Windows and macOS, restart AE, and perform production smoke tests.
9. Confirm the release page, download page and update feed (`downloads.windows` and `downloads.macos` both point at the same `ControlFreaky_CEP.zxp` URL/hash). Keep the prior stable release available for rollback.

## Safety boundaries
- Never commit `.p12` certificates, passwords, tokens or signing caches.
- Do not tag before the release commit is pushed and clean.
- Do not call a release complete until signed release assets install and run successfully.
- End users download signed ZXPs from GitHub Releases; they do not clone `main`, run npm, or install development XML/FFX files.
