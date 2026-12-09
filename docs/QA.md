# QA and release evidence — Endurance 25D 1.2.7

This document records how the 1.2.7 build was verified. Commands were run on Windows 11 with Node 26.1.0, npm 12.0.2, Android SDK 36, JDK 21 (Android Studio JBR), Rust 1.99.1 and WebView2.

## Automated checks

| Check | Command | Result |
|---|---|---|
| Deterministic engine + traffic suite | `npm test` | **22/22 passed** |
| TypeScript | `npx tsc --noEmit` | clean, no diagnostics |
| Static web export | `npm run build` | success, `out/` |
| Android debug APK | `npm run android:debug` | `BUILD SUCCESSFUL`, APK 6.39 MB, `versionCode 14` / `versionName 1.2.7` |
| Windows bundles | `npm run desktop:build` | MSI 3.78 MiB, NSIS setup 2.78 MiB, portable EXE 9.64 MB |

## Chase camera verification (1.2.7)

Driven through CDP at 1280×800 with the dev-only `window.__endurance` hook: traffic disabled,
120 km/h, hands off, car placed at each lane centre (-2.7 / 0 / +2.7 m) and left to settle for
over 1.1 s so the smoothed follow converged. Measured from the screenshots (white/red body
columns between y 460-570; rear-tyre span at y=545):

| Lane | Before (1.2.6) | After (1.2.7) |
|---|---|---|
| Left (-2.7 m) | centre offset -259 px, body 79 px wide | offset +4 px; tyre span 541-738 px |
| Centre (0 m) | offset -1.5 px, body 88 px wide | offset -1.5 px; tyre span 541-738 px |
| Right (+2.7 m) | centre offset +259 px, body 77 px wide | offset -1.5 px; tyre span 541-738 px |

The car has the same size and screen position in every lane: the sprite is always seen straight
from behind, and the road slides during lane changes instead of the car appearing tilted.

The steering-pose evidence below (1.2.6) still applies.

## Steering pose verification (1.2.6)

Poses were generated from the centre sprite by rotating only the front-wheel regions
(−20°/−10°/0°/+10°/+20°). A pixel diff against the centre sprite confirms every pose differs
only inside the front-wheel zones (y ≤ 125 of 256); the body is identical.

Driven through the Chrome DevTools Protocol at 914×411 with real keyboard events (W held for
speed, A/D for full lock):

| Check | Evidence |
|---|---|
| Full left lock | Body upright and unrotated; both front wheels angled left |
| Full right lock | Body upright; front wheels angled right; car clamped inside the guardrail |

The 1.2.5 evidence below still applies to the guardrail clamp.


## Player car pose verification (1.2.5)

Checked visually through the Chrome DevTools Protocol at 914×411, with poses driven through the dev-only `window.__endurance` hook.

| Check | Evidence |
|---|---|
| Curve | Strong lateral velocity (`playerVelX -3` at 180 km/h): the car stays upright, no card rotation; the angled sprite and a subtle width squash carry the turn |
| Guardrail | Physics at the rail limit (`playerX 5.25`): the whole car body, shadow and lights stay inside the rail (visual clamp at `GUARDRAIL_EDGE - 1.2`) |

The 1.2.4 evidence below still applies to collision and speed modes.


## Collision and speed-mode verification (1.2.4)

Driven through the Chrome DevTools Protocol against the dev server at 914×411 with touch emulation. The engine was read through the dev-only `window.__endurance` hook.

| Check | Evidence |
|---|---|
| Inertia/Hold migration | Old save with Inércia (`speedMode: 'coast'`) loaded as `inertia`, `speedModeV2 true`, engine `inertia` |
| Settings mapping | Tapping **Segurar** set `coast`; tapping **Inércia** set `inertia` |
| Inércia | Released the accelerator at **191.4 km/h**; after 2 s still **191.4 km/h** |
| Segurar | Released at **252.7 km/h**; after 1.5 s **201.2 km/h** |
| Collision | Forced rear-end: player dropped to **30.3 km/h** (car at 55), car stayed `active`, lane 1, `x=0`, 55 km/h, `counted true`; after 0.67 s the gap grew **2.45 → 9.18 m** and `carsPassed` did not change |

