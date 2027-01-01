<p align="center">
  <img src="logo.png" width="104" alt="Rings & Cuffs Studio logo">
</p>

# Rings & Cuffs Studio

[Русская документация](docs/README.ru.md) · [Download / Скачать](https://github.com/timurgorelkin5/Rings-Studio/releases)

**Rings & Cuffs Studio** — генератор 3D-моделей уплотнительных колец и манжет для печати гибким TPU-пластиком. Задайте размеры и профиль, настройте сечение и угол кромок, проверьте модель в 3D и экспортируйте её для слайсера. Подробнее на [русском языке](docs/README.ru.md).

A parametric desktop and Android CAD utility for creating **O-rings, gasket rings and cuff-seal geometry for 3D printing with flexible TPU filament**. Choose a profile, configure its dimensions and lip angles, preview the cross-section, and export a printable mesh for your slicer. This is a geometry-prototyping tool, not a seal-performance certification system.

## Screenshots / Скриншоты

Screenshots from the original standalone Web edition **1.3.13**, showing the shared desktop-style interface. / Скриншоты из оригинальной автономной Web-версии 1.3.13, показывающие общий интерфейс настольной версии.

### Ring editor / Редактор колец

![Ring editor and 3D model / Редактор колец и 3D-модель](docs/screenshots/rings-web-v1.3.13.png)

### Type 2 cuff seal / Манжета типа 2

![Type 2 cuff profile and dimensional controls / Профиль манжеты типа 2 и параметры размеров](docs/screenshots/cuffs-web-v1.3.13.png)

### Cuff cross-section / Сечение манжеты

![Cuff cross-section inspection / Просмотр сечения манжеты](docs/screenshots/cuff-section-web-v1.3.13.png)

### GOST / OST profiles / Профили ГОСТ и ОСТ

![Standard-derived profiles and reference dimensions / Профили стандартов и справочные размеры](docs/screenshots/gost-catalog-web-v1.3.13.png)

## Download

Open the [Releases page](https://github.com/timurgorelkin5/Rings-Studio/releases) and choose the package for your platform.

| Platform | Package |
| --- | --- |
| Windows x64 | `Rings-Studio-1.3.13-Setup.exe` (installer), Portable ZIP (no installation required) |
| Android | `Rings-Studio-1.3.13-Android.apk` (Android 8.0+) |
| Browser (offline) | `Rings-Studio-1.3.13-Web.html` — open the downloaded file locally; includes STL / OBJ export. |
| MakerWorld / OpenSCAD | [Standalone parametric SCAD](makerworld/Rings-Studio-MakerWorld.scad), available as `Rings-Studio-1.3.13-MakerWorld.scad` in the release |
| Linux x64 | DEB / AppImage packages, available after successful native CI builds |
| macOS | Universal DMG / app ZIP for Intel and Apple Silicon, available after successful native CI builds; not Apple notarized |

Check the [Actions page](https://github.com/timurgorelkin5/Rings-Studio/actions) for the automated build results. Download only files that are actually present in the release.

## What is new in 1.3.13

New **GOST profiles** controls appear directly in both the ring and cuff profile selectors: five ring families and nine cuff families, with actual cross-section thumbnail previews. Pick a family to open a verified starting size, then edit its geometry in the normal dimension controls immediately. The separate reference catalogue is optional; the currently selected family and manual edits persist when a project is saved and reopened. All original profiles, the 388 modelable dimensional presets, and 29 source-only cards remain unchanged. No new dimensional data or certification claims have been added to the standalone SCAD geometry.

## What was new in 1.3.12

A searchable GOST/OST reference catalogue adds 417 cards across ring and cuff standards: 388 selectable nominal geometries (313 rings and 75 cuffs) and 29 reference-only entries. Table-derived dimensions distinguish the mating rod/cylinder designations from the actual free-state model envelope. Partial tables are clearly identified, and entries without a verified equivalent geometry are informational only, with source links and no Apply action.

The five original ring and seven cuff profiles remain; the new KN profile and standard-derived ring, cuff, wiper and individual packing elements supplement them. The browser, native apps and standalone SCAD use the same verified geometry where supported. The catalogue does not represent every standard or certification requirement. Historical standards, PTFE backup rings and safety-critical parts are provided only as dimensional references.

See [standards and limits](docs/STANDARDS.md) for coverage and primary scans.

## Features
- Five original ring profiles and seven original cuff profiles, plus source-linked standard-derived geometries; switch the cuff orientation with a single mirror control.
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

### Browser (offline)
After installing dependencies, run:
```sh
node build-web.mjs
```
The standalone HTML file is written to `release/`; no local server is needed to open it. Native Tauri/Android export paths are retained.

### Android
See [Android build instructions](android/README.md). Local signing keys remain outside this repository. An APK signed with a different key cannot update an existing installation.

## Tests

```sh
node --test tests/geometry.mjs tests/advanced-cuffs.mjs tests/bed-limits.mjs tests/cuff-compact.mjs tests/cuff-mirror-angle.mjs tests/cuff-profile-migration.mjs tests/cuff-two-angle.mjs tests/cuff-whole-angle.mjs tests/cuff-type2-tip.mjs tests/cuff-types-exports.mjs tests/cuff-exports.mjs tests/type2-auto-angle.mjs tests/browser-export.mjs tests/gost-cuff-presets.mjs tests/gost-reference.mjs tests/gost-rings.mjs tests/gost-special-rings.mjs tests/gost-special-seals.mjs tests/gost-profile-families.mjs
pnpm build
cargo test --locked --manifest-path src-tauri/Cargo.toml
```

The optional CAD/native parity tests also require OpenSCAD and a Rust sample executable. Configure OPENSCAD_BIN and RINGS_SAMPLE_BIN for these. UI tests need a running application and Chromium executable configured via CHROME_BIN or a CDP port. The optional direct-profile UI test (`tests/gost-profile-ui.mjs`) runs against the built offline HTML, using Playwright Core and a Chromium executable (`CHROMIUM`).

## Automated build artifacts
GitHub Actions runs checks and creates Windows, Linux and macOS package artifacts from the same source. Download artifacts from the successful workflow run under Actions. Version tags (v*) also attach the Windows installer and portable ZIP, Linux and macOS native packages to that tag's GitHub Release after all builds and tests pass. Native macOS CI output is not notarized. The workflow does not use or publish Android signing credentials.

## Source availability
The source is publicly visible. No open-source license has been assigned by the author yet; public visibility alone does not grant blanket permission for redistribution or modification.
