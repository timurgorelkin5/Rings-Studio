param([switch]$SkipRust,[string]$out='',[string]$WebDir='', [string]$ReferenceApk='')
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
Set-Location -LiteralPath $root
if (!$out) { $out=Join-Path $root 'build\android' }
elseif (![IO.Path]::IsPathRooted($out)) { $out=Join-Path $root $out }
$sdk=if ($env:ANDROID_HOME){$env:ANDROID_HOME}else{$env:ANDROID_SDK_ROOT}
$ndk=$env:ANDROID_NDK_HOME
if (!$sdk -or !$ndk -or !$env:JAVA_HOME){throw 'Set ANDROID_HOME (or ANDROID_SDK_ROOT), ANDROID_NDK_HOME and JAVA_HOME first.'}
$env:Path="$env:JAVA_HOME\bin;$env:Path"
$bt="$sdk\build-tools\36.0.0"
$platform="$sdk\platforms\android-35\android.jar"
function Assert-BuildStep { if ($LASTEXITCODE -ne 0){throw "Ошибка сборки $LASTEXITCODE"} }
$manifestFile=Join-Path $PSScriptRoot 'AndroidManifest.xml'
[xml]$manifest=Get-Content -LiteralPath $manifestFile -Raw
$version=$manifest.manifest.GetAttribute('versionName','http://schemas.android.com/apk/res/android')
if($version -notmatch '^\d+\.\d+\.\d+$'){throw 'Неверная версия в манифесте'}
$apk=Join-Path $root "release\Rings-Studio-$version-Android.apk"
if(Test-Path -LiteralPath $apk){throw 'Эта версия APK уже существует. Увеличьте версию, чтобы не перезаписывать дистрибутив.'}
# Automatically select the previous APK so an existing installation remains updatable.
if(!$ReferenceApk){
  $older=Get-ChildItem -LiteralPath "$root\release" -Filter 'Rings-Studio-*-Android.apk' -File -ErrorAction SilentlyContinue |
    Where-Object {$_.Name -match '^Rings-Studio-(\d+\.\d+\.\d+)-Android\.apk$' -and [version]$Matches[1] -lt [version]$version} |
    Sort-Object -Descending -Property {[version]($_.Name -replace '^Rings-Studio-','' -replace '-Android\.apk$','')} |
    Select-Object -First 1
  if($older){$ReferenceApk=$older.FullName}
}
if($ReferenceApk){$ReferenceApk=(Resolve-Path -LiteralPath $ReferenceApk).Path}
function Get-VerifiedCertificateDigest([string]$file){
  $result=& "$bt\apksigner.bat" verify --verbose --print-certs "$file" 2>&1
  Assert-BuildStep
  $match=[regex]::Match(($result -join "`n"),'(?mi)^Signer #1 certificate SHA-256 digest:\s*([0-9a-f]{64})\s*$')
  if(!$match.Success){throw 'Не удалось проверить сертификат APK'}
  return $match.Groups[1].Value.ToLowerInvariant()
}
$previousCertificate=if($ReferenceApk){Get-VerifiedCertificateDigest $ReferenceApk}else{''}
if(!$SkipRust){& "$PSScriptRoot\core.ps1"}
$abis=@('arm64-v8a','armeabi-v7a','x86_64')
foreach($abi in $abis){
  if(!(Test-Path -LiteralPath "$out\stage\lib\$abi\librings.so" -PathType Leaf)){throw "Нет библиотеки $abi"}
}
# Reusing native libraries is allowed only if the caller confirmed native source
# equivalence. Verify their bytes against the already signed reference as well.
if($SkipRust){
  if(!$ReferenceApk){throw 'Для -SkipRust нужен предыдущий проверенный APK (-ReferenceApk)'}
  $referenceZip=[IO.Compression.ZipFile]::OpenRead($ReferenceApk)
  try{
    foreach($abi in $abis){
      $entry=$referenceZip.GetEntry("lib/$abi/librings.so")
      if(!$entry){throw "В предыдущем APK нет библиотеки $abi"}
      $stream=$entry.Open();$sha=[Security.Cryptography.SHA256]::Create()
      try{$expected=[Convert]::ToHexString($sha.ComputeHash($stream))}finally{$sha.Dispose();$stream.Dispose()}
      $actual=(Get-FileHash -LiteralPath "$out\stage\lib\$abi\librings.so" -Algorithm SHA256).Hash
      if($expected -ne $actual){throw "Библиотека $abi отличается от предыдущего APK; пересоберите Rust"}
    }
  }finally{$referenceZip.Dispose()}
}
$build=Join-Path $out ("apk-"+[guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Force "$build\classes","$build\res\drawable","$build\dex","$root\release" | Out-Null
if(!$WebDir){
  $oldMobile=$env:VITE_MOBILE
  try {
    $env:VITE_MOBILE='1'
    # Use already installed local JS tools instead of downloading or invoking a global pnpm.
    & node node_modules/typescript/bin/tsc --noEmit
    Assert-BuildStep
    & node node_modules/vite/bin/vite.js build --outDir "$build\www" --target chrome105
    Assert-BuildStep
  }finally{$env:VITE_MOBILE=$oldMobile}
  $WebDir="$build\www"
}
$WebDir=(Resolve-Path -LiteralPath $WebDir).Path
if(!(Test-Path -LiteralPath (Join-Path $WebDir 'index.html') -PathType Leaf)){throw 'В WebDir отсутствует index.html'}
Copy-Item -LiteralPath src-tauri\icons\icon.png -Destination "$build\res\drawable\icon.png"
& "$bt\aapt2.exe" compile --dir "$build\res" -o "$build\res.zip"
Assert-BuildStep
# Do not pass -A on Windows: AAPT2 can encode nested asset names with literal
# backslashes, which AssetManager cannot open via a URL's POSIX path.
& "$bt\aapt2.exe" link -I $platform --manifest "$manifestFile" -o "$build\app.apk" "$build\res.zip"
Assert-BuildStep
$webEntries=@{}
$webFiles=Get-ChildItem -LiteralPath $WebDir -Recurse -File
$zip=[IO.Compression.ZipFile]::Open("$build\app.apk",[IO.Compression.ZipArchiveMode]::Update)
try{
  foreach($file in $webFiles){
    $relative=[IO.Path]::GetRelativePath($WebDir,$file.FullName).Replace([char]92,[char]47)
    if($relative -notmatch '^[a-zA-Z0-9_./-]+$' -or $relative.Contains('..') -or $relative.StartsWith('/')){throw "Неподдерживаемый путь web-ресурса: $relative"}
    $name="assets/$relative"
    if($webEntries.ContainsKey($name) -or $zip.GetEntry($name)){throw "Повтор web-ресурса: $name"}
    $entry=$zip.CreateEntry($name,[IO.Compression.CompressionLevel]::Optimal)
    $from=[IO.File]::OpenRead($file.FullName);$to=$entry.Open()
    try{$from.CopyTo($to)}finally{$to.Dispose();$from.Dispose()}
    $webEntries[$name]=(Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash
  }
}finally{$zip.Dispose()}
# WebView loads /assets/... from the APK's assets/ root. Check every source
# asset and every index.html URL by exact archive-entry name, not a local path.
function Assert-ApkAssets([string]$file){
  $checked=[IO.Compression.ZipFile]::OpenRead($file)
  try{
    $exact=[Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
    foreach($e in $checked.Entries){
      if($e.FullName.Contains([char]92)){throw "Обратный слеш в APK: $($e.FullName)"}
      if(!$exact.Add($e.FullName)){throw "Повтор файла в APK: $($e.FullName)"}
    }
    foreach($name in $webEntries.Keys){
      if(!$exact.Contains($name)){throw "В APK отсутствует web-ресурс: $name"}
      $from=$checked.GetEntry($name).Open();$sha=[Security.Cryptography.SHA256]::Create()
      try{$actual=[Convert]::ToHexString($sha.ComputeHash($from))}finally{$sha.Dispose();$from.Dispose()}
      if($actual -ne $webEntries[$name]){throw "Изменён web-ресурс $name"}
    }
    foreach($match in [regex]::Matches([IO.File]::ReadAllText((Join-Path $WebDir 'index.html')),'(?i)\b(?:src|href)=["'']([^"'']+)["'']')){
      $url=$match.Groups[1].Value
      if($url.StartsWith('/')){$url=$url.Substring(1)}
      if($url.StartsWith('./')){$url=$url.Substring(2)}
      if(!$exact.Contains("assets/$url")){throw "URL $url из index.html отсутствует в APK"}
    }
  }finally{$checked.Dispose()}
}
Assert-ApkAssets "$build\app.apk"
Assert-BuildStep
javac -encoding UTF-8 --release 8 -classpath $platform -d "$build\classes" "$PSScriptRoot\Studio.java"
Assert-BuildStep
jar cf "$build\classes.jar" -C "$build\classes" .
Assert-BuildStep
& "$bt\d8.bat" --release --min-api 26 --lib $platform --output "$build\dex" "$build\classes.jar"
Assert-BuildStep
# Include only the three supported ABI payloads.
jar uf "$build\app.apk" -C "$build\dex" classes.dex -C "$out\stage" lib/arm64-v8a/librings.so -C "$out\stage" lib/armeabi-v7a/librings.so -C "$out\stage" lib/x86_64/librings.so
Assert-BuildStep
& "$bt\zipalign.exe" -P 16 -f 4 "$build\app.apk" "$build\aligned.apk"
Assert-BuildStep
$dir="$env:LOCALAPPDATA\RingsStudioSigning"
New-Item -ItemType Directory -Force $dir | Out-Null
$store="$dir\rings.p12"
$secret="$dir\password.dpapi"
if($ReferenceApk -and (!(Test-Path -LiteralPath $store) -or !(Test-Path -LiteralPath $secret))){throw 'Для обновления необходим исходный ключ и доступ к нему'}
if(!(Test-Path -LiteralPath $secret)){
 if(Test-Path -LiteralPath $store){throw 'Нужен пароль существующего ключа'}
 $bytes=New-Object byte[] 32
 [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
 ConvertTo-SecureString ([Convert]::ToBase64String($bytes)) -AsPlainText -Force | ConvertFrom-SecureString | Set-Content -LiteralPath $secret
}
$env:RINGS_PASS=[Net.NetworkCredential]::new('',(Get-Content -LiteralPath $secret|ConvertTo-SecureString)).Password
try{
 if(!(Test-Path -LiteralPath $store)){
  keytool -genkeypair -alias rings -keyalg RSA -keysize 3072 -validity 12000 -storetype PKCS12 -keystore $store -storepass:env RINGS_PASS -dname 'CN=Rings Studio Android'
  Assert-BuildStep
 }
 & "$bt\apksigner.bat" sign --v4-signing-enabled false --ks $store --ks-key-alias rings --ks-pass env:RINGS_PASS --out "$build\release.apk" "$build\aligned.apk"
 Assert-BuildStep
 $certificate=Get-VerifiedCertificateDigest "$build\release.apk"
 if($previousCertificate -and $certificate -ne $previousCertificate){throw 'Сертификат APK отличается от предыдущего выпуска; обновление не опубликовано'}
 Assert-ApkAssets "$build\release.apk"
 & "$bt\zipalign.exe" -c -P 16 4 "$build\release.apk"
 Assert-BuildStep
 if(Test-Path -LiteralPath $apk){throw 'Файл выпуска уже существует'}
 Copy-Item -LiteralPath "$build\release.apk" -Destination $apk
 Get-Item -LiteralPath $apk
}finally{Remove-Item Env:RINGS_PASS -ErrorAction SilentlyContinue}