The 1.2.3 evidence below still applies to the joystick edge and HUD targets.


## Touch gameplay verification (1.2.3)

Driven through the Chrome DevTools Protocol against the dev server, with `mobile: true`, `setTouchEmulationEnabled` (5 points) and real `Input.dispatchTouchEvent` events. The engine was read through the dev-only `window.__endurance` hook.

| Check | Evidence |
|---|---|
| Joystick edge (914×411) | Touch at x=28 (zone starts at 20) + GAS held: knob stayed `translateX(0px)`, car stayed at `x≈0` (`vx -0.006`) while the speed rose 112 → 255 km/h |
| Joystick edge (780×360) | Same check: knob `translateX(0px)`, `x=0.01`, speed 112 → 208 km/h |
| HUD targets | `.hud-icon-btn` measured **44×40 px** at both sizes |
| Collision shove | Forced hit: car stayed `active`, `hitTime 1.1`, `hitDir 1`, `counted true`, shoved x 0 → 1.08 → 2.10 m, recycled only at `distanceAhead -2.08` |
| No pass scored | `carsPassed` was 3 before and 3 after the hit |
| Density | D1 181/150 · D2 251/220 · D3 229/220 · D4 236/220 · D5 239/220 |

The 1.2.2 evidence below still applies to the HUD overlay, the floating stick and the pause/mute taps.


## Touch gameplay verification (1.2.2)

Driven through the Chrome DevTools Protocol against the production export, at 914×411 with `mobile: true`, `setTouchEmulationEnabled` (5 points) and real `Input.dispatchTouchEvent` taps — no synthetic `click()` for the controls.

| Check | Evidence |
|---|---|
| Pause reachable by touch | `.hud-icon-btn` "Pausado" measured **44×40 px**; `elementFromPoint` returned the button (not the controls overlay); a touch tap opened the panel (`PAUSADO / CONTINUAR / REPETIR DIA …`) |
| Sound reachable by touch | `elementFromPoint` returned the speaker button; a touch tap flipped it from 🔊 (`Mute`) to 🔇 (`Unmute`) |
| Floating stick | Tap at (92, zone bottom −92) placed the base exactly under the finger (`left 92px`, `top 141.7px`), the knob followed to `translateX(36px)` (full lock, inside the 128 px ring) past the 10% dead zone, and the hint faded (`opacity 0`) |
| Re-centre on release | Base lost `.active`, knob returned to `translateX(0px)` |
| Multitouch | GAS + stick held together: speed climbed **0 → 163 km/h** while the knob stayed at `translateX(36px)` |
| Hands-off drift | New engine test: Day 1, hold mode, 200 km/h, `curve` forced to 1.2 for 8 s — drift stays under 0.9 m and lateral speed under 0.8 m/s; steering −1 still moves the car more than 0.8 m |

The overlay fix is structural: `MobileControls` is `pointer-events-none` and only `.touch-stick-zone` and the `touch-btn` pedals opt back in with `pointer-events-auto`, so the HUD at `z-10` keeps receiving taps.

The packaged APK was inspected without an emulator boot: `aapt dump badging` reports `versionCode='9'`, `versionName='1.2.2'`, and the bundled assets contain the new floating-stick markup (`touch-stick-base`) and the `1.2.2 / 2026.12.08` cache string in `page-*.js` and `sw.js`.


The test suite covers the day table (targets, durations, spacing and nominal-speed pass rates), initial field population, clock expiry, collision and shoulder/ice behaviour, one pass per car, day-clear and trophy transitions, RNG determinism, retry-seed reuse, deterministic weather, night tint ranges, large frame steps, same-lane spawn overlap, no three-lane wall, an open lane every 20 m, and lane changes staying off on Days 1–2.

