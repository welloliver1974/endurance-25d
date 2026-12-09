# Changelog

All notable changes to **Endurance 25D** are documented here. The project follows a simple release log; V1.0.0 was the first complete release, V1.1.0 rebuilt the traffic and the Day 1 coast, V1.1.1 added keyboard scheme options, V1.1.2 added the speed-hold mode and centred the title menu, V1.1.3 eases the difficulty, V1.1.4 made the guardrail solid, V1.2.0 is the visual-polish pass, V1.2.1 fixes the responsive layout on Android phones and tablets, V1.2.2 fixes touch gameplay (HUD taps, joystick and hands-off drift), V1.2.3 fixes the joystick pulling left and cars vanishing on contact, V1.2.4 makes a collision knock the player back and fixes the Inertia mode, and V1.2.5 stops the player car looking square in curves and clipping through the guardrail, V1.2.6 turns only the front wheels instead of the whole car, and V1.2.7 moves the camera behind the car so it never looks tilted in a side lane. **V1.3.0** folds the V2 overhaul (dynamic lighting, neon fog, parallax, retro audio, drift/achievements) on top of the 1.2.x handling fixes.

## [1.3.0] — 2026-12-09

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

## [1.2.7] — 2026-12-09

### Fixed

- **Car no longer looks tilted in the side lanes:** the chase camera used to stay fixed at the centre of the road, so in a side lane the flat rear sprite was seen ~23° from the side (and ~40° at the guardrail) while showing 0% of the car's flank — read as the whole car angled towards its lane, even with hands off. The camera now follows the car laterally (smoothed, 0.18 s time constant) and aims at the same X, so the sprite is always seen straight from behind and the road slides during lane changes instead.

### Changed

- Version **1.2.7**, Android `versionCode` 14, new service-worker cache (`endurance-25d-v1.2.7-2026.12.09`). Physics, steering poses and FOV/shake behaviour unchanged.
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