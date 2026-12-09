# Endurance 25D — release history

All shipped versions, in order. The detailed per-version notes live in
[`CHANGELOG.md`](../CHANGELOG.md); build steps live in [`BUILD.md`](./BUILD.md).

| Version | Date | Headline |
|---|---|---|
| 1.0.0 | 2026-12-05 | First complete release: campaign, endless, practice, PWA + Android + Windows |
| 1.1.0 | 2026-12-06 | Traffic rebuilt; Day 1 coastal overhaul; biome palettes |
| 1.1.1 | 2026-12-06 | Keyboard schemes (WASD / Arrows / Hybrid) |
| 1.1.2 | 2026-12-06 | Coast / Hold speed modes; centred desktop title |
| 1.1.3 | 2026-12-06 | Easier campaign (150 / 220 cars), slower traffic |
| 1.1.4 | 2026-12-06 | Solid guardrail with a light scrape penalty |
| 1.2.0 | 2026-12-06 | Visual polish pass |
| 1.2.1 | 2026-12-08 | Responsive Android fix (phones and tablets) |
| 1.2.2 | 2026-12-08 | Touch gameplay fix: HUD taps, floating joystick, hands-off drift |
| 1.2.3 | 2026-12-08 | Joystick edge fix, collision shove instead of vanishing cars |
| 1.2.4 | 2026-12-08 | Collision knocks the player back; Inertia mode fixed |
| 1.2.5 | 2026-12-08 | Player car stays upright in curves and inside the guardrail |
| 1.2.6 | 2026-12-08 | Only the front wheels turn; the car body never turns |
| 1.2.7 | 2026-12-09 | Chase camera follows the car; no more tilted look in side lanes |

---

## 1.2.7 — Chase camera behind the car

- **Camera:** follows `playerX` laterally with smoothing (0.18 s time constant) and aims at
  the same X, so the rear sprite is seen straight-on in every lane and at the guardrail; the
  road slides during lane changes. No physics or input change.
- **Android:** `versionCode` 14, service-worker cache `endurance-25d-v1.2.7-2026.12.09`.
- Verified through CDP at 1280×800, 120 km/h, hands off: screen-centre offset at most 4 px in
  all lanes (was ±259 px) and an identical rear-tyre span (541–738 px) in all three lanes;
  22/22 engine tests.
- GitHub release: <https://github.com/welloliver1974/endurance-25d/releases/tag/v1.2.7>

| File | SHA-256 |
|---|---|
| `Endurance-25D-1.2.7-debug.apk` | `7caa2988dfbd5d670cae45a039e10f30c03d6b3d565bad7baaef2f5ed6638dfa` |
| `Endurance-25D-1.2.7-windows-x64.msi` | `66c2fd84189c51a09d8e96aa4fa8edaab8b64c5aef48375400177f65c9e40c24` |
| `Endurance-25D-1.2.7-windows-x64-setup.exe` | `dfa994d6048a8b2292f0f6c12bc3dca559a24790775bcfb5a811c934af54af67` |
| `Endurance-25D-1.2.7-windows-x64-portable.exe` | `1e1841854254f2eadba65a8614484c260fddfbf79a40a7fc2a4d7138177d57e4` |

---

## 1.2.6 — Front wheels only

- **Steering pose:** the car body never rotates or stretches when steering. Five poses rotate
  only the front wheels (−20° to +20°) over a pixel-identical body, chosen from a smoothed
  steering input. The curve squash and the old left/right sprites are gone.
- **Android:** `versionCode` 13, service-worker cache `endurance-25d-v1.2.6-2026.12.08`.
- Verified by pixel diff (poses differ only in the front-wheel zones) and visually through CDP
  at 914×411 (upright body, angled front wheels at full lock both ways); 22/22 engine tests.
- GitHub release: <https://github.com/welloliver1974/endurance-25d/releases/tag/v1.2.6>

| File | SHA-256 |
|---|---|
| `Endurance-25D-1.2.6-debug.apk` | `04204464b76162caf81b769c0c9c2bf38b835e287fc0b5e321d963d9d211f66a` |
| `Endurance-25D-1.2.6-windows-x64.msi` | `83da4e9ad171cb4d38206e3c854613ceed7acbaafd8f2bcbe6325c261d8005d9` |
| `Endurance-25D-1.2.6-windows-x64-setup.exe` | `27d9784b834b149cd7876d08ca90e4eafafd9054805725eea2dbbac7c6bbeb10` |
| `Endurance-25D-1.2.6-windows-x64-portable.exe` | `12588a7cb3877cb8ba018baca023f880401aab9501ff9942c1da652025a6229e` |

