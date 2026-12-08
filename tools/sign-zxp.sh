#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
INPUT="${INPUT_FOLDER:-$ROOT/dist/ControlFreaky_CEP}"
OUTPUT="${OUTPUT_ZXP:-$ROOT/dist/ControlFreaky_CEP-macOS.zxp}"
CERT="${ZXP_CERT_PATH:-$ROOT/cert.p12}"
PASS="${ZXP_CERT_PASSWORD:-}"
TSA="${ZXP_TSA:-http://timestamp.digicert.com}"

if [ ! -d "$INPUT" ]; then echo "Input folder not found: $INPUT" >&2; exit 1; fi
if [ ! -f "$CERT" ]; then echo "Certificate not found: $CERT" >&2; exit 1; fi
if [ -z "$PASS" ]; then echo "ZXP_CERT_PASSWORD is empty." >&2; exit 1; fi

CACHE="$ROOT/tools/.cache"
SIGNER="$CACHE/ZXPSignCmd"
if [ ! -f "$SIGNER" ]; then
  mkdir -p "$CACHE"
  echo "Downloading ZXPSignCmd..."
  curl -L --fail --retry 3 -o "$SIGNER" \
    "https://github.com/Adobe-CEP/CEP-Resources/raw/master/ZXPSignCMD/4.1.3/macOS/ZXPSignCmd"
  chmod +x "$SIGNER"
  xattr -d com.apple.quarantine "$SIGNER" 2>/dev/null || true
fi

mkdir -p "$(dirname "$OUTPUT")"
echo "Signing $INPUT"
if ! "$SIGNER" -sign "$INPUT" "$OUTPUT" "$CERT" "$PASS" -tsa "$TSA"; then
  echo "Timestamped signing failed; retrying without a timestamp." >&2
  "$SIGNER" -sign "$INPUT" "$OUTPUT" "$CERT" "$PASS"
fi

echo "Verifying signature..."
"$SIGNER" -verify "$OUTPUT"

HASH="$(shasum -a 256 "$OUTPUT" | awk '{print $1}')"
echo "$HASH  $(basename "$OUTPUT")" > "$OUTPUT.sha256"
echo "Signed: $OUTPUT"
echo "SHA256: $HASH"
echo "Hash file: $OUTPUT.sha256"
