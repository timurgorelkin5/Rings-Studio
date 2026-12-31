#!/bin/bash
set -Eeuo pipefail
cd "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [[ "$(uname -s)" != Darwin ]]; then
  printf '%s\n' "Rings Studio: native macOS build requires a Mac (Darwin and Xcode command line tools)." >&2
  exit 2
fi
for tool in node pnpm rustup cargo xcode-select xcrun hdiutil codesign lipo; do
  command -v "$tool" >/dev/null || { echo "Missing required tool: $tool" >&2; exit 2; }
done
xcode-select -p >/dev/null
xcrun --find clang >/dev/null
node -e 'if(Number(process.versions.node.split(".")[0])<24) {console.error("Node.js 24+ is required"); process.exit(2)}'
version=$(node -p 'require("./package.json").version')
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "Invalid source version: $version" >&2; exit 2; }
export CARGO_TARGET_DIR="$PWD/src-tauri/target-macos"
# Build one universal application for both Intel and Apple Silicon.
rustup target add aarch64-apple-darwin x86_64-apple-darwin
pnpm install --frozen-lockfile
node --test tests/geometry.mjs tests/gost-cuff-presets.mjs tests/gost-reference.mjs tests/gost-rings.mjs tests/gost-special-rings.mjs tests/gost-special-seals.mjs tests/gost-profile-families.mjs
pnpm build
cargo test --locked --release --manifest-path src-tauri/Cargo.toml
# If no authorized Developer ID certificate is configured, ad-hoc sign for local testing.
if [[ -z "${APPLE_SIGNING_IDENTITY:-}" ]]; then
  export APPLE_SIGNING_IDENTITY=-
  echo "WARNING: local testing only; ad-hoc signing is not Apple notarization."
fi
pnpm tauri build --target universal-apple-darwin --bundles app,dmg
bundle="$CARGO_TARGET_DIR/universal-apple-darwin/release/bundle"
app="$bundle/macos/Parametric Rings & Cuffs Studio.app"
[[ -d "$app" ]] || { echo "Missing app bundle: $app" >&2; exit 3; }
binary="$app/Contents/MacOS/rings-studio"
[[ -x "$binary" ]] || { echo "Missing executable: $binary" >&2; exit 3; }
lipo "$binary" -verify_arch arm64 x86_64
lipo -archs "$binary"
codesign --verify --deep --strict --verbose=2 "$app"
mkdir -p "$PWD/macos-release"
shopt -s nullglob
dmgs=("$bundle"/dmg/*.dmg)
[[ ${#dmgs[@]} -eq 1 ]] || { echo "Expected exactly one DMG, got ${#dmgs[@]}" >&2; exit 3; }
hdiutil verify "${dmgs[0]}"
# Inspect the actual copy inside the disk image, with no GUI or writable mount.
mountpoint=$(mktemp -d "${TMPDIR:-/tmp}/rings-macos.XXXXXX")
cleanup_mount() {
  hdiutil detach "$mountpoint" >/dev/null 2>&1 || true
  rmdir "$mountpoint" >/dev/null 2>&1 || true
}
trap cleanup_mount EXIT
hdiutil attach -readonly -nobrowse -mountpoint "$mountpoint" "${dmgs[0]}"
image_app="$mountpoint/Parametric Rings & Cuffs Studio.app"
[[ -d "$image_app" ]] || { echo "Missing app in DMG: $image_app" >&2; exit 3; }
image_binary="$image_app/Contents/MacOS/rings-studio"
lipo "$image_binary" -verify_arch arm64 x86_64
codesign --verify --deep --strict --verbose=2 "$image_app"
cmp "$binary" "$image_binary"
hdiutil detach "$mountpoint"
rmdir "$mountpoint"
trap - EXIT
dest="$PWD/macos-release/Rings-Studio-$version-macOS-Universal.dmg"
cp "${dmgs[0]}" "$dest"
ditto -c -k --sequesterRsrc --keepParent "$app" "$PWD/macos-release/Rings-Studio-$version-macOS-Universal-App.zip"
(cd "$PWD/macos-release" && shasum -a 256 "Rings-Studio-$version-macOS-Universal.dmg" "Rings-Studio-$version-macOS-Universal-App.zip" > SHA256SUMS.txt)
if [[ "$APPLE_SIGNING_IDENTITY" != "-" ]]; then
  echo "Checking Gatekeeper distribution status (notarization/signing must be configured):"
  spctl --assess --type execute --verbose=4 "$app" || echo "WARNING: App not approved by Gatekeeper; not ready for public distribution."
fi
printf '\nArtifacts: %s\n' "$PWD/macos-release"
