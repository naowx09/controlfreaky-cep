# Control Freaky — Work Laptop ↔ AE PC Workflow

This is the simple split workflow:

```text
Work laptop (Copilot)  --text bundle-->  AE PC (build, test, git)  -->  GitHub release + Pages  -->  team OTA
```

- The work laptop writes code as text.
- The AE PC applies the text, builds the dev extension, and tests it in After Effects.
- The AE PC commits, tags, and releases.
- GitHub Actions signs Windows + macOS ZXPs and updates the Pages manifest.
- Signing secrets never leave the AE PC / GitHub Secrets.

You do **not** need the repo, Node, the signing certificate, or GitHub access on the work laptop.

---

## 1. One-time setup on the AE PC

Project folder:

```text
C:\Users\<you>\OneDrive\Documents\Default Project\ControlFreaky_CEP
```

Open PowerShell and go there:

```powershell
cd "C:\Users\<you>\OneDrive\Documents\Default Project\ControlFreaky_CEP"
```

Check the tools:

```powershell
node --version
git --version
& "C:\Program Files\GitHub CLI\gh.exe" auth status
```

You should see Node 18+, Git, and your GitHub login.

The dev extension should already be installed. If it is not:

```powershell
npm run dev:install
```

Then restart After Effects. It appears as **Control Freaky Dev**.

The signing certificate stays outside the repo:

```text
C:\Users\<you>\ControlFreaky_SIGNING
```

Do not copy that folder to the work laptop.

---

## 2. Daily loop: Copilot → AE PC → test

### Step 1 — Create a text bundle on the AE PC

Decide which files Copilot needs. Keep it to one or two files when possible.

```powershell
cd "C:\Users\<you>\OneDrive\Documents\Default Project\ControlFreaky_CEP"
npm run handoff:context -- js/main.js
```

For a look/layout change:

```powershell
npm run handoff:context -- js/main.js css/styles.css
```

The command writes:

```text
handoff\context.txt
```

The file contains:

1. Instructions for Copilot.
2. The full current content of each file, with clear `=== FILE: ... ===` markers.

Only source files are allowed. The tool refuses generated files and binaries.

### Step 2 — Transfer the text to the work laptop

Open `handoff\context.txt` and copy **all of it**.

Send it to the work laptop however you normally move text: email to yourself, notes, clipboard, chat, etc. Save it as `context.txt` if your transfer method needs a file.

Keep the `=== FILE: ... ===` / `=== END FILE: ... ===` marker lines exactly at the start of a line.

### Step 3 — Ask Copilot for the change

Paste the whole context into Copilot, then add one clear request at the bottom, for example:

```text
Change: Make the Save button 4px taller. Keep everything else the same.
```

The context already contains the output rules. If Copilot needs a reminder, use:

```text
Return only the files you changed, with the complete file content.
Use:
=== FILE: relative/path ===
...complete file...
=== END FILE: relative/path ===
Do not use code fences and do not edit generated files.
```

If Copilot returns only a snippet, reply:

```text
Return the complete file inside the markers, not a snippet.
```

Save Copilot's entire answer as `incoming.txt` (UTF-8 text).

### Step 4 — Transfer the answer back and apply it

Copy `incoming.txt` to the AE PC and save it as:

```text
handoff\incoming.txt
```

Then run:

```powershell
npm run handoff:apply -- handoff/incoming.txt
```

The tool will:

