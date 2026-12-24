# Control Freaky 1.4.1

**After Effects 2025 or newer (AEFT 25.0+, CEP/CSXS 12) · Windows & macOS**

## Fixes

- **Comp Packager — layered PSD/AI layers are no longer flattened.** Packaging a project that uses layered Photoshop/Illustrator footage (for example `forAE_bg/05_membubuh.psd`) previously relinked each layer item with `FootageItem.replace()`, which loads the whole merged document. Layered stills (`psd`, `psb`, `ai`, `pdf`) are now copied once into `02 Assets/Images` and relinked by patching only the `fileReference fullpath` values in a temporary `.aepx` copy of the packaged project, then reopening and saving the final `.aep`. The stored layer index, layer dimensions, layer styles and custom item names survive — including manually renamed layer items. Flat stills, video, audio and image sequences keep the existing relink path.
- **Comp Packager failure safety.** If the XML path patch or patched-project reopen fails, the export aborts cleanly, removes the partial package folder, reopens the original project and never flattens a layered item. Temporary working files are cleaned up.
- **Package report** now records layered still items relinked via project XML and patched source paths.

## New

- **Comp Packager — Legacy AEP copy.** The Options card has a new **Legacy AEP copy** dropdown: `Off` plus the previous major After Effects versions offered by the running AE (for example on AE 2027: `AE 2026 (26.x)` and `AE 2025 (25.x)`). When a target is selected, exporting saves the main packaged `.aep` in the current version and then opens After Effects' native **Save a Copy As** dialog once; save the copy into the package's `01 Project` folder (the helper hint shows the suggested `<ExportName>_AE<year>.aep` name). The host picks up the saved copy, normalises its name and records it in the package report and success message. If AE opens the dialog in its temp folder, the copy is moved into `01 Project` automatically; cancelling or saving elsewhere still completes the main package with a report note.
- **Legacy copy notes:** AE's native converter ignores features that exist only in the newer version; open the legacy copy in the target AE version to verify. Public scripting has no silent version parameter, so this is one interactive Save dialog per export.

## Updating

- **From 1.4.0:** use **Check for Updates…** in Settings (or the update banner) to download, verify and install 1.4.1, then fully quit and reopen After Effects. **From 1.3.0 or older:** install 1.4.1 once manually from the release page; future releases can use the in-panel updater.
- The release ships as one signed platform-neutral `ControlFreaky_CEP.zxp` for Windows and macOS.
