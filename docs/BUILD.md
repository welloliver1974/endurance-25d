# Build guide

Endurance 25D shares one static web build across three targets:

| Target | Shell | Output |
|---|---|---|
| Web / PWA | Static export in `out/` | Any static host |
| Android | Capacitor 8 (`android/`) | Debug APK, optional signed release |
| Windows | Tauri 2 (`src-tauri/`) | MSI, NSIS setup, portable EXE |

## Prerequisites

| Tool | Version used | Notes |
|---|---|---|
| Node.js | 26.1.0 | Node 20+ is required |
| npm | 12.0.2 | Comes with Node |
| Java | JDK 21 | Use Android Studio's JBR; JDK 11 fails the Capacitor 8 build |
| Android SDK | 36 | Build-tools + platform-tools |
| Rust | 1.99.1 | MSVC toolchain (`stable-x86_64-pc-windows-msvc`) |
| WebView2 | Current | Bundled with Windows 11; installer can bootstrap it |
| WiX / NSIS | Auto | Tauri downloads the bundler tools on first build |

Set the Android environment for the current shell:

```powershell
$env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr'
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
```

`android/local.properties` is generated on the first Gradle build and is git-ignored.

### Troubleshooting the Android build

**`Android Gradle plugin requires Java 17 to run. You are currently using Java 11.`**

Gradle ignores whatever `java -version` prints: it reads `JAVA_HOME`. A stray
`C:\Program Files\Zulu\zulu-11-jre` in that variable wins over the JDK bundled with Android Studio.
Set it for the current shell (Android Studio ships JDK 21 in `jbr`):

```powershell
$env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr'
& "$env:JAVA_HOME\bin\java.exe" -version    # must print 21.x (17+ is the floor)
npm run android:debug
```

If the variable has to stick outside the shell, set it in *System Properties → Environment Variables*
and reopen the terminal — never rely on `java -version` succeeding, because `java` on `PATH` and
`JAVA_HOME` are independent and Gradle only reads the latter.

> [!warning] `call npm ...` is a CMD builtin — PowerShell rejects it
> In PowerShell, type the script directly: `npm run desktop:build`. The `call` prefix only exists in
> `cmd.exe` and produces `CommandNotFoundException`, which reads like a broken build but never ran
> anything.

## Web / PWA

```bash
npm install
npm run typecheck
npm test
npm run build
```

`next.config.mjs` uses `output: 'export'`, `assetPrefix: '.'` and unoptimized images, so `out/` can be hosted at the domain root or under a sub-path.

Serve the real export locally:

```bash
node scripts/serve-out.mjs 3010
# http://127.0.0.1:3010
```

Production checklist:

1. Serve over HTTPS (required for service workers and installation).
2. Verify `manifest.webmanifest` resolves and the 192/512/maskable icons load.
3. Install once, go offline, reload — the cached shell and sprites must still open.
4. Bump both cache versions on every release:
   - `CACHE_VERSION` in `src/utils/version.ts`
   - `CACHE` in `public/sw.js`
5. The service worker is skipped automatically on `capacitor://`, `file://` and `tauri.localhost`.

`metadataBase` currently points at the placeholder `https://endurance25d.app`. Replace it in `src/app/layout.tsx` when the production domain is known.

## Android (Capacitor 8)

### Debug

```powershell
$env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr'
npm run android:debug
```

The script runs `npm run build`, `cap sync android`, then `gradlew.bat assembleDebug`.

Output:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

> [!warning] The APK does NOT land in `dist-builds/` by itself
> Gradle writes to `android\app\build\outputs\apk\debug\app-debug.apk`, deep inside the
> android folder. Windows bundles land in `src-tauri\target\release\bundle\`. Collect both with
> versioned names in one step:
>
> ```powershell
> npm run collect          # or: npm run collect -- -Open
> ```
>
> That copies into `dist-builds/` as `Endurance-25D-<version>-debug.apk` (+ msi/setup/portable)
> and rebuilds `SHA256SUMS.txt`. `npm run android:build-all` does the Gradle build and the
> collection in one command.

Copy it to the release folder with a versioned name:

```powershell
Copy-Item android/app/build/outputs/apk/debug/app-debug.apk `
  dist-builds/Endurance-25D-$version-debug.apk
```

Install on a connected device or emulator:

