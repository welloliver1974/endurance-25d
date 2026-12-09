# Changelog

All notable changes to **Endurance 25D** are documented here. The project follows a simple release log; V1.0.0 was the first complete release, V1.1.0 rebuilt the traffic and the Day 1 coast, V1.1.1 added keyboard scheme options, V1.1.2 added the speed-hold mode and centred the title menu, V1.1.3 eases the difficulty, V1.1.4 made the guardrail solid, V1.2.0 is the visual-polish pass, V1.2.1 fixes the responsive layout on Android phones and tablets, V1.2.2 fixes touch gameplay (HUD taps, joystick and hands-off drift), V1.2.3 fixes the joystick pulling left and cars vanishing on contact, V1.2.4 makes a collision knock the player back and fixes the Inertia mode, and V1.2.5 stops the player car looking square in curves and clipping through the guardrail, V1.2.6 turns only the front wheels instead of the whole car, and V1.2.7 moves the camera behind the car so it never looks tilted in a side lane.

## [1.2.7] — 2026-12-09

### Fixed

- **Car no longer looks tilted in the side lanes:** the chase camera used to stay fixed at the centre of the road, so in a side lane the flat rear sprite was seen ~23° from the side (and ~40° at the guardrail) while showing 0% of the car's flank — read as the whole car angled towards its lane, even with hands off. The camera now follows the car laterally (smoothed, 0.18 s time constant) and aims at the same X, so the sprite is always seen straight from behind and the road slides during lane changes instead.

### Changed

- Version **1.2.7**, Android `versionCode` 14, new service-worker cache (`endurance-25d-v1.2.7-2026.12.09`). Physics, steering poses and FOV/shake behaviour unchanged.

### Verification

- `npx tsc --noEmit` — clean.
- `npm test` — **22/22** tests passed.
- Measured through CDP at 1280×800 (120 km/h, hands off, each lane centre): before, the car body sat 259 px left/right of screen centre in the side lanes and measured 77–79 px wide vs 88 px in the centre lane; after, the offset is at most 4 px in every lane and the rear-tyre span is identical (541–738 px) in all three.

### Artifacts

See `dist-builds/SHA256SUMS.txt` for the 1.2.7 hashes.

## [1.2.6] — 2026-12-08

### Fixed

- **Turning the wheel no longer turns the whole car:** the body never rotates or stretches with steering anymore. The curve-wide squash was removed, and the pose is driven by the smoothed steering input instead of lateral velocity.
- **Only the front wheels angle:** five poses were generated from the centre sprite by rotating just the front-wheel regions (−20°/−10°/0°/+10°/+20°), leaving every other pixel of the body identical. The old left/right sprites (which differed from the centre art only at the front wheels) were retired.

### Changed

- Version **1.2.6**, Android `versionCode` 13, new service-worker cache (`endurance-25d-v1.2.6-2026.12.08`) with the new pose sprites in the precache.

### Verification

- `npx tsc --noEmit` — clean.
- `npm test` — **22/22** tests passed (physics unchanged).
- Pixel comparison: each pose differs from the centre sprite only inside the front-wheel zones (y ≤ 125); the body below is identical.
- Visual check through Chrome DevTools Protocol at 914×411 with the keyboard held: full left lock shows an upright body with front wheels angled left; full right lock the same, mirrored. The guardrail clamp from 1.2.5 still applies.

### Artifacts

See `dist-builds/SHA256SUMS.txt` for the 1.2.6 hashes.

## [1.2.5] — 2026-12-08

### Fixed

- **Car no longer looks square in curves:** the flat sprite is no longer rotated like a card. The turn is shown by the angled side sprites (switched on earlier, with hysteresis so they do not flicker) plus a subtle width squash for weight shift.
- **Car no longer pokes through the guardrail:** the whole car (body, shadow, beam and tail lights) is visually clamped inside the rail, even though the physics limit is unchanged. The shadow was also narrowed so it does not cross the rail.

### Changed

