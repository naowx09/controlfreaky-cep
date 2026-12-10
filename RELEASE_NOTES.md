# Control Freaky 1.1.4

## Fixed

- Restored Stretch IK/FK and Attachment compatibility with Adobe After Effects 2026 while preserving Adobe After Effects 2027 compatibility.
- Rebuilt the embedded `Pseudo/ControlFreaky/IKFK/v2` and `Pseudo/CF_Attach_v1` presets from the AE 2026 manufacturing baseline and retained their released identities and property order.
- Fixed drag interaction for Controller Width, Height, Stroke and Opacity fields.
- Fixed drag interaction for all Edit Appearance numeric fields while preserving right-click and double-click value entry.

## Validation

- Fresh integrated Stretch IK rigs: PASS in AE 2026 and AE 2027.
- IK/FK switching, FK angles, Attachment controls and save/reopen persistence: PASS in AE 2026 and AE 2027.
- Controller and Edit Appearance drag fields: PASS in AE 2026 and AE 2027.
- Development build installation integrity: PASS on Apple Silicon macOS.

## Install

Download the signed ZXP for your platform from the GitHub Release, install with ZXP Installer or ExManCmd, restart After Effects, then open **Window > Extensions > Control Freaky**.
