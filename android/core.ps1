$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
$env:CARGO_TARGET_DIR=Join-Path $out 'rust'
$toolchain="$ndk\toolchains\llvm\prebuilt\windows-x86_64\bin"
function Ensure-Success {if ($LASTEXITCODE -ne 0) {throw "Build error $LASTEXITCODE"}}
foreach($entry in @('arm64-v8a aarch64-linux-android aarch64-linux-android','armeabi-v7a armv7-linux-androideabi armv7a-linux-androideabi','x86_64 x86_64-linux-android x86_64-linux-android')){
  $abi,$target,$triple=$entry.Split(' ')
  cargo build --release --target $target --manifest-path "$PSScriptRoot\core\Cargo.toml"
  Ensure-Success
  $dest="$out\stage\lib\$abi"
  New-Item -ItemType Directory -Force $dest | Out-Null
  & "$toolchain\clang.exe" "--target=${triple}26" -shared -fPIC -O2 '-Wl,-z,max-page-size=16384' '-Wl,--exclude-libs,ALL' '-Wl,--no-undefined' '-Wl,-soname,librings.so' -s "$PSScriptRoot\bridge.c" "$env:CARGO_TARGET_DIR\$target\release\libringsmobile.a" -ldl -llog -lm -o "$dest\librings.so"
  Ensure-Success
}