- Version **1.2.5**, Android `versionCode` 12, new service-worker cache (`endurance-25d-v1.2.5-2026.12.08`).

### Verification

- `npx tsc --noEmit` — clean.
- `npm test` — **22/22** tests passed (physics unchanged).
- Visual check through Chrome DevTools Protocol at 914×411: with a strong lateral velocity the car stays upright and unrotated; at the guardrail limit the whole car body stays inside the rail.

### Artifacts

See `dist-builds/SHA256SUMS.txt` for the 1.2.5 hashes.

## [1.2.4] — 2026-12-08

### Fixed

- **Collision no longer destroys or shoves the car ahead:** the opponent keeps its lane, its speed and its place on the road (it only wobbles, with sparks and smoke). The player is the one who bounces back: a rear-end drops the player below the car's speed for 0.7 s (`KNOCKBACK_TIME`, `KNOCKBACK_SPEED_FACTOR`), the throttle cannot cancel it, and the gap opens again. The hit car is marked so it never scores a pass, and a solid-body clamp keeps it ahead through the contact.
- **Inertia now means inertia:** releasing the accelerator in **Inércia** keeps the current speed. The option previously applied engine braking, so the car slowed down even though Inércia was selected.
- **Segurar** is now the option that lets the car slow down after the pedal is released (it was the other way around).

### Changed

- `SpeedMode` is now `'inertia' | 'coast'` (was `'coast' | 'hold'`). Existing saves are migrated once (`speedModeV2`): a player who had Inércia selected keeps Inércia, now with the correct behaviour.
- The hit reaction fields were simplified: `hitDir` is gone, `hitTime` now drives only the wobble.

### Verification

- `npx tsc --noEmit` — clean.
- `npm test` — **22/22** tests passed, including rewritten collision tests (the car ahead stays active, in lane, at its speed; the player drops below it and the gap grows; no pass is scored) and speed-mode tests (Inércia keeps speed, Segurar bleeds it, braking still works). Densities: D1 178/150 · D2 240/220 · D3 234/220 · D4 230/220 · D5 226/220.
- Runtime through Chrome DevTools Protocol: an old save with Inércia selected migrates to `inertia`; the Settings buttons map Segurar → `coast` and Inércia → `inertia`; releasing the accelerator at 191 km/h in Inércia stayed at 191 after 2 s, while Segurar dropped 253 → 201 in 1.5 s; a forced rear-end left the car at `x=0`, lane 1, 55 km/h, active, with the gap growing 2.45 → 9.18 m and `carsPassed` unchanged.

### Artifacts

See `dist-builds/SHA256SUMS.txt` for the 1.2.4 hashes.

## [1.2.3] — 2026-12-08

### Fixed

- **Joystick pulling the car to the left:** the steering origin was clamped inward to the stick zone, but the direction was measured from the clamped origin. A thumb resting near the left edge of the screen therefore read as a permanent hard-left turn. The origin is now the real touch point, the knob is computed by the pure `stickFromDrag()` helper (36 px travel, 10% dead zone) and the ring/hint sit inside the zone. Touching the edge and holding GAS keeps the knob at `translateX(0px)` and the car straight.
- **Car sliding on curves with the steering released:** the lane assist now also cancels the centrifugal push when no steering is held and the car is on the road, so it settles in the lane instead of drifting into the guardrail.
- **Cars vanishing or being driven through on contact:** a hit car is no longer destroyed. It is shoved sideways (3.6 m/s for 1.1 s), wobbles, emits sparks and smoke, keeps its place on the road and is only recycled once it is behind the camera. It is marked as hit so it never awards a pass, and the player keeps the existing speed loss and screen shake.
- **Traffic cars cutting the player off:** a lane change (or a wall break) that would merge into the player's lane with a time-to-collision under 1.6 s is now refused, so opponents no longer appear directly in front of the player.

### Changed