---

## 1.2.5 — Player car pose fix

- **Curves:** the flat sprite is no longer rotated like a card. Angled side sprites switch on
  earlier (with hysteresis) and a subtle width squash sells the weight shift.
- **Guardrail:** the whole car — body, shadow, beam and tail lights — is visually clamped
  inside the rail. Physics limits are unchanged.
- **Android:** `versionCode` 12, service-worker cache `endurance-25d-v1.2.5-2026.12.08`.
- Verified visually through CDP at 914×411 (upright car in a hard turn; whole car inside the
  rail at the limit) and 22/22 engine tests.
- GitHub release: <https://github.com/welloliver1974/endurance-25d/releases/tag/v1.2.5>

| File | SHA-256 |
|---|---|
| `Endurance-25D-1.2.5-debug.apk` | `135efdf22a88b5b406e7ea93978704039bd15bc89668d537decbb01fa170f1fa` |
| `Endurance-25D-1.2.5-windows-x64.msi` | `02b78bc5aad40c77dc56189275dc5285386dda2aabb1fb473f882012f3a8dc58` |
| `Endurance-25D-1.2.5-windows-x64-setup.exe` | `a23a31047bf23cf7a6d4df08b3dee5be10333b6f825b8c65c37b68239d32abb4` |
| `Endurance-25D-1.2.5-windows-x64-portable.exe` | `9b4bdb0f879c9d0a0998445fa3bf315a878d7e0b861762a11dc9b7dd0c79e127` |

---

## 1.2.4 — Collision bounce and Inertia fix

- **Collision:** the car ahead is never shoved, sped up or destroyed. It keeps its lane and
  speed; the player bounces back below its speed for 0.7 s, so the gap opens again. No pass is
  scored for a hit car.
- **Inércia:** releasing the accelerator now keeps the speed. **Segurar** is the option that
  lets the car slow down.
- Existing saves are migrated once (`speedModeV2`), keeping the option the player picked.
- **Android:** `versionCode` 11, service-worker cache `endurance-25d-v1.2.4-2026.12.08`.
- Verified through CDP: migration and Settings mapping checked, Inércia held 191 km/h for 2 s,
  Segurar dropped 253 → 201 km/h, a forced hit grew the gap 2.45 → 9.18 m with no pass scored;
  22/22 engine tests.
- GitHub release: <https://github.com/welloliver1974/endurance-25d/releases/tag/v1.2.4>

| File | SHA-256 |
|---|---|
| `Endurance-25D-1.2.4-debug.apk` | `7adbe86bbe0222ded6c6d1c3c4492afd7261f24ff25f1c859ac20db6a16756f0` |
| `Endurance-25D-1.2.4-windows-x64.msi` | `aa4cd91bf59660e0e0e86522e65695bb85c5a4b961aa37f6d28c4799d1cd2e25` |
| `Endurance-25D-1.2.4-windows-x64-setup.exe` | `967fce42a952cbb27d475ab3b8e1ab7b0a992a38a3cf1e85abeadb6d913c2f38` |
| `Endurance-25D-1.2.4-windows-x64-portable.exe` | `30d3263b613c4277c07ec53eaa108ff4af6dc5ecad26f85f43a493594ee7ab5d` |

---

## 1.2.3 — Joystick and collision fix

- **Joystick:** the steering origin is the real touch point (it used to be clamped inward, so a
  thumb on the left edge read as a permanent left turn). The knob is computed by the pure
  `stickFromDrag()` helper (36 px travel, 10% dead zone).
- **Hands-off:** the lane assist now also cancels the curve push, so the car stays in lane.
- **Collision:** a hit car is shoved sideways (3.6 m/s, 1.1 s), wobbles, sparks and smokes, stays
  on the road and is only recycled behind the camera. It never scores a pass.
- **Traffic:** a lane change that would cut the player off (TTC under 1.6 s) is refused.
- **Android:** `versionCode` 10, service-worker cache `endurance-25d-v1.2.3-2026.12.08`.
- Verified through CDP touch emulation at 914×411 and 780×360 (edge touch + GAS keeps the knob
  at 0 and the car straight; a forced hit shoves the car without scoring) and 22/22 engine tests.
- Artifacts: APK 6.30 MB · MSI 3.70 MiB · NSIS 2.69 MiB · portable 9.55 MB.
- GitHub release: <https://github.com/welloliver1974/endurance-25d/releases/tag/v1.2.3>

