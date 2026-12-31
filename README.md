# Rings & Cuffs Studio

Parametric desktop and Android CAD utility for creating **ring-shaped seals and cuff-shaped geometry prototypes**, with a 3D preview, section view, dimensional controls, print-bed limits, and STL / OBJ / SCAD / JSON export.

## Features
- Five ring profiles and seven cuff profiles; switch the cuff orientation with a single mirror control.
- Independent cuff lip/wall dimensions and angles, preview and adjustable print layout.
- Bambu Lab A1 and H2S print-volume checks; prototypes can be inspected with the bed hidden.
- Desktop Tauri 2 frontend (React, TypeScript, Three.js) and Rust mesh processing.
- Android WebView frontend with a Rust native bridge.
- A standalone OpenSCAD parametric generator for MakerWorld is provided in `makerworld/`.

**Safety:** This project generates geometric models and prototypes. A valid mesh or dimensional fit does not establish fitness for use in hydraulic brakes, other safety-critical systems, or pressure seals. Use manufacturer-approved parts in actual brakes; printed or custom geometry requires qualified material and functional validation before any real-world safety-critical application.

## Build the desktop application

Install Node.js 24+, pnpm 11, and stable Rust using the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/). A current system WebView is required.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the preview in your browser, or launch the desktop application with `pnpm tauri dev`.

### Windows (x64)
Install Visual Studio Build Tools (Desktop development with C++) and Microsoft Edge WebView2. In PowerShell:
```powershell
./build-windows.ps1
```
The NSIS installer is in `src-tauri/target/release/bundle/nsis/` (or your configured Cargo target folder).

### Linux (x64)
On Debian/Ubuntu, install the [Linux Tauri prerequisites](https://v2.tauri.app/start/prerequisites/#linux), then:
```sh
pnpm tauri build --bundles deb,appimage
```
Native packages are under `src-tauri/target/release/bundle/`. Runtime requirements depend on the target distribution, particularly WebKitGTK 4.1.

### macOS (Intel and Apple Silicon)
From a Mac with Xcode Command Line Tools, Node, pnpm and Rust:
```sh
bash build-macos.sh
```
The script builds a universal .app and DMG and verifies the architectures. A local ad-hoc signed result is not Apple notarization. Public distribution requires appropriate Apple signing and notarization.

### Android
See [Android build instructions](android/README.md). Local signing keys remain outside this repository. An APK signed with a different key cannot update an existing installation.

## Tests

```sh
node --test tests/geometry.mjs tests/advanced-cuffs.mjs tests/bed-limits.mjs tests/cuff-compact.mjs tests/cuff-mirror-angle.mjs tests/cuff-profile-migration.mjs tests/cuff-two-angle.mjs tests/cuff-whole-angle.mjs tests/cuff-type2-tip.mjs tests/cuff-types-exports.mjs tests/cuff-exports.mjs
pnpm build
cargo test --locked --manifest-path src-tauri/Cargo.toml
```

The optional CAD/native parity tests also require OpenSCAD and a Rust sample executable. Configure OPENSCAD_BIN and RINGS_SAMPLE_BIN for these. UI tests need a running application and Chromium executable configured via CHROME_BIN or a CDP port.

## Automated build artifacts
GitHub Actions runs checks and creates Windows, Linux and macOS package artifacts from the same source. Download artifacts from the successful workflow run under Actions. Version tags (v*) also attach the Linux and macOS native packages to that tag's GitHub Release after all builds and tests pass. Native macOS CI output is not notarized. The workflow does not use or publish Android signing credentials.

## Source availability
The source is publicly visible. No open-source license has been assigned by the author yet; public visibility alone does not grant blanket permission for redistribution or modification.
