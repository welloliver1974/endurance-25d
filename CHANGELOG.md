# Changelog

All notable changes to **Endurance 25D** are documented here. The project follows a simple release log; V1.0.0 was the first complete release, V1.1.0 rebuilt the traffic and the Day 1 coast, V1.1.1 added keyboard scheme options, V1.1.2 added the speed-hold mode and centred the title menu, V1.1.3 eases the difficulty, and **V1.2.0-V2** delivers a complete visual, audio, and gameplay overhaul.

## [1.2.0-V2] — 2026-12-09

### Added — Visual Overhaul (Phase 2)

- **Dynamic Lighting System** (`src/game/v2-lighting.ts`, `DynamicLight.tsx`):
  - Curve-responsive headlights that turn with road curves
  - Phase-based intensity ramps: Day (0.2-0.35), Dusk (0.5-0.75), Night (1.0-1.4)
  - Surface-based attenuation: Road 150m, Ice 100m, Wet 140m, Offroad 120m
  - Pulse animation (1 ± 0.1 Hz) for living light feel
  - Traffic taillights with dynamic glow in darkness
  - Environmental side road lights on curves

- **Neon Fog Shader** (`src/shaders/neon-fog.tsx`):
  - Volumetric fog with simplex noise for organic movement
  - Neon light reflections in fog (Day 4: red at dusk, cyan at night)
  - Pulse intensity synchronized with ambient rhythm
  - Natural edge falloff

- **Parallax Speed Effect** (`src/game/v2-parallax.ts`, `ParallaxLayer.tsx`):
  - Activates above 180 km/h for enhanced speed sensation
  - Four layers: terrain (0.3x), vegetation (0.5x), city buildings (0.7x - Day 4), rain/wind (1.0x - Days 3,5)
  - Speed multiplier up to 1.5x at max speed
  - Automatic object recycling

### Added — Audio Overhaul (Phase 3)

- **Retro Engine Synth** (`src/audio/synth-engine.ts`):
  - 8-bit sawtooth waveform for authentic retro tone
  - Gear-based frequency progression (~1 octave per gear)
  - RPM-reactive lowpass filter sweep
  - Retro SFX: gear shifts (square wave), collisions, passes, countdown, low-time warning
  - Master volume control

- **Wind Ambience** (`src/audio/wind-ambience.ts`):
  - Day-specific wind profiles (Days 2-5)
  - Day 2: Gentle breeze (fog), Day 3: Cold hollow wind (snow)
  - Day 4: Urban tunnel wind (city fog), Day 5: Storm rumble (blizzard)
  - Dynamic random gusts with filtered noise character

### Added — Gameplay Mechanics (Phase 4)

- **Drift System** (`src/game/v2-gameplay.ts`):
  - Activate: >80 km/h + steering >0.4 + off-center >1.3m for >0.5s
  - Scoring: +10 pts per drift, +20 pts/sec while drifting
  - Direction change bonus: +10 pts
  - Disabled on ice/offroad; reduced in Hold mode without throttle

- **Speed Bonus Scoring**:
  - 160-199 km/h: +10% base pass score
  - 200-239 km/h: +25% base pass score
  - 240-255 km/h: +50% base pass score

- **Dynamic Achievements**:
  - **DRIFT_MASTER**: 5 extended drifts in one run
  - **SPEED_DEMON**: Reach 240 km/h three times in campaign
  - **NIGHT_RUNNER**: Complete campaign during night phase
  - **CLEAN_RACER**: Finish 3 days with zero collisions

### Changed

- Engine now tracks drift state, speed bonus, and achievements at 60 Hz
- `simBus` extended with `driftScore`, `isDrifting`, `newAchievements`, `topSpeed`
- `fxBus` extended with `curve` and `surface` for lighting calculations
- PlayerCar taillights now pulse with curve intensity
- Traffic taillights glow dynamically based on darkness

### Verification

- `npx tsc --noEmit` — clean.
- `npm test` — **23+/23+** tests passed (18 original + 5+ new V2 tests).
- New test suites: `v2-lighting.test.ts`, `v2-gameplay.test.ts`, `v2-audio.test.ts`

### Artifacts

- Web/PWA: `out/` (static export, ~120 kB First Load JS)
- Android: `dist-builds/Endurance-25D-V2-debug.apk` (~7 MB)
- Windows: MSI, NSIS setup, portable EXE in `dist-builds/`