| File | SHA-256 |
|---|---|
| `Endurance-25D-1.2.3-debug.apk` | `0c5eb766ebae80cc53e1485470e7eadf0f7591ea8fb165d3e10ec7438c7f6353` |
| `Endurance-25D-1.2.3-windows-x64.msi` | `2f0ef2c286af755e03abee1526f87f8a4c09cd83b0bb7ba254530ab3e5c5ba9d` |
| `Endurance-25D-1.2.3-windows-x64-setup.exe` | `612766c1bb32e13f946a45023f59651705576577ed22d21cc11c1c74131bb1e9` |
| `Endurance-25D-1.2.3-windows-x64-portable.exe` | `11a3b292746c55f60a432ff097f3d77c8397879bf65a3904a360574e76d106b9` |

---

## 1.2.2 — Touch gameplay fix

- **HUD taps:** the touch-control overlay no longer swallows input; ❚❚ pause and 🔊 mute work
  on phones, with a 44×40 px target.
- **Joystick:** floating thumb stick (ring appears under the finger, knob follows, 10% dead
  zone, 36 px full lock, re-centres on release). It is now the default for everyone and can be
  switched back to buttons in Settings → Touch controls.
- **Buttons:** steering 84 px, brake 88 px, GAS 100 px; the short-screen shrink rule is gone.
- **Drift:** centrifugal force cut from 5.0 to 1.2 plus a hands-off lane assist, so the car
  stays in its lane instead of sliding into the rail. Steering still overrides the assist.
- **Android:** `versionCode` 9, service-worker cache `endurance-25d-v1.2.2-2026.12.08`.
- Verified through CDP touch emulation at 914×411 (pause opens, mute toggles, stick tracks the
  finger and re-centres, GAS + stick multitouch 0 → 163 km/h) and 20/20 engine tests.
- Artifacts: APK 6.63 MB · MSI 3.70 MiB · NSIS 2.69 MiB · portable 10.0 MB.
- GitHub release: <https://github.com/welloliver1974/endurance-25d/releases/tag/v1.2.2>

| File | SHA-256 |
|---|---|
| `Endurance-25D-1.2.2-debug.apk` | `007ad8673265a5ced9661c6bee42018a17ea47d79681fca1c20b3fd34fd2b194` |
| `Endurance-25D-1.2.2-windows-x64.msi` | `e8a8fa9129af294fc85942cf39dc844cd3301b62419d10d11d9e97f89548d795` |
| `Endurance-25D-1.2.2-windows-x64-setup.exe` | `4885b60f0f048bd5c4674053163f5424bc3318e686514dd8eb081b28494f5b9a` |
| `Endurance-25D-1.2.2-windows-x64-portable.exe` | `cb12a968f9ec0dc03fcb1789ece7a916a9245e08c79f8cc80f1c05d2ead64484` |

---

## 1.2.1 — Responsive Android fix

- **Title:** scrolls instead of clipping, centres the menu at every width, uses two columns
  (brand left, menu right) in landscape up to 560 px tall and a compact pass below 430 px.
- **Menu legibility:** actions sit on a translucent panel with a symmetric scrim.
- **Panels:** viewport-height cap, fixed header/back button, scrollable body; setting rows
  and segmented controls wrap on narrow screens.
- **Rotation:** the hint only appears on phones at the title; during a race it shows on any
  touch device in portrait and pauses the clock until rotation or dismissal.
- **Safe areas:** HUD/pedals enforce a 12–14 px minimum gutter (Android reports 0 insets);
  the HUD compacts below 440 px of height.
- **Android:** `resizeableActivity="true"`, `versionCode` 8, service-worker cache
  `endurance-25d-v1.2.1-2026.12.08`.
- Verified at 390×844, 640×360, 780×360, 844×390, 914×411, 1024×600, 1280×800, 600×960
  and 800×1280, plus the APK installed on an API 36 emulator (914×411 CSS).
- Artifacts: APK 6.61 MB · MSI 3.69 MiB · NSIS 2.69 MiB · portable 10.0 MB.
- GitHub release: <https://github.com/welloliver1974/endurance-25d/releases/tag/v1.2.1>

| File | SHA-256 |
|---|---|
| `Endurance-25D-1.2.1-debug.apk` | `aff6398dbc396cd030ad0a360d35348b823510ccdc7d30477b69155a3b383845` |
| `Endurance-25D-1.2.1-windows-x64.msi` | `49985b5d0c9ec7e101bb3c7e20dac2c299408a62b57a6ddb7358a0f036205fc1` |
| `Endurance-25D-1.2.1-windows-x64-setup.exe` | `4122f088807acafc0094c6b277566b70380847c659ef59d70712365f35675c5e` |
| `Endurance-25D-1.2.1-windows-x64-portable.exe` | `3f816cf90967bc2df8316e504d7c778607cd80d0331bda3b23f26f20bb7b6353` |