- Validate every path.
- Refuse generated or binary files.
- Back up old versions to `handoff\backup\<timestamp>\`.
- Write the new files.
- Print `changed`, `new`, or `unchanged` for each file.
- Show a `git diff --stat`.

Review the actual diff:

```powershell
git diff
```

### Step 5 — Build and install the dev panel

```powershell
npm run dev:install
```

This does all of the following:

- Regenerates `js/config.js`.
- Rebuilds `jsx/host.jsx` from `source/ControlFreaky.jsx`.
- Rebuilds generated previews.
- Builds and installs `ControlFreaky_CEP_DEV`.
- Enables CEP debug mode.

Then:

1. Restart After Effects.
2. Open **Window > Extensions > Control Freaky Dev**.
3. Test the change.

### Step 6 — If something is wrong

Restore one file:

```powershell
git restore js/main.js
```

Or restore everything you have not committed:

```powershell
git restore .
```

You can also copy a file back from:

```text
handoff\backup\<timestamp>\
```

Do not build or release broken code.

### Step 7 — If it is good

Save the source without releasing:

```powershell
git add -A
git commit -m "Describe the change"
git push origin main
```

This does **not** update the team. The released extension stays on the current version until you do a release.

---

## 3. Release loop

Only release after the dev panel has been tested.

### Step 1 — Update the release notes

Edit:

```text
RELEASE_NOTES.md
```

Write what changed, in plain language. This appears on GitHub and on the update page.

### Step 2 — Run the release command

If you have unrelated uncommitted changes, commit them first. The release
script commits everything it sees.

```powershell
npm run release -- 1.1.4
```

Replace `1.1.4` with the next version.

The script asks you to confirm, then:

- Updates the version.
- Stamps the manifest, host API, and docs.
- Builds the production package.
- Commits everything.
- Creates tag `v1.1.4`.
- Pushes `main` and the tag.

### Step 3 — Let GitHub Actions do the signing

Open:

```text
https://github.com/naowx09/controlfreaky-cep/actions
```

The release workflow:

1. Builds the extension on Windows and macOS.
2. Signs `ControlFreaky_CEP-Windows.zxp`.
3. Signs `ControlFreaky_CEP-macOS.zxp`.
4. Creates the GitHub Release.
5. Updates `updates.json` on GitHub Pages.

When it finishes, check:

- The release page has both ZXPs.
- `https://naowx09.github.io/controlfreaky-cep/updates.json` shows the new version.
- The download page shows the new version.

### Step 4 — Team update

Installed panels show the compact green update strip on the next open.

1. **Download** opens the release page.
2. Install the correct ZXP.
3. Restart After Effects.

Dismiss hides the strip only for that panel session; closing and reopening shows it again while the update is still uninstalled.

---

## 4. What not to edit or transfer

### Generated files — do not edit by hand

- `jsx/host.jsx` — rebuilt from `source/ControlFreaky.jsx`
- `js/config.js` — rebuilt from `package.json` / GitHub environment
- `js/shapes.js` — rebuilt from the shape library
- `js/paint-icons.js` — rebuilt from the paintbrush PNGs
- `docs/SHA256SUMS.txt` — generated
- `ControlFreaky_CEP_WindowsBuilder.txt` / `.ps1` — generated
- `dist/` — generated
- `handoff/` — local only, ignored by Git

### Binary / secret files — never edit or transfer as text

- `icons/*.png`
- `fonts/*.woff2`
- any `.zxp`
- any `.p12` / `.pfx`
- `cert-password.txt`, `cert-base64.txt`
- GitHub tokens
- anything in `C:\Users\<you>\ControlFreaky_SIGNING`

The handoff tools refuse paths outside the allowed source list.

---

## 5. File map — which file does what

| File | Use it for |
|---|---|
| `js/main.js` | Panel behavior, update checker, tooltips, drag fields, modals |
| `css/styles.css` | Look, spacing, themes, banner |
| `index.html` | Panel markup, Settings/Appearance markup |
| `source/ControlFreaky.jsx` | Original ExtendScript engine |
| `tools/host-api.js` | CEP ↔ ExtendScript bridge |
| `tools/build-*.js` | Build and release tooling |
| `.github/workflows/*.yml` | GitHub release automation |
| `docs/*.md` | Documentation |
| `RELEASE_NOTES.md` | Text shown on the release/update page |

For most panel work, start with `js/main.js` and `css/styles.css`.

---

## 6. Troubleshooting