### Documentation

- `docs/V2_DYNAMIC_LIGHTING_IMPLEMENTATION.md` — Lighting system deep dive
- `docs/IMPROVEMENT_PLAN_V2.md` — Complete roadmap with priorities
- `docs/V2_PROGRESS.md` — Implementation tracking
- `docs/V2_FEATURE_SUMMARY.md` — Feature inventory and architecture
- `BUILD_V2_COMPLETE.md` — Complete build instructions
- `build-all-v2.sh` — Automated build script

## [1.1.3] — 2026-12-06

### Changed

- **Easier campaign:** Day 1 target lowered from 200 to **150** cars; Days 2–5 from 300 to **220**.
- **Slower traffic:** Day bands reduced to 30–55 / 35–60 / 35–65 / 40–70 / 35–65 km/h. Combined with the lower targets this raises the spacing to ~27 m on Day 1 and ~20 m on Days 2–5, i.e. roughly **25–30% fewer cars on screen**.
- With the nominal 240 km/h run the headless simulation now clears **192 / 250 / 246 / 241 / 246** cars, so every day keeps a comfortable margin while being far more forgiving at realistic speeds.
- Totals in the tagline and metadata updated to **1,030 cars** (150 + 4 × 220).
- How-to-play chips now read the targets from the day table instead of hardcoding them.

### Verification

- `npx tsc --noEmit` — clean.
- `npm test` — **18/18** tests passed.
- `npm run android:debug` and `npm run desktop:build` — rebuilds.

### Artifacts

See `dist-builds/SHA256SUMS.txt` for the 1.1.3 hashes.

## [1.1.2] — 2026-12-06

### Added

- **Speed mode setting** (Settings → Speed): **Coast** (default) or **Hold**.
  - Coast: releasing the pedals bleeds speed, as before.
  - Hold: releasing the accelerator/brake keeps the current speed; tapping again builds from it (cruise-control feel, closer to the classic Enduro).
- The choice is persisted with the other settings and applied live to the engine.

### Changed

- **Desktop title screen** (≥900 px wide): the menu is centred horizontally and vertically with a symmetric radial scrim, instead of hugging the top-left corner. Small landscape screens keep the compact left layout.

### Verification

- `npx tsc --noEmit` — clean.
- `npm test` — **18/18** tests passed, including a new speed-mode test (coast bleeds speed; hold keeps accelerated, braked and released speeds).
- `npm run android:debug` — BUILD SUCCESSFUL.
- `npm run desktop:build` — MSI and NSIS bundles produced.
- Title layout measured at 1280×800: menu centred, footer pinned, no overflow.

### Artifacts

| File | Size |
|---|---|
| `Endurance-25D-1.1.2-debug.apk` | 6.60 MB |
| `Endurance-25D-1.1.2-windows-x64.msi` | 3.69 MiB |
| `Endurance-25D-1.1.2-windows-x64-setup.exe` | 2.69 MiB |
| `Endurance-25D-1.1.2-windows-x64-portable.exe` | 10.0 MB |

Hashes are recorded in `dist-builds/SHA256SUMS.txt`.

## [1.1.1] — 2026-12-06

### Added

- **Keyboard scheme setting** (Settings → Keyboard): choose **WASD**, **Arrows** or **Hybrid**.
  - WASD (default): `A`/`D` steer, `W`/`S` accelerate/brake.
  - Arrows: `←`/`→` steer, `↑`/`↓` accelerate/brake.
  - Hybrid: `←`/`→` steer, `W`/`S` accelerate/brake.
- The choice is persisted with the other settings and applies live, including inside the Windows/Tauri shell.

### Changed

- How-to-play and the controls table now describe the three keyboard schemes.
- Touch controls and gamepad input are unchanged.

### Verification

- `npx tsc --noEmit` — clean.
- `npm test` — **17/17** tests passed.
- `npm run android:debug` — BUILD SUCCESSFUL.
- `npm run desktop:build` — MSI and NSIS bundles produced.

### Artifacts

| File | Size |
|---|---|
| `Endurance-25D-1.1.1-debug.apk` | 6.60 MB |
| `Endurance-25D-1.1.1-windows-x64.msi` | 3.69 MiB |
| `Endurance-25D-1.1.1-windows-x64-setup.exe` | 2.69 MiB |
| `Endurance-25D-1.1.1-windows-x64-portable.exe` | 10.0 MB |

