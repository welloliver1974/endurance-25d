# Endurance 25D

**Five days. 1,030 cars. One clock.**

A 2.5D low-poly arcade racing remaster with an original identity: rear-view #12 racer, deterministic traffic, day → sunset → night, snow, fog, ice, and a neon city finale. Runs as a PWA, an Android landscape app (Capacitor 8) and a Windows desktop app (Tauri 2).

![Day 1 — Blue Coast](docs/screenshots/day1.png)

## The game

- **Campaign:** 5 days. Day 1 asks for **150 cars in 85 s**; Days 2–5 ask for **220 cars in 90 s**.
- **The clock is the only enemy.** Passing cars fills the target; collisions cost speed, but never end the run.
- **Weather and light:** every day moves from daylight to sunset to night. Snow, fog and ice patches change grip and visibility.
- **Day 3** is the snow-and-sunset climb. **Day 4** leaves the open road for a city that runs from suburb to downtown, with dense fog, lit windows and street lamps. **Day 5** is the final snowstorm.
- **Night driving:** the player sprite keeps its baked headlight beams; opponents get additive red taillight glows. No dynamic light per car.
- **Modes:** Campaign, Endless (starts at Day 5, unlocks after the trophy) and Practice (any unlocked day, no records).
- **Meta:** local top-5 records, 6 achievements, trophy screen, PT-BR/EN menus, High/Light graphics, volume/mute, haptics, touch scheme (joystick or buttons).

| Day | Target | Time | Traffic | Hazard | Look |
|---|---|---|---|---|---|
| 1 | 150 | 85 s | 30–55 km/h | Light fog | Blue Coast, beach + ocean |
| 2 | 220 | 90 s | 35–60 km/h | Fog, ice | Red Ridge, sunset |
| 3 | 220 | 90 s | 35–65 km/h | Snow, ice | Frost Peak, snow at sunset |
| 4 | 220 | 90 s | 40–70 km/h | Dense fog, ice | Neon City, dusk → night |
| 5 | 220 | 90 s | 35–65 km/h | Snowstorm, fog, ice | Final Summit, night |

Traffic is a slow, constant-speed stream per day: the player is much faster, so overtakes are clean and no rolling wall forms. With the nominal 240 km/h run the headless simulation clears **192 / 250 / 246 / 241 / 246** cars (targets 150/220/220/220/220), all inside the clock.

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Accelerate | `W` / `↑` (per key scheme) | GAS (right) |
| Brake | `S` / `↓` (per key scheme) | BRAKE (right) |
| Steer | `A` `D` / `←` `→` (per key scheme) | Floating joystick on the left (or buttons) |
| Pause | `P` / `Esc` | Pause button |
| Mute | `M` | Speaker button |
| Confirm | `Enter` / `Space` | Tap |

Keyboard schemes (Settings → Keyboard):

- **WASD** (default): `A`/`D` steer, `W`/`S` accelerate/brake.
- **Arrows**: `←`/`→` steer, `↑`/`↓` accelerate/brake.
- **Hybrid**: `←`/`→` steer, `W`/`S` accelerate/brake.

Speed mode (Settings → Speed): **Coast** (default) slows the car when no pedal is held; **Hold** keeps the current speed until you accelerate or brake again.

On touch devices the default is the floating **Joystick**: touch anywhere in the lower-left area and the ring appears under your finger, drag to steer (10% dead zone, full lock at 36 px) and release to re-centre. Settings → Touch controls switches to **Buttons** if you prefer the large on-screen arrows. Releasing the steering never drags the car into the rail: a lane assist settles it into the nearest lane.

Gamepad and a virtual wheel are intentionally V1.2 stretch goals.

## Quick start

Requires **Node 20+** (tested on Node 26).

```bash
npm install
npm run dev
```

Open <http://localhost:3002>.

| Script | What it does |
|---|---|
| `npm run dev` | Next dev server on port 3002 |
| `npm run build` | Static export to `out/` |
| `npm run typecheck` | TypeScript, no emit |
| `npm test` | Deterministic engine + traffic suite (18 tests) |
| `node scripts/serve-out.mjs 3010` | Serve the exported build locally |
| `npm run android:sync` | Build web + sync Capacitor Android |
| `npm run android:debug` | Sync + build a debug APK |
| `npm run desktop:build` | Build the Tauri MSI and NSIS installers |

### Verification

```text
npm run typecheck   → clean
npm test            → 20/20 tests passed
npm run build       → static export, First Load JS 109 kB
```

The suite checks day targets and spacing, traffic density at nominal speed, a clean launch window, clock expiry, collision/offroad/ice behaviour, one pass per car, retry determinism, weather determinism, night tint ranges, large frame steps, same-lane spawn overlap, no three-lane wall, an open lane every 20 m and lane changes staying off on Days 1–2.

