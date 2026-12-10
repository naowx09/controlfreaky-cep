# Control Freaky 1.1.4 Release Checklist

## Already validated
- [x] AE 2026 integrated IK/FK and Attachment
- [x] AE 2027 integrated IK/FK and Attachment
- [x] Controller and Edit Appearance slider dragging in AE 2026/2027
- [x] Released pseudo-effect identities preserved

## Release preparation
- [ ] Import this release-preparation bundle from clean commit `28e4ec4`
- [ ] Review diff and run `npm run test`
- [ ] Repeat focused AE 2026/2027 release-candidate smoke test
- [ ] Commit `Prepare v1.1.4 release` and push main
- [ ] Verify signing secrets and Pages configuration
- [ ] Tag and push `v1.1.4`
- [ ] Confirm GitHub Actions succeeds for Windows and macOS
- [ ] Download both signed ZXPs and verify SHA256
- [ ] Install/test production ZXPs; verify version 1.1.4 and update metadata
- [ ] Share the GitHub Release with the team