```powershell
adb install -r dist-builds/Endurance-25D-$version-debug.apk
adb shell am start -n com.endurance25d.hd/.MainActivity
```

### Native configuration

- `capacitor.config.json`: `appId com.endurance25d.hd`, `webDir out`, `androidScheme https`, background `#050A14`.
- `AndroidManifest.xml`: `sensorLandscape`, `resizeableActivity=true`, single-task launch.
- `MainActivity.java`: keep-screen-on, edge-to-edge immersive bars, transient bars on swipe.
- `styles.xml` / `colors.xml`: `#050A14` window, status and navigation backgrounds.
- Launcher icons and splashes are generated from the PWA art by `scripts/make-android-art.ps1`. Re-run it after changing `public/icons/icon-512.png`, `icon-512-maskable.png` or `og-image.png`.

### Release signing

No keystore is committed. To produce a signed release:

1. Create a keystore outside the repository:

   ```powershell
   keytool -genkeypair -v -keystore "$env:USERPROFILE\endurance25d-release.jks" `
     -alias endurance25d -keyalg RSA -keysize 2048 -validity 10000
   ```

2. Create `android/keystore.properties` (git-ignored):

   ```properties
   storeFile=C:/Users/<you>/endurance25d-release.jks
   storePassword=...
   keyAlias=endurance25d
   keyPassword=...
   ```

3. Add a `signingConfigs.release` block and reference it from `buildTypes.release` in `android/app/build.gradle`, then run:

   ```powershell
   npm run android:release
   ```

Artifacts would be `android/app/build/outputs/apk/release/app-release.apk` and `android/app/build/outputs/bundle/release/app-release.aab`. Without a keystore, this release is intentionally marked as **blocked** — do not ship debug-signed builds to a store.

## Windows (Tauri 2)

```powershell
npm run desktop:build
```

The command runs the web build, compiles the Rust shell and bundles MSI + NSIS. First build downloads and compiles the Rust dependency graph (roughly 8 minutes on the reference machine); later builds are incremental.

Outputs (copied into `dist-builds/`):

```text
src-tauri/target/release/bundle/msi/Endurance 25D_1.2.2_x64_en-US.msi
src-tauri/target/release/bundle/nsis/Endurance 25D_1.2.2_x64-setup.exe
src-tauri/target/release/endurance-25d.exe
```

`src-tauri/tauri.conf.json` sets:

- identifier `com.endurance25d.hd`
- title `Endurance 25D`
- 1280×800 window, minimum 960×600, centered, resizable
- background `#050A14`
- bundle targets `msi` and `nsis`
- WebView2 download bootstrapper

Regenerate the desktop icon set after changing the app icon:

```powershell
npx tauri icon public/icons/icon-512.png
```

## Art scripts

```powershell
powershell -ExecutionPolicy Bypass -File scripts/make-icons.ps1
powershell -ExecutionPolicy Bypass -File scripts/make-android-art.ps1
```

- `make-icons.ps1` writes the PWA icons and OG image into `public/icons/`.
- `make-android-art.ps1` writes Android launcher icons and splash screens into `android/app/src/main/res/`.
- The reference spritesheet stays in `docs/reference/` and must never be copied to `public/`.

## Release folder and hashes

Create the checksums after copying the artifacts:

```powershell
Get-ChildItem dist-builds -File |
  Where-Object { $_.Name -ne 'SHA256SUMS.txt' } |
  ForEach-Object {
    $hash = (Get-FileHash $_.FullName -Algorithm SHA256).Hash.ToLower()
    "$hash  $($_.Name)"
  } | Set-Content dist-builds/SHA256SUMS.txt -Encoding ASCII
```

## Troubleshooting

| Symptom | Fix |
|---|---|
| Gradle fails with `invalid source release` or JDK errors | Point `JAVA_HOME` at the Android Studio JBR (JDK 21), not Zulu 11 |
| `SDK location not found` | Set `ANDROID_HOME`/`ANDROID_SDK_ROOT`, or create `android/local.properties` |
| `device is still booting` on install | Wait for `adb shell getprop sys.boot_completed` to return `1` |
| Tauri cannot find WebView2 | Install the Evergreen WebView2 Runtime; the NSIS bootstrapper can also fetch it |
| Service worker serves stale files | Bump both cache versions and hard-reload once |
| Icons look wrong after a Capacitor sync | Re-run `scripts/make-android-art.ps1` after changing source art |
