#!/usr/bin/env bash
# Build the bundled web app using only the installed JDK and Android SDK.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Library/Android/sdk}}"
bt="$sdk/build-tools/35.0.0"
platform="$sdk/platforms/android-35/android.jar"
out="$root/android/build"
fail() { printf 'android-build: %s\n' "$*" >&2; exit 1; }
for tool in aapt2 d8 zipalign apksigner; do
    [[ -x "$bt/$tool" ]] || fail "Missing $bt/$tool (see android/README.md)"
done
[[ -f "$platform" ]] || fail "Missing $platform"
for tool in javac jar keytool zip unzip; do
    command -v "$tool" >/dev/null || fail "Missing $tool (see android/README.md)"
done
for asset in index.html app.mjs audio.mjs art.mjs course.mjs game.mjs style.css; do
    [[ -s "$root/web/$asset" ]] || fail "Missing web/$asset; build from the integrated checkout"
done
[[ -z "$(find "$root/web" -type l -print)" ]] || fail "Refusing to package symlinked assets"
mkdir -p "$out"
work="$(mktemp -d "$out/staging.XXXXXX")"
trap 'rm -rf "$work"' EXIT
mkdir "$work/classes" "$work/dex"
"$bt/aapt2" link -I "$platform" --manifest "$root/android/AndroidManifest.xml" \
    -A "$root/web" -o "$work/base.apk"
javac -encoding UTF-8 --release 8 -classpath "$platform" \
    -d "$work/classes" "$root/android/src/dev/nachtwache/app/MainActivity.java"
jar cf "$work/classes.jar" -C "$work/classes" .
"$bt/d8" --min-api 26 --lib "$platform" --output "$work/dex" "$work/classes.jar"
(cd "$work/dex" && zip -q "$work/base.apk" classes.dex)
"$bt/zipalign" -f 4 "$work/base.apk" "$work/aligned.apk"
key="$out/debug.p12"
if [[ ! -f "$key" ]]; then
    (umask 077; keytool -genkeypair -noprompt -keystore "$key" -storetype PKCS12 \
        -storepass android -keypass android -alias debug -keyalg RSA -keysize 2048 -validity 3650 \
        -dname "CN=Nachtwache Local Debug")
fi
"$bt/apksigner" sign --ks "$key" --ks-key-alias debug --ks-pass pass:android \
    --out "$work/nachtwache-debug.apk" "$work/aligned.apk"
"$bt/apksigner" verify --verbose "$work/nachtwache-debug.apk"
# DEX and modules must be present in the signed artifact, not just in staging.
unzip -tq "$work/nachtwache-debug.apk"
for entry in classes.dex assets/index.html assets/app.mjs assets/audio.mjs; do
    unzip -p "$work/nachtwache-debug.apk" "$entry" >/dev/null
done
mv "$work/nachtwache-debug.apk" "$out/nachtwache-debug.apk"
printf 'APK: %s/nachtwache-debug.apk\n' "$out"
