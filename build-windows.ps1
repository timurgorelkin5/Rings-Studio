param([switch]$InstallDependencies)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
if (!$env:CARGO_BUILD_JOBS) { $env:CARGO_BUILD_JOBS = '4' }
function Assert-ReleaseStep { if ($LASTEXITCODE -ne 0) { throw "Windows build failed: $LASTEXITCODE" } }
$localTools=@('node_modules/typescript/bin/tsc','node_modules/vite/bin/vite.js','node_modules/@tauri-apps/cli/tauri.js')
$missing=@($localTools|Where-Object {!(Test-Path -LiteralPath $_ -PathType Leaf)})
if ($InstallDependencies -or $missing.Count) {
    if (!(Get-Command pnpm -ErrorAction SilentlyContinue)) { throw 'Install pnpm and run pnpm install --frozen-lockfile first.' }
    & pnpm install --frozen-lockfile
    Assert-ReleaseStep
}
# Windows assets are produced in the default frontendDist, not a mobile staging
# directory. The explicit local JS tools also support this already provisioned,
# offline checkout where pnpm itself isn't on PATH.
$oldMobile=$env:VITE_MOBILE
$override=Join-Path ([IO.Path]::GetTempPath()) ('rings-win-'+[guid]::NewGuid().ToString('N')+'.json')
try {
    $env:VITE_MOBILE='0'
    & node node_modules/typescript/bin/tsc --noEmit
    Assert-ReleaseStep
    & node node_modules/vite/bin/vite.js build
    Assert-ReleaseStep
    [IO.File]::WriteAllText($override,'{"build":{"beforeBuildCommand":""}}',[Text.UTF8Encoding]::new($false))
    & node node_modules/@tauri-apps/cli/tauri.js build --bundles nsis --config $override
    Assert-ReleaseStep
} finally {
    $env:VITE_MOBILE=$oldMobile
    if(Test-Path -LiteralPath $override -PathType Leaf){Remove-Item -LiteralPath $override -Force}
}