| Problem | Fix |
|---|---|
| `handoff:context` refuses a file | It is generated/binary. Choose a source file. |
| `handoff:apply` says “No FILE markers” | Copilot did not return the bundle format. Ask for complete files with the markers. |
| Panel does not show the change | Run `npm run dev:install` again, restart AE, and open **Control Freaky Dev**. |
| Panel shows the old version | Restart AE; CEP reloads the host script only on restart. |
| Syntax/build error | Read the terminal line number, fix the file, or `git restore <file>`. |
| Settings says “Couldn’t check for updates” | Check the internet connection and retry. |
| Update strip does not appear | The installed version may already be latest. Use **Settings > SOFTWARE > Check for Updates**. |
| Release workflow failed | Open the Actions log; do not re-use the same version. Fix and release the next patch. |
| Need to undo an uncommitted change | `git restore <file>` or use the `handoff\backup` copy. |
| Need to see recent history | `git log --oneline -10` |

---

## 7. Command cheat sheet

```powershell
cd "C:\Users\<you>\OneDrive\Documents\Default Project\ControlFreaky_CEP"

# Get latest repo changes before starting
git pull

# Create a text bundle for Copilot
npm run handoff:context -- js/main.js

# Apply Copilot's answer
npm run handoff:apply -- handoff/incoming.txt

# Review
git diff

# Build + install the dev panel, then restart AE
npm run dev:install

# Save without releasing
git add -A
git commit -m "Describe the change"
git push origin main

# Release
npm run release -- 1.1.4
```

---

## 8. Copilot prompt template

Use this if you need to give Copilot instructions separately:

```text
You are editing the CONTROL FREAKY After Effects CEP extension.

Make this change:
<describe the change>

Return only the files you changed.
For each file, return the complete file content, not a snippet.
Use exactly this format, with markers on their own lines:

=== FILE: relative/path ===
...complete file...
=== END FILE: relative/path ===

Do not use Markdown code fences.
Do not edit generated files such as jsx/host.jsx, js/config.js,
js/shapes.js, js/paint-icons.js, or docs/SHA256SUMS.txt.
Do not change unrelated code or version numbers.
```

---

## 9. Golden rules

1. **One change at a time.**
2. **One or two files per Copilot round.**
3. **Review `git diff` before building.**
4. **Test in Control Freaky Dev before releasing.**
5. **Update `RELEASE_NOTES.md` before `npm run release`.**
6. **Never transfer the signing certificate or GitHub secrets.**
7. **Do not edit generated files by hand.**

That is the whole workflow.

---

## Cross-platform full-project transfer

The Windows and macOS AE computers are build and runtime-test machines. They do not require an AI assistant. GitHub keeps both AE computers synchronized; the full-project bundle carries a clean development snapshot to and from the work-PC Copilot session.

### Export from either AE computer

```bash
git pull
npm run export:full
```

Transfer `ControlFreaky_FULL_PROJECT.txt` to the work PC. The source commit in the bundle must remain the baseline for the return trip.

### Preview an updated bundle on Windows or macOS

```bash
npm run import:full -- "/path/to/ControlFreaky_FULL_PROJECT_UPDATED.txt" --preview
```

Preview validates the bundle without executing it, requires a clean Git working tree, verifies that the recorded source commit equals local `HEAD`, checks every file hash, and shows files to add or modify.

### Apply after reviewing the preview

```bash
npm run import:full -- "/path/to/ControlFreaky_FULL_PROJECT_UPDATED.txt"
```

The importer creates a timestamped backup under `handoff/import-backups/`, applies verified files atomically, and reports `git status` and `git diff --stat`. Version 1 does not delete project files automatically.

### Roll back an import

```bash
npm run import:full -- --rollback "handoff/import-backups/YYYYMMDD-HHMMSS"
```

Rollback restores modified files and removes files added by that import.

### Build and install for After Effects

On Windows or macOS:

```bash
npm run dev:install
```

The command regenerates runtime files, creates the Windows transport builder for compatibility, installs `ControlFreaky_CEP_DEV` into the platform's user CEP extensions directory, enables CEP debug mode, and verifies installed hashes.

After installation, restart After Effects and test **Control Freaky Dev** manually. Only then review `git diff`, commit, and push. Release signing remains a separate workflow.

### Multi-machine rule

Before importing on either AE computer, use Git to synchronize it to the bundle's baseline commit. Never use project bundles to synchronize the Windows and macOS repositories with each other. GitHub is the authority for that synchronization.

