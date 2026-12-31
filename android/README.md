# Android build

Android 8.0 (API 26) or later; a current Chrome-based Android System WebView with WebGL 2 is required. The build includes arm64-v8a, armeabi-v7a and x86_64. The app does not request Internet permission.

## Requirements

- Windows PowerShell, Node.js 24+, pnpm 11 and Rust.
- Android SDK platform API 35, build-tools 36.0.0, Android NDK and JDK.
- Set ANDROID_HOME (or ANDROID_SDK_ROOT), ANDROID_NDK_HOME, and JAVA_HOME to your installations.
- Install Rust targets: aarch64-linux-android, armv7-linux-androideabi, and x86_64-linux-android.

From the repository root:

```powershell
pnpm install --frozen-lockfile
rustup target add aarch64-linux-android armv7-linux-androideabi x86_64-linux-android
./android/build.ps1
```

The APK is written to `release/`. The script stores a new local signing key and protected password in the Windows user's local signing directory when no previous release is specified. Never commit the keystore or password. A local APK built with a newly generated key will not update an installation signed by the original publisher. Provide an existing authorized signing key and matching reference APK for updates; the script verifies the signer.

## Usage

Use a finger to rotate the model and two fingers to zoom or pan. Select a printer and profile, adjust dimensions, hide the bed for underside inspection, and export via the document picker. A JSON preset can be transferred between desktop and Android.

This is a geometry-prototyping tool, not a brake or pressure seal certification system. Check printability and actual material characteristics independently.
