# Nachtwache on Android (local debug APK)

This app packages the repository’s `web/` directory, not a hosted URL. The
launcher opens one private WebView document with a fixed HTTPS origin; all
served files come from APK assets. No INTERNET, camera, storage, analytics,
account, or speech-recognition permission is requested. Microphone permission
is optional and requested only when the page asks to record. The native
`Nacht.speak(text, voice)` and `Nacht.stop()` methods use an installed offline
German TTS voice. Fixed introductory phrases have bundled fallback audio; personalized names need a suitable device voice.

## Build on macOS

Use a JDK 17 installation and the Android SDK command-line tools. No Gradle,
Maven, npm, or AndroidX dependency is needed. In a configured developer shell:

```sh
export JAVA_HOME="$(brew --prefix openjdk@17)/libexec/openjdk.jdk/Contents/Home"
# Alternatively, for a registered JDK: export JAVA_HOME="$(/usr/libexec/java_home -v 17)"
export ANDROID_HOME="$HOME/Library/Android/sdk"
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$PATH"

# One-time SDK setup, if not already present; requires network and SDK licenses:
sdkmanager --sdk_root="$ANDROID_HOME" "platforms;android-35" "build-tools;35.0.0" "platform-tools"
# From the integrated repo root. This step itself needs no network:
./scripts/android-build.sh
```

The script compiles against API 35 (minimum API 26), packages and aligns the
APK, signs it with a local debug key, then verifies its signature. Output:
`android/build/nachtwache-debug.apk`. Keep the ignored `android/build/debug.p12`
to install upgrades without erasing progress. This key is for local testing,
not publishing. A fresh key changes the signature; builds are not byte-identical.

## Start a portrait phone on an Apple Silicon Mac

With the environment above and after accepting the Android SDK terms:

```sh
image="system-images;android-35;default;arm64-v8a"
sdkmanager --sdk_root="$ANDROID_HOME" emulator "$image"
echo no | avdmanager create avd --name Nachtwache35 --package "$image" --device pixel_4
"$ANDROID_HOME/emulator/emulator" -avd Nachtwache35
```

Leave this window open; use the commands below in another terminal once the
Android home screen appears. On Intel select an x86_64 image instead.

## Install, launch, verify

Connect a USB-debugging-enabled phone, or start an API 26+ emulator with a
current Android System WebView. With one connected device:

```sh
adb devices
adb install -r android/build/nachtwache-debug.apk
adb shell am start -n dev.nachtwache.app/.MainActivity
```

1. In airplane mode, cold-launch, finish onboarding and one exercise. Confirm
   images, CSS, ES modules, and local navigation work.
2. Force-stop and relaunch; check that progress and language persist.
3. With German offline voice data installed, play both dialogue voices.
   Without it, verify lessons can still advance. No recognition service is used.
4. Tap record; deny permission, then continue the lesson. Grant microphone
   permission in Android settings, return, record and play a short sample.
   Confirm no camera prompt and no continuing capture after stopping recording.
5. In portrait, check controls are not obscured by system bars
   or keyboard. Background and reopen while audio is playing.

For multiple devices set `ANDROID_SERIAL`. Uninstalling or clearing app data
deletes the local journal; a matching-key `adb install -r` retains it.