### Canonical cross-platform project bundles

`npm run export:full` now requires a clean Git working tree and embeds the canonical bytes stored in the current `HEAD` commit rather than operating-system-specific working-tree line endings. The bundle records `contentBasis: git-blob-v1`.

The importer uses `.gitattributes` through `git check-attr` when comparing and writing canonical bundles. Text is compared with canonical LF bytes, while files declared `eol=crlf` are materialized as CRLF in the local working tree. Binary files are never newline-normalized.

This prevents Windows-to-macOS or macOS-to-Windows transfers from reporting unchanged `.jsx` or `.ps1` files as modified. Legacy bundles without `contentBasis` remain supported using their original byte-for-byte behavior.

### Fresh development-machine setup

Before the first project commit on a new Windows or macOS development machine:

1. Install Node.js 18 or later and confirm `node --version` and `npm --version`.
2. Confirm `git --version`.
3. Clone the GitHub repository and confirm `git status -sb` is clean.
4. Configure the project identity locally:

```bash
git config user.name "Control Freaky"
git config user.email "controlfreaky@users.noreply.github.com"
```

5. Confirm GitHub push authentication before feature work.
6. Run `npm run dev:install`, restart After Effects, and complete the Dev smoke test.

Authentication credentials, tokens, signing certificates, and passwords must remain outside the repository and portable project bundles.

---

## Streamlined daily update commands

The ordinary cross-machine return workflow now has two user-facing commands.

### 1. Guided update

Place the incoming bundle at the standard location:

- Windows: `%USERPROFILE%\Downloads\ControlFreaky_Transfer\ControlFreaky_FULL_PROJECT_UPDATED.txt`
- macOS: `~/Downloads/ControlFreaky_Transfer/ControlFreaky_FULL_PROJECT_UPDATED.txt`

Then run:

```bash
npm run update
```

The command finds the standard bundle, runs the permanent importer in preview mode, displays the exact added and modified paths, and asks:

```text
Apply the previewed changes and create a backup? [y/N]
```

Only `y` or `yes` proceeds. Enter, `n`, any other response, a failed preview, a dirty Git tree, a baseline mismatch, an invalid hash, or a blocked path stops without applying changes.

An explicit bundle path remains supported:

```bash
npm run update -- "/path/to/ControlFreaky_FULL_PROJECT_UPDATED.txt"
```

Preview without applying:

```bash
npm run update -- "/path/to/bundle.txt" --preview
```

`--yes` is reserved for controlled automated tests after the preview output has already been independently checked. It is not the normal interactive workflow.

### 2. Development build and install

After reviewing `git diff`, run:

```bash
npm run test
```

This is a readable alias for the existing cross-platform `npm run dev:install` pipeline. It regenerates the runtime files, creates the compatibility Windows builder, installs `ControlFreaky_CEP_DEV`, enables CEP debug mode, and verifies installed hashes. It does not open After Effects, perform the manual runtime test, commit, push, sign, version, or release.

### Normal daily sequence

```text
Receive UPDATED.txt
  -> npm run update
  -> review preview and confirm
  -> git diff
  -> npm run test
  -> restart After Effects and test Control Freaky Dev
  -> commit and push only after the AE test passes
```

### IK/FK v2 FFX manufacturing baseline

The authoritative `Pseudo/ControlFreaky/IKFK/v2` FFX is now manufactured in Adobe After Effects 2026 and tested forward in AE 27. The exact released match name and 15 property positions are preserved. Editable registration XML, creation helper, generated FFX, compatibility record, and SHA256 are archived under `dev/pseudofx/`.

Ordinary users do not install or edit `PresetEffects.xml`. Registration remains a development-only manufacturing step. Any future AE release should first test the existing embedded FFX; remanufacture only if a reproducible compatibility failure occurs.

### Attachment v1 FFX manufacturing baseline
`Pseudo/CF_Attach_v1` now uses the AE 26 manufacturing baseline and is clean-tested in AE 26/27. XML, helper, text-safe FFX, SHA256 and compatibility results are archived under `dev/pseudofx/`.