- The density test driver now behaves like a competent human (250 km/h, decides only at lane centres, changes lane only with enough gap), so the simulation measures the playable road instead of masking traffic bugs.
- Version **1.2.3**, Android `versionCode` 10, new service-worker cache (`endurance-25d-v1.2.3-2026.12.08`). The service-worker cache string had stayed at 1.2.1 in the previous release and is corrected here.

### Verification

- `npx tsc --noEmit` — clean.
- `npm test` — **22/22** tests passed, including new tests for the joystick edge, the shoved (not destroyed) car with no pass scored, and the day densities (D1 181/150, D2 251/220, D3 229/220, D4 236/220, D5 239/220).
- Touch regression through Chrome DevTools Protocol at 914×411 and 780×360 (mobile, touch emulation): edge touch + GAS kept `knob translateX(0px)` and `x ≈ 0` while the speed rose; a forced collision kept the car active with `hitTime 1.1`, shoved it from x 0 to 2.1 m, and left `carsPassed` unchanged.
- `npm run build` succeeded.

### Artifacts

See `dist-builds/SHA256SUMS.txt` for the 1.2.3 hashes.

## [1.2.2] — 2026-12-08

### Fixed

- **Pause and sound unreachable on touch devices:** the full-screen `MobileControls` overlay sat above the HUD and swallowed every tap, so ❚❚ and 🔊 did nothing. The overlay is now `pointer-events: none` and only the joystick zone and the pedals capture input. Both HUD buttons also grew to a 44×40 px touch target.
- **Car drifting on its own:** the centrifugal force was applied at full strength even with the steering released, so the car slid into the guardrail on any curve. It now peaks at `1.2` instead of `5.0`, and a lane assist settles the car into the nearest lane when no steering is held. The assist is disabled while steering and weakened on ice/shoulder.
- **No real joystick:** the old "Drag" mode was a dashed circle on the left half of the screen. It is now a floating thumb stick: the ring appears under the finger, the knob follows the thumb, a 10% dead zone keeps the car steady, full lock is reached at 36 px, and releasing the stick re-centres the car.

### Changed

- **Joystick is the default touch control for everyone.** The setting is migrated once (`controlSchemeV2`) and remains switchable in Settings → Touch controls; existing "Buttons" choices are converted on first launch of 1.2.2.
- **Buttons mode** is still available and easier to hit: steering 84 px, brake 88 px, GAS 100 px. The `max-height: 520px` shrink rule that made them tiny was removed.
- Settings labels: "Drag" became **"Joystick"** (PT/EN) and the How-to-play touch line now describes the floating stick.
- Version **1.2.2**, Android `versionCode` 9, new service-worker cache (`endurance-25d-v1.2.2-2026.12.08`).

### Verification

- `npx tsc --noEmit` — clean.
- `npm test` — **20/20** tests passed, including a new hands-off test (200 km/h on a forced curve stays in lane, and deliberate steering still overrides the assist).
- `npm run build`, `npm run android:debug` and `npm run desktop:build` all succeeded.
- Touch regression driven through Chrome DevTools Protocol at 914×411 (mobile, touch emulation, 5 points): a real tap on ❚❚ opened the pause panel and a tap on 🔊 toggled mute (🔊 → 🔇); the floating stick appeared under the finger at the tap point (knob `translateX(46px)`), returned to centre on release; two simultaneous touches (GAS + stick) raised the speed from 0 to 163 km/h while the knob stayed at `translateX(44px)`.

### Artifacts

See `dist-builds/SHA256SUMS.txt` for the 1.2.2 hashes.

## [1.2.1] — 2026-12-08

### Fixed