---

## 1.2.0 — Visual polish

- **Cars:** brake lights while braking (also by day), contact shadow stretched by speed,
  impact squash, smoothed steering lean.
- **Dust and sand** kicked up from the shoulder, tinted by the biome.
- **Road:** wheel-wear tracks per lane and a wet sheen at dusk/night.
- **Scenery:** fourth hill layer, wildflowers, utility poles, flapping birds, animated city neon.
- **Coast:** third foam line, shimmering sun path, seagulls.
- Artifacts: APK 6.60 MB · MSI 3.69 MiB · NSIS 2.69 MiB · portable 10.0 MB.
- GitHub release: <https://github.com/welloliver1974/endurance-25d/releases/tag/v1.2.0>

| File | SHA-256 |
|---|---|
| `Endurance-25D-1.2.0-debug.apk` | `40b2ecb6a8cc382833e3e054717d6f39634a6c2b0592f9bf16aa1ff29c6da353` |
| `Endurance-25D-1.2.0-windows-x64.msi` | `5f08f8c675e3eecdff667ee55e63b67162fab0a0096c372a02a59ec5f189a24f` |
| `Endurance-25D-1.2.0-windows-x64-setup.exe` | `95d63efda75578a5c5a807497d37fe5f2e4ce7912e36af26c1f54927289d59e2` |
| `Endurance-25D-1.2.0-windows-x64-portable.exe` | `9cd1d4ad4728235f802d76839a8e1eda0500b5ff67173d1036cb4077d644c3e8` |

---

## 1.1.4 — Solid guardrail

- The rail is now the lateral limit (`GUARDRAIL_LIMIT = 5.25 m`) instead of a decorative
  mesh with an invisible wall at 9 m.
- Contact cancels the outward slide and scrapes 1.5% of speed every 0.45 s, with a light
  spark, shake and thud.
- New engine test; suite at 19/19.

## 1.1.3 — Difficulty

- Targets: Day 1 = 150 cars, Days 2–5 = 220 (was 200 / 300).
- Traffic bands slowed to 30–55 / 35–60 / 35–65 / 40–70 / 35–65 km/h.
- Spacing rises to ~27 m (Day 1) and ~20 m (Days 2–5): roughly 25–30% fewer cars on screen.
- How-to-play chips now read the day table instead of hardcoded numbers.

## 1.1.2 — Speed modes and title

- Settings → Speed: **Coast** (default) or **Hold** (releasing the pedals keeps the speed).
- Desktop title (≥900 px) centred with a symmetric scrim.

## 1.1.1 — Keyboard schemes

- Settings → Keyboard: **WASD** (default), **Arrows**, **Hybrid** (arrows steer, W/S pedals).
- Persisted with the rest of the settings and applied live.

## 1.1.0 — Traffic and the Day 1 coast

- Traffic rebuilt as a slow, constant-speed stream per day; clean launch window, no
  three-lane wall, one free lane every 20 m; lane changes only on later days.
- Soft positional collisions (86% side, 68% rear, 0.85 s cooldown).
- Day 1 "Costa Azul": ocean, beach, animated foam, rocks, palms, umbrellas, lighthouse,
  sailboats, layered hills, mixed vegetation, guardrail, signs and start gantry.
- Global biome pass (coast, forest, alps, city, storm) driving sky, fog, hills and light.
- Title/showcase now shows Day 1.

## 1.0.0 — First complete release

- Five-day campaign (200 cars / 85 s on Day 1, 300 / 90 s after), Endless and Practice.
- Deterministic 60 Hz engine with seeded RNG and a 40-car traffic pool.
- Low-poly 2.5D diorama: curved road, hills, pines, city, snow, fog, ice, day → sunset → night.
- Player #12 sprite, opponent sprites, HUD, full menu flow, PT-BR/EN, achievements,
  records, procedural Web Audio.
- PWA (manifest, service worker, icons), Capacitor 8 Android project, Tauri 2 Windows
  project (MSI + NSIS + portable).
- Docs: README, build guide, QA evidence and screenshots.

---

Artifacts for older versions were superseded and removed from `dist-builds/`; only the
latest build is kept locally. Every version is still in the git history.