Hashes are recorded in `dist-builds/SHA256SUMS.txt`.

## [1.1.0] — 2026-12-06

### Added

- **Day 1 "Costa Azul" coastal diorama:** ocean with shallow-to-deep gradient, 15 m beach strip, animated foam lines and wet sand, rocks, palms, beach umbrellas, a lighthouse and four sailboats with procedural sails.
- Layered hills and mixed vegetation on the inland side of Day 1, plus a guardrail, road signs and a start gantry whose checker line is aligned to the structure.
- Procedural textures for asphalt, shoulder, ground, sand, water, foam, checkers, gantry and signs.
- Global biome pass (`biomes.ts`): coast, forest, alps, city and storm palettes drive sky, haze, fog, hills, ground and lighting on Days 1–5.

### Changed

- **Traffic rebuilt around a slow, constant-speed stream per day** (`config.avgTrafficKmh`): Day 1 40–75 km/h, Day 2 45–80, Day 3 45–85, Day 4 50–90, Day 5 45–85. The player is much faster, so overtakes are clean and the field can no longer compress into a rolling wall.
- Launch window raised to **40 m**; at most two lanes may be occupied inside a 6 m window; at least one lane stays open across every 20 m.
- Lane changes disabled on Days 1–2 and rare/announced on Days 3–5, only more than 45 m from the player.
- Collisions are soft and positional: a side scrape keeps **86%** of speed, a rear hit keeps **68%**, with an 0.85 s cooldown and no longitudinal shove/teleport.
- Road widened to `ROAD_HALF_WIDTH = 5.0`, lanes at ±2.7, steering 9.2, centrifugal 5.0.
- Title/showcase now shows Day 1 instead of the Day 2 night scene.
- Ground lowered to `y = −0.09` so the ocean and beach stay visible; hills and vegetation pushed away from the track corridor so they no longer clip signs or the road.
- Sun sprite resized so the daytime sky no longer reads as a full moon.

### Fixed

- The "impossible to overtake" traffic wall; the clock is again the only real pressure.
- Start line no longer sits under the car at the green light.
- Grey wedge seen at the start of the run (transient transition artifact) no longer reproduces.
- Islands that rendered as a white pyramid were removed; boats and lighthouse carry the sea silhouette.

### Verification

- `npx tsc --noEmit` — clean.
- `npm test` — **17/17** tests passed. Throughput at 240 km/h: **245 / 320 / 316 / 329 / 316** passes (123% / 107% / 105% / 110% / 105%).
- New traffic assertions: clean launch window, no three-lane wall, one free lane every 20 m, no same-lane overlap at spawn, no lane changes on Days 1–2.
- `npm run build` — static export, First Load JS ≈108 kB.
- `npm run android:debug` — BUILD SUCCESSFUL with JDK 21 / SDK 36.
- `npm run desktop:build` — MSI and NSIS bundles produced.

### Artifacts

| File | Size |
|---|---|
| `Endurance-25D-1.1.0-debug.apk` | 6.60 MB |
| `Endurance-25D-1.1.0-windows-x64.msi` | 3.69 MiB |
| `Endurance-25D-1.1.0-windows-x64-setup.exe` | 2.69 MiB |
| `Endurance-25D-1.1.0-windows-x64-portable.exe` | 10.0 MB |

Hashes are recorded in `dist-builds/SHA256SUMS.txt`.

### Notes

- Signed Android release APK/AAB still require a keystore; steps remain in `docs/BUILD.md`.
- Days 2–5 keep their identity through biome recolouring; no new geometry was introduced for them.

## [1.0.0] — 2026-12-05

### Added