Keyboard gating was verified deterministically in Node for all three schemes (WASD, Arrows, Hybrid): the active scheme's keys drive steer/throttle/brake, the inactive scheme's keys are ignored, and touch input still works in every scheme. The Settings segmented control and the persisted `keyScheme` value were checked in the static web build.

Speed mode was verified by the new engine test: in `coast` the car bleeds speed with no pedal held; in `hold` it keeps the speed after accelerating, after releasing, and after braking. The Settings control and the persisted `speedMode` value were checked in the static web build.

Title layout was measured at 1280×800 in the static build: the menu block is centred both axes (x≈484–795 of 1280, y≈159–641 of 800), the footer stays at the bottom and the page does not overflow.

The guardrail test drives hard right at 200 km/h with an empty road and hold mode: the car never crosses `GUARDRAIL_LIMIT` (5.25 m), its speed drops by the scrape amount (still well above 150 km/h) and steering back returns it to the road.

The 1.2.0 visual pass was checked in the static build at 1280×800: the title (centred menu, coast), Day 1 gameplay (beach, ocean, palms, umbrellas, guardrail, new hill layer) and the Day 4 city showcase (buildings, lamps, neon signs). The title/coast and city tabs reported an empty error console; the gameplay frame was checked visually. Particles, wear strips and neon are all instanced or single draw calls, so the passes stay cheap.

## Android responsive verification (1.2.1)

The layout was measured with Chrome headless/CDP against the production export at nine viewports, in both orientations and with touch emulation: **390×844, 640×360, 780×360, 844×390, 914×411, 1024×600, 1280×800, 600×960 and 800×1280**. For each size the title, Settings (top and scrolled to the end), Practice, gameplay and pause were captured. No viewport reported horizontal overflow, the title stage never exceeded the viewport height without scrolling, and every Settings row stayed reachable.

Key measurements:

| Viewport | Result |
|---|---|
| 914×411 (emulated phone) | title menu 307–727 px on a 420 px block, footer 387–403 px, no scroll; Settings panel 31–401 px, body 294/294 px |
| 780×360 / 640×360 | two-column title down to 700 px wide, then compact single column; footer stays at 338–352 px |
| 390×844 (portrait) | single centred column, menu 317–619 px, footer 784–832 px; Settings body scrolls 734 px through a 707 px pane with the header fixed |
| 800×1280 / 600×960 (tablet portrait) | menu centred (420–460 px wide) with no rotate overlay; Settings fully visible |
| 1024×600 / 1280×800 | desktop/tablet landscape, centred menu and symmetric scrim |

The debug APK (versionCode 8, versionName 1.2.1) was then installed on the `Medium_Phone_API_36.1` emulator (1080×2400 at 420 dpi = 914×411 CSS). The app launched into `MainActivity` with no `FATAL`/`AndroidRuntime` entries; the WebView was inspected through `webview_devtools_remote`. It reported `vw=914, vh=411, dpr=2.625, coarse=true`; the title menu rendered at 307–727 px with the footer at 387–403 px, the version string read `v1.2.1 · 2026.12.08`, Settings opened as a 31–401 px panel with a 294/294 body, Practice as a 54–377 px panel, and the campaign reached the HUD (Day 1, 85 s, 110 km/h) without errors. The emulator screenshot path renders black under `swiftshader_indirect`, so the WebView DOM metrics are the authoritative device evidence.

Nominal 240 km/h headless results per day: **192 / 250 / 246 / 241 / 246 passes** against targets of 150 / 220 / 220 / 220 / 220 (128% / 114% / 112% / 110% / 112%). Spacing is ~27 m on Day 1 and ~20 m on Days 2–5, so the road carries roughly 25–30% fewer cars than in 1.1.2 while every day stays winnable.

## Rendered evidence

Screenshots live in `docs/screenshots/`.

