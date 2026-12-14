# JDK 17, Android platform 36 and Build Tools 36, extracted under private/android-build.
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$root = Split-Path $PSScriptRoot -Parent
$sdk = Join-Path $root 'private/android-build'
$bt = Join-Path $sdk 'android-16'
$platform = Join-Path $sdk 'android-36/android.jar'
$jdk = (Get-ChildItem $sdk -Directory -Filter 'jdk-17*' | Select-Object -First 1).FullName
$work = Join-Path $sdk ([guid]::NewGuid().ToString())
$target = Join-Path $root 'public/hamood-clock.apk'
$key = Join-Path $sdk 'hamood-clock.p12'
$pass = Join-Path $sdk 'hamood-clock.pass'
New-Item -ItemType Directory -Force -Path "$work/res/drawable-nodpi","$work/classes" | Out-Null
Copy-Item -LiteralPath "$root/public/icon-192.png" -Destination "$work/res/drawable-nodpi/icon.png"
& "$bt/aapt2.exe" compile --dir "$work/res" -o "$work/resources.zip"
& "$bt/aapt2.exe" link -o "$work/unsigned.apk" -I $platform --manifest "$PSScriptRoot/AndroidManifest.xml" "$work/resources.zip"
& "$jdk/bin/javac.exe" -encoding UTF-8 -source 8 -target 8 -bootclasspath "$bt/core-lambda-stubs.jar;$platform" -d "$work/classes" "$PSScriptRoot/MainActivity.java"
& "$jdk/bin/jar.exe" cf "$work/classes.jar" -C "$work/classes" .
& "$jdk/bin/java.exe" -cp "$bt/lib/d8.jar" com.android.tools.r8.D8 --min-api 26 --lib $platform --output $work "$work/classes.jar"
& "$jdk/bin/jar.exe" uf "$work/unsigned.apk" -C $work classes.dex
& "$bt/zipalign.exe" -f -p 4 "$work/unsigned.apk" "$work/aligned.apk"
if (!(Test-Path -LiteralPath $key)) {
    if (Test-Path -LiteralPath $pass) { throw "Check the existing signing files before generating another key." }
    [IO.File]::WriteAllText($pass, [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32)))
    & "$jdk/bin/keytool.exe" -genkeypair -alias hamoodclock -keyalg RSA -keysize 3072 -validity 10000 -keystore $key -storetype PKCS12 -storepass:file $pass -dname "CN=Hamood Day Clock"
}
& "$jdk/bin/java.exe" -jar "$bt/lib/apksigner.jar" sign --ks $key --ks-pass "file:$pass" --ks-key-alias hamoodclock --v4-signing-enabled false --out "$work/release.apk" "$work/aligned.apk"
& "$jdk/bin/java.exe" -jar "$bt/lib/apksigner.jar" verify --verbose "$work/release.apk"
& "$bt/aapt2.exe" dump permissions "$work/release.apk"
Copy-Item -LiteralPath "$work/release.apk" -Destination $target -Force
Get-FileHash -LiteralPath $target