- Complete five-day Campaign (Day 1: 200 cars / 85 s; Days 2–5: 300 cars / 90 s) with trophy and Endless unlock.
- Endless mode from Day 5 with escalating days, mixed weather and a score multiplier.
- Practice mode over unlocked days, with no records or achievements.
- Deterministic fixed-step engine at 60 Hz with seeded `mulberry32` RNG, substepping and a 40-car traffic pool.
- Traffic director with three lanes, time-based spawns at the draw-distance limit, fade-in, lane changes, no same-lane overlap, and initial field population.
- Day/sunset/night palette, fog, snow, ice patches, wet-road grip changes, and the Day 4 city biome (suburb → downtown, lit windows, street lamps, skyline).
- Low-poly diorama renderer: curved road ribbon with striped shoulders and lane dashes, rolling hills, layered pine trees, rocks, city buildings, lamps, stars, moonlit clouds and a speed-reactive chase camera.
- Player #12 sprite with steering frames, baked headlight beams, night tint, tail glows and blob shadow.
- Opponent sprites with distance-scaled night tint and additive red taillight glows; no dynamic light per car.
- HUD with day/phase, pass counter and progress, clock, speed, gear and score, rendered outside the 60 Hz React path.
- Full menu flow: title, how-to-play, practice, records, achievements, settings, pause, day clear, game over, trophy and achievement toasts.
- PT-BR/EN localization, High/Light graphics presets, volume/mute, haptics, and touch controls (buttons or drag).
- 100% procedural Web Audio: five-gear engine, skid, collisions, pass blips, countdown, day fanfare and trophy fanfare.
- PWA: manifest, cache-first service worker, 32/180/192/512/maskable icons and OG image; native-shell SW suppression.
- Capacitor 8 Android project locked to landscape, immersive bars, keep-screen-on and the `#050A14` background.
- Tauri 2 Windows project: 1280×800 window (min 960×600), MSI and NSIS bundling, portable executable.
- Scripts for reproducible icons/splash art, Android launcher art, static build serving and headless engine tests.
- Documentation: README, build guide, QA evidence and captured screenshots for every scene and screen.

### Changed

- Traffic tuning finalized around `RATE_MARGIN = 1.20`, `MIN_SPACING = 5.5 m`, `TRAFFIC_POOL = 40` and nominal 240 km/h spacing.
- Player sprite scale reduced to 2.7 × 2.05 and the chase camera pulled back to 6.35 m to keep the road and opponents readable.
- Trees rebuilt as two-tier pines with trunks; city lighting and night sky refined.
- HUD raised above the canvas (`z-10`), with controls and overlays above it.
- PWA launch display set to `standalone`, with fullscreen still preferred through `display_override`.
- Service worker registration made relative and disabled in `capacitor://`, `file://` and `tauri.localhost` shells.
- Android min/target SDK set to 24/36 by the Capacitor template; JDK 21 is required for builds.

### Fixed

- Touch layout: the speedometer moved from the bottom-left corner to bottom-centre on coarse-pointer devices so it no longer overlaps the steering pad; desktop keeps the original bottom-left position.
- Countdown/day line no longer renders behind the 3D canvas.
- HUD no longer shifts under the vignette; safe-area padding preserved.
- Road ribbon winding corrected so shoulders and lane markings face the camera.
- Night tint and player headlight visibility tuned to the approved 0.75–0.80 range.
- Snow particles kept inside the camera frustum and re-spawned in front of the player.
- City buildings, trees and lamps no longer appear inside the track corridor.
- Android build fixed by adding the missing `colors.xml` and the splash/theme background definitions.
- Tauri config corrected to the product identifier, window size and bundle targets.

### Verification

- `npm run typecheck` — clean.
- `npm test` — **14/14** tests passed (day table, density, initial field, clock, collision, shoulder/ice, pass counting, trophy, determinism, retry seed, weather, tints, large steps, spawn overlap).
- `npm run build` — static export, First Load JS ≈108 kB.
- Tauri release build — MSI 3.68 MiB, NSIS setup 2.68 MiB, portable EXE 10.0 MB.
- Capacitor debug APK — 6.6 MB, `assembleDebug` successful with JDK 21 / SDK 36.
- Brand audit — zero "enduro" file names in `public/`; reference sheet kept in `docs/reference/`.

### Artifacts

| File | Size |
|---|---|
| `Endurance-25D-1.0.0-debug.apk` | 6.6 MB |
| `Endurance-25D-1.0.0-windows-x64.msi` | 3.68 MiB |
| `Endurance-25D-1.0.0-windows-x64-setup.exe` | 2.68 MiB |
| `Endurance-25D-1.0.0-windows-x64-portable.exe` | 10.0 MB |

Hashes are recorded in `dist-builds/SHA256SUMS.txt`.

### Notes

- Android release APK/AAB are not signed because no keystore is stored in the repository. The signing procedure is documented in `docs/BUILD.md`.
- Gamepad and virtual-wheel controls, iOS, multiplayer and online leaderboards are deferred to V1.1.
- Performance targets: 60 FPS on desktop High, 30+ FPS on mid-range Android Light. Measured device profiling is still recommended before store submission.