| File | Scene |
|---|---|
| `title.png` | Costa Azul title diorama, centred menu (Day 1, golden hour) |
| `day1.png` | Day 1 — Blue Coast: beach, ocean, foam, sailboats, lighthouse, start gantry |
| `day3-sunset.png` | Day 3 — Frost Peak, snow at sunset |
| `day4-city-dusk.png` | Day 4 — city, suburb → downtown at dusk |
| `day4-city-night.png` | Day 4 — neon city at night |
| `day5-night-snow.png` | Day 5 — final snowstorm at night |
| `how-to-play.png`, `records.png`, `achievements.png`, `settings.png` | Menus |
| `pause.png`, `game-over.png`, `day-clear.png`, `trophy.png` | Run overlays |
| `android-title.png` | Title on the Android emulator, landscape |
| `android-gameplay.png` | Day 1 gameplay on Android, touch HUD |
| `android-gameplay-throttle.png` | GAS held: 188 km/h, 4th gear |
| `android-game-over.png` | TIME UP / TEMPO ESGOTADO on Android |

### Android device pass (emulator, Pixel-class 2400×1080)

- Installed the debug APK with `adb install -r` and launched `com.endurance25d.hd/.MainActivity`.
- Confirmed `sensorLandscape` lock, immersive system bars and keep-screen-on.
- Confirmed the night title diorama, Campaign button, Endless (locked) and the PT-BR menu render in landscape.
- Started Campaign, confirmed the countdown, HUD (DAY / PASS / TIME / SCORE), headlight beams, opponent sprites and striped shoulders.
- Confirmed touch input end-to-end: a press-and-hold on **GAS** accelerated the car from rest to **188 km/h, 4th gear**, and the button showed its active state. Steering and the pedals sit clear of the speedometer.
- Confirmed the **TIME UP** overlay with 0/200 cars and score 0 after the clock expired.
- A host-side CPU-heavy pixel scan starved the software renderer and paused the frame loop; once stopped, the simulation resumed and the clock completed normally. This is an emulator resource artefact, not an app defect.

### Touch HUD layout fix

On coarse-pointer devices the speedometer was moved from the bottom-left corner to bottom-centre, because the steering pad already occupies the bottom-left and the two overlapped. Desktop (fine pointer) keeps the original bottom-left speedometer. Verified on the Android emulator at 2400×1080.

## PWA / offline

- `manifest.webmanifest` declares `display: standalone` with `display_override: ["fullscreen", "standalone"]`, the `#050A14` theme, and 192/512/maskable icons.
- `sw.js` is cache-first for build chunks, sprites and icons, with a navigation network-first fallback.
- Registration is production-only, uses the relative `./sw.js`, and is skipped for `capacitor://`, `file://`, `tauri.localhost` and `__TAURI_INTERNALS__`.
- Cache version is stamped from `CACHE_VERSION` in `src/utils/version.ts`; bump it together with `CACHE` in `public/sw.js` on release.

## Native shells

- **Capacitor 8:** `appId com.endurance25d.hd`, `webDir out`, `androidScheme https`, `sensorLandscape`, `resizeableActivity=false`, immersive bars, `#050A14` window/status/navigation colours. Launcher icons and splashes are generated from the PWA art by `scripts/make-android-art.ps1`.
- **Tauri 2:** identifier `com.endurance25d.hd`, title “Endurance 25D”, 1280×800 window (min 960×600), centred, `#050A14` background, MSI + NSIS targets, WebView2 download bootstrapper.

## Brand audit

- No file in `public/` has “enduro” in its name.
- User-facing strings, metadata, manifests and native configuration use **Endurance 25D** / `com.endurance25d.hd` only.
- The reference spritesheet lives in `docs/reference/` and is not packaged.
- Internal code identifiers were renamed from the prototype name; the engine class is `EnduranceEngine`.

## Known limitations / follow-ups

- Android **release** APK/AAB is not signed: no keystore is committed. Signing steps are documented in `docs/BUILD.md`; do not ship the debug build to a store.
- Human playtesting of feel and difficulty is still recommended; current evidence is deterministic simulation plus captured renders.
- Performance was validated on desktop High and observed on a software-rendered emulator; profile on representative mid-range Android hardware before store submission.
- Gamepad, virtual wheel, iOS, multiplayer and online leaderboards are V1.2 scope.