- **Title screen on short screens:** the stage no longer clips its content. It scrolls when needed, centres the menu at every width and keeps the footer inside the viewport. Landscape phones up to 560 px tall switch to a two-column layout (brand left, menu right), and everything below 430 px tall gets an extra-compact pass.
- **Menu legibility:** the actions now sit on their own translucent panel, and the scrim is symmetric, so the buttons stay readable over the diorama instead of floating over bright scenery.
- **Panels (Settings, Practice, How to play, Records, Achievements, Pause/Result):** capped at the viewport height, with a fixed header (the back button is always reachable) and a scrollable body. Setting rows and segmented controls wrap; paddings tighten below 520 px and 390 px wide.
- **Rotation gate:** phones still ask to rotate from the title screen, but tablets keep a centred portrait menu. Once a race is running, portrait triggers the hint and pauses the clock; rotating or dismissing resumes it. This also fixes the footer and menu drifting into the corner on tablets.
- **Touch HUD and pedals:** a minimum 12–14 px gutter is enforced because the Android WebView reports `env(safe-area-inset-*)` as 0; the HUD compacts on screens shorter than 440 px so it no longer covers the road.

### Changed

- `AndroidManifest.xml` now sets `resizeableActivity="true"` (multi-window and Android 16 large-screen resizing).
- Version **1.2.1**, Android `versionCode` 8, new service-worker cache (`endurance-25d-v1.2.1-2026.12.08`).

### Verification

- `npx tsc --noEmit` — clean.
- `npm test` — **19/19** tests passed.
- `npm run build`, `npm run android:debug` and `npm run desktop:build` all succeeded.
- Layout measured in Chrome at 390×844, 640×360, 780×360, 844×390, 914×411, 1024×600, 1280×800, 600×960 and 800×1280 (title, Settings top/bottom, Practice, gameplay and pause).
- The 1.2.1 APK was installed on `Medium_Phone_API_36.1` (914×411 CSS, 420 dpi): the title menu measured 307–727 px, the footer 387–403 px and the Settings panel 31–401 px with no scroll overflow.

### Artifacts

See `dist-builds/SHA256SUMS.txt` for the 1.2.1 hashes.

## [1.2.0] — 2026-12-06

### Added

- **Car feedback:** brake lights that light up while braking (also by day), a contact shadow that stretches with speed, a short squash on impact, and smoothed steering lean.
- **Dust and sand kicked up** from the shoulder when driving off the asphalt, tinted by the biome (sand on the coast, snow in the storm, ground colour elsewhere).
- **Road surface detail:** wheel-wear tracks inside each lane and a wet sheen that fades in at dusk/night.
- **Scenery variety:** a fourth, farther hill layer, wildflowers along the verge, utility poles on the inland side, flapping birds, and animated neon signs in the city.
- **Coast detail:** a third distant foam line, a shimmering sun path on the water, and flapping seagulls over the beach.

### Changed

- Hill parallax factors rebalanced for the extra layer; each layer keeps its own colour from the biome palette.
- The city neon flickers softly and only shows at dusk/night.

### Verification

- `npx tsc --noEmit` — clean.
- `npm test` — **19/19** tests passed.
- `npm run android:debug` and `npm run desktop:build` rebuilt the 1.2.0 artifacts.
- Renders checked at 1280×800 for Day 1 (coast), Day 4 (city neon) and the title.

### Artifacts

See `dist-builds/SHA256SUMS.txt` for the 1.2.0 hashes.

## [1.1.4] — 2026-12-06

### Fixed

- **The guardrail now holds the car.** The rail was previously decorative: the car drove through it and stopped at an invisible wall 9 m from the centre. The lateral limit is now the rail itself (`GUARDRAIL_LIMIT = 6.15 − 0.9 = 5.25 m`), with the outward slide cancelled on contact.
- Contact scrapes a small amount of speed (`GUARDRAIL_SCRAPE_KEEP = 0.985`) with a 0.45 s cooldown, plus a light spark, shake and thud. The painted shoulder (5.0–5.25 m) is still reachable, so the shoulder speed cap remains meaningful.

### Verification

- `npx tsc --noEmit` — clean.
- `npm test` — **19/19** tests passed, including a new guardrail test (car never crosses the rail, speed drops a little, steering back works).
- `npm run android:debug` and `npm run desktop:build` rebuilt the artifacts.

### Artifacts

See `dist-builds/SHA256SUMS.txt` for the 1.1.4 hashes.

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
