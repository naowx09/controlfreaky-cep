# Control Freaky

Control Freaky is an Adobe After Effects CEP panel for IK/FK and puppet rigging. The animation engine is the original ExtendScript engine; the panel is HTML/CSS/JavaScript and talks to the engine through a thin `CF_api` bridge.

## Install

1. Download the signed ZXP for your platform from the [latest release](https://github.com/naowx09/controlfreaky-cep/releases/latest).
2. Install it with [ZXP Installer](https://aescripts.com/learn/zxp-installer/) or `ExManCmd`.
3. Restart After Effects.
4. Open **Window > Extensions > Control Freaky**.

Signed ZXPs install without `PlayerDebugMode`. Use **Control Freaky Dev** for local development; it uses the separate bundle id `com.controlfreaky.cep.dev` and can coexist with the production extension.

## Updates

The panel checks the update manifest on launch:

```text
https://naowx09.github.io/controlfreaky-cep/updates.json
```

When a newer version is available, a compact banner shows **Download** and **Later**. Download opens the GitHub release page. Installing a ZXP still requires ZXP Installer or `ExManCmd`, followed by an After Effects restart. CEP does not support silent self-installation.

The first signed release (1.1.0) must be installed manually once. It contains the update checker for later releases.

## Development install

Generate the Windows development installer:

```powershell
node tools/build-windows-builder.js
Get-Content .\ControlFreaky_CEP_WindowsBuilder.txt -Raw | Invoke-Expression
```

This installs to `%APPDATA%\Adobe\CEP\extensions\ControlFreaky_CEP_DEV` with the `com.controlfreaky.cep.dev` bundle id and enables `PlayerDebugMode` for CSXS 9-12. Restart After Effects after installing.

## Split workstation workflow

If Copilot runs on another machine and you can only transfer text, use the
handoff tools:

```powershell
npm run handoff:context -- js/main.js css/styles.css
npm run handoff:apply -- handoff/incoming.txt
npm run dev:install
```

The context file contains the source files plus the Copilot output format.
`handoff:apply` validates paths, backs up the old files, and writes the new
content. This machine builds, tests, commits, and releases.

See [docs/WORKFLOW_HANDOVER.md](docs/WORKFLOW_HANDOVER.md) for the full
step-by-step workflow.

## Build from source

Requirements: Node.js 18 or newer. There are no npm dependencies.

```powershell
npm run build
```

This stamps the version, regenerates `js/config.js`, rebuilds the ExtendScript host from `source/ControlFreaky.jsx`, rebuilds shape and icon previews, and stages the production extension in `dist/ControlFreaky_CEP`.

If you change the original engine or embedded artwork, also run:

```powershell
node tools/extract-assets.js
node tools/build-shapes.js
node tools/build-paint-icons.js
```

## Sign a ZXP

Create a self-signed certificate once:

```powershell
.\ZXPSignCmd.exe -selfSignedCert US California "Control Freaky" "Control Freaky" <password> controlfreaky-cep.p12 -locality "San Francisco" -orgUnit "After Effects" -email "you@example.com" -validityDays 3650
```

Sign and verify the staged production folder:

```powershell
$env:ZXP_CERT_PATH = 'C:\path\to\controlfreaky-cep.p12'
$env:ZXP_CERT_PASSWORD = '<password>'
powershell -ExecutionPolicy Bypass -File tools/sign-zxp.ps1 -Platform windows
```

On macOS:

```bash
export ZXP_CERT_PATH="$HOME/controlfreaky-cep.p12"
export ZXP_CERT_PASSWORD='<password>'
bash tools/sign-zxp.sh
```

Sign Windows ZXPs on Windows and macOS ZXPs on macOS. See Adobe's ZXP signing compatibility notice for details.

## Release

Update `RELEASE_NOTES.md` before creating a release tag. Tags matching `v*` trigger `.github/workflows/release.yml`:

1. Build and stage the production extension.
2. Sign a Windows ZXP on `windows-latest`.
3. Sign a macOS ZXP on `macos-13`.
4. Create a GitHub Release with both ZXPs, SHA256 files, and `updates.json`.
5. Publish `pages/` and `updates.json` to GitHub Pages.

Required repository secrets:

- `ZXP_CERT_P12` — base64 of the `.p12` file.
- `ZXP_CERT_PASSWORD` — certificate password.

Enable GitHub Pages for the repository with **GitHub Actions** as the source before the first release.

## Repository layout

- `source/ControlFreaky.jsx` — original engine source of truth
- `jsx/host.jsx` — generated CEP host engine
- `index.html`, `css/`, `js/` — panel UI
- `js/config.js` — generated update endpoint/version config
- `icons/`, `fonts/` — embedded artwork and OFL fonts
- `tools/` — build, package, signing, and release helpers
- `pages/` — GitHub Pages download/update site
- `dist/` — generated build output (ignored)

## Credits

Fonts: Baloo 2 and McLaren, both under the SIL Open Font License. Their license files are in `fonts/`.

## License

MIT. See [LICENSE](LICENSE).


## Maintenance cycle

The reusable development-to-release cycle is documented in [`docs/MAINTENANCE_AND_RELEASE_CYCLE.md`](docs/MAINTENANCE_AND_RELEASE_CYCLE.md). Team members should install signed ZXPs from GitHub Releases rather than running the development source.