## Architecture

```
src/
  app/                 Next App Router shell, metadata, CSS
  components/
    game/              R3F scene: road, scenery, player, traffic, weather, HUD
    overlays/          Title, menus, pause, results, trophy, toasts
    GameShell.tsx      Hydration, input, orientation, SW registration
  game/                Pure deterministic engine (no React, no DOM)
    engine.ts          Fixed 60 Hz simulation and race rules
    traffic.ts         40-car pool, lanes, spawn/recycle, lane changes
    days.ts            Day table and derived spacing/rate
    weather.ts         Seeded weather director
    road.ts            Curve and lane geometry helpers
    palette.ts         Day/sunset/night palette and sprite tints
    input.ts           Keyboard + touch state
  store/gameStore.ts   Zustand: discrete game state + sanitized persistence
  utils/
    simBus.ts          Mutable 60 Hz bus (never mirrored into React state)
    soundEngine.ts     Procedural Web Audio (engine, skid, impacts, fanfare)
    textures.ts        Procedural glow/shadow/cloud textures
android/               Capacitor 8 native project
src-tauri/             Tauri 2 desktop shell
scripts/               Tests, icon/art generation, static server
docs/                  Build notes, QA evidence, reference art, screenshots
out/                   Static web build (git-ignored)
dist-builds/           Release artifacts (git-ignored)
```

The engine is pure TypeScript with a seeded `mulberry32` RNG. It writes high-frequency state to `simBus`; Zustand only receives discrete events. React does not re-render at 60 Hz. Retrying a day reuses the same seed.

## Builds

### Web / PWA

`npm run build` produces `out/`. Deploy it to any static host (root or sub-path; assets are exported with `assetPrefix: '.'`). `manifest.webmanifest`, `sw.js` and the icons live in `public/` and are copied into the export.

Offline behaviour is cache-first for build chunks, sprites and icons, with a network-first navigation fallback. The service worker only registers in production and is disabled inside the Capacitor/Tauri shells. Bump `CACHE_VERSION` in `src/utils/version.ts` and the `CACHE` constant in `public/sw.js` together when shipping.

### Android

```powershell
$env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr'
npm run android:debug
```

The APK lands at `android/app/build/outputs/apk/debug/app-debug.apk`. Run `npm run collect` to copy it to `dist-builds/Endurance-25D-<version>-debug.apk`.

The native project uses `sensorLandscape`, immersive system bars, keep-screen-on, `resizeableActivity="true"` and the `#050A14` background. Phones stay in landscape; Android 16 large screens keep the portrait menu, and any portrait race shows the rotate hint. See [docs/BUILD.md](docs/BUILD.md) for release signing.

### Windows

```powershell
npm run desktop:build
```

Artifacts:

- `dist-builds/Endurance-25D-<version>-windows-x64.msi`
- `dist-builds/Endurance-25D-<version>-windows-x64-setup.exe`
- `dist-builds/Endurance-25D-<version>-windows-x64-portable.exe`

The Tauri window opens centered at 1280×800 (minimum 960×600) with the `com.endurance25d.hd` identifier. WebView2 is required; the installer bootstrapper downloads it if missing.

## Toolchain used for V1.2.2

- Node 26.1.0 / npm 12.0.2
- Next.js 14.2.35, React 18.3.1, TypeScript 5.7
- three 0.169, @react-three/fiber 8.17, @react-three/drei 9.114
- Zustand 5.0
- Capacitor 8.6.3, Android SDK 36, JDK 21 (Android Studio JBR)
- Tauri 2.13.0, Rust 1.99.1, MSVC toolchain
- Windows 11, WebView2

## Assets and identity

- The five opponent sprites and the #12 player sprite come from the supplied prototype art and are kept unchanged.
- Glows, shadows, clouds, road, hills, trees, city windows, icons and OG art are procedural or generated by scripts.
- The reference spritesheet lives in `docs/reference/reference-spritesheet.png`, outside `public/`, and is never packaged.
- No file in `public/` has "enduro" in its name. The product name, package id, metadata and UI use **Endurance 25D** only.
- This is an original work inspired by classic arcade racing. It is not affiliated with or endorsed by any rights holder.

## Known limitations

- Android **release** APK/AAB and signed store delivery are intentionally not produced: no keystore is committed. Debug and portable builds are provided; signing steps are documented.
- Human playtesting (feel of the 5–15 s margin, difficulty curve) is still pending; the current evidence is deterministic simulation plus captured renders.
- Gamepad and virtual-wheel controls, iOS, multiplayer and online leaderboards are out of scope for V1.

See [CHANGELOG.md](CHANGELOG.md), [docs/QA.md](docs/QA.md) and [docs/PROJECT-STATUS.md](docs/PROJECT-STATUS.md) for the release record, evidence and the consolidated project log.
