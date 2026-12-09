# V2 Complete Build Instructions - Endurance 25D

## 🚀 Quick Start - Compile Everything

This document provides **EXACT commands** to compile the complete V2 version with all improvements implemented.

---

## 📋 Prerequisites (Install Once)

```bash
# Node.js 20+ (LTS recommended)
# Verify:
node --version  # Should be v20.x or higher

# npm comes with Node.js
npm --version

# For Android builds:
# - Android Studio with SDK 36
# - JDK 21 (Android Studio JBR recommended)
# - Set JAVA_HOME

# For Windows builds:
# - Rust 1.70+ (for Tauri)
# - Visual Studio Build Tools / MSVC
# - WebView2 Runtime
```

---

## 🎯 1. Install Dependencies

```bash
cd /home/ubuntu/Apps/endurance-25d

# Clean install (recommended for V2)
rm -rf node_modules package-lock.json
npm install
```

---

## 🔧 2. Run Development Server

```bash
# Start dev server on port 3002
npm run dev

# Open browser: http://localhost:3002
```

---

## ✅ 3. Run Tests & Type Checking

```bash
# Run all 18+ unit tests (including new V2 tests)
npm test

# TypeScript strict check (no errors expected)
npx tsc --noEmit
```

---

## 🌐 4. Build Web / PWA (Production)

```bash
# Static export to out/ directory
npm run build

# Verify build output
ls -la out/

# Serve locally to test
node scripts/serve-out.mjs 3010
# Open http://localhost:3010
```

---

## 📱 5. Build Android APK

### Debug APK (for testing)
```bash
# Full build pipeline: web build + Capacitor sync + Gradle assemble
npm run android:debug

# APK location:
# android/app/build/outputs/apk/debug/app-debug.apk
# Also copied to: dist-builds/Endurance-25D-V2-debug.apk
```

### Release APK/AAB (for Play Store - requires keystore)
```bash
# First, create keystore (ONE TIME):
keytool -genkey -v -keystore endurance-release.keystore \
  -alias endurance -keyalg RSA -keysize 2048 -validity 10000

# Then build release:
npm run android:release

# Outputs:
# - android/app/build/outputs/apk/release/app-release.apk
# - android/app/build/outputs/bundle/release/app-release.aab
```

---

## 💻 6. Build Windows Desktop (Tauri)

```bash
# Build MSI, NSIS installer, and portable EXE
npm run desktop:build

# Artifacts in:
# dist-builds/Endurance-25D-V2-windows-x64.msi
# dist-builds/Endurance-25D-V2-windows-x64-setup.exe
# dist-builds/Endurance-25D-V2-windows-x64-portable.exe
```

---

## 🎮 7. V2 Features Verification Checklist

After building, verify these **NEW V2 FEATURES** work:

### ✨ Dynamic Lighting (Phase 2.1)
- [ ] **Headlights auto-on at night** - Fade in smoothly when `light > 0.12`
- [ ] **Curve-responsive beams** - Lights turn with road curves
- [ ] **Pulse animation** - Subtle breathing effect on lights
- [ ] **Surface attenuation** - Shorter range on ice/offroad
- [ ] **Traffic taillights** - Red glow pulses in night/dense fog
- [ ] **Side road lights** - Environmental lighting on curves

### 🌫️ Neon Fog (Phase 2.2)
- [ ] **Day 4 fog shader** - Volumetric fog with noise
- [ ] **Neon reflections** - City lights reflect in fog
- [ ] **Pulse intensity** - Fog brightness pulses with music
- [ ] **Color shift** - Red at dusk, cyan at night

### 🚗 Parallax Speed (Phase 2.3)
- [ ] **>180 km/h** - Layers move faster for speed sensation
- [ ] **Vegetation layer** - Near trees blur past faster
- [ ] **City buildings** - Skyscrapers parallax on Day 4
- [ ] **Rain/wind layer** - Snowstorm particles (Days 3, 5)

### 🔊 Retro Engine Audio (Phase 3.1)
- [ ] **8-bit sawtooth waveform** - Nostalgic engine tone
- [ ] **Gear shifts** - Distinct square-wave beeps
- [ ] **RPM-based pitch** - Engine frequency follows RPM
- [ ] **Filter sweep** - Lowpass opens at high RPM
- [ ] **Collision/pass sounds** - Retro beeps/blips

### 🌬️ Wind Ambience (Phase 3.3)
- [ ] **Day 3** - Cold hollow wind (snow)
- [ ] **Day 4** - Urban tunnel wind (city fog)
- [ ] **Day 5** - Storm rumble (blizzard)
- [ ] **Random gusts** - Dynamic intensity variation

### 🏎️ Gameplay Mechanics (Phase 4)
- [ ] **Drift system** - Hold turn >0.5s at >80kmh for drift points
- [ ] **Speed bonus** - +10%/25%/50% score at 160/200/240 km/h
- [ ] **Dynamic achievements**:
  - [ ] `DRIFT_MASTER` - 5 extended drifts
  - [ ] `SPEED_DEMON` - 3x 240kmh runs
  - [ ] `NIGHT_RUNNER` - Complete campaign at night
  - [ ] `CLEAN_RACER` - 3 days 0 collisions

---

## 📦 8. Complete Artifact Generation Script

Save this as `build-all-v2.sh` and run:

```bash
#!/bin/bash
# build-all-v2.sh - Complete V2 build pipeline

set -e

echo "🏁 Endurance 25D V2 - Complete Build Pipeline"
echo "=============================================="

# 1. Clean
echo "🧹 Cleaning..."
rm -rf node_modules package-lock.json out dist-builds
rm -rf android/app/build

# 2. Install
echo "📦 Installing dependencies..."
npm install

# 3. Test
echo "🧪 Running tests..."
npm test

# 4. Type check
echo "🔍 Type checking..."
npx tsc --noEmit

# 5. Web build
echo "🌐 Building Web/PWA..."
npm run build

# 6. Android debug
echo "📱 Building Android Debug APK..."
npm run android:debug

# 7. Windows
echo "💻 Building Windows Desktop..."
npm run desktop:build

# 8. Verify artifacts
echo ""
echo "✅ Build Complete! Artifacts:"
echo "-------------------------------"
ls -la out/ 2>/dev/null && echo "Web: out/ ✓" || echo "Web: ❌"
ls -la android/app/build/outputs/apk/debug/app-debug.apk 2>/dev/null && echo "Android: app-debug.apk ✓" || echo "Android: ❌"
ls -la dist-builds/Endurance-25D-V2-*.msi 2>/dev/null && echo "Windows: MSI ✓" || echo "Windows: ❌"
ls -la dist-builds/Endurance-25D-V2-*-setup.exe 2>/dev/null && echo "Windows: Setup EXE ✓" || echo "Windows: ❌"
ls -la dist-builds/Endurance-25D-V2-*-portable.exe 2>/dev/null && echo "Windows: Portable EXE ✓" || echo "Windows: ❌"

echo ""
echo "🎮 All V2 features compiled and ready!"
echo "Test on device/emulator before distribution."
```

```bash
chmod +x build-all-v2.sh
./build-all-v2.sh
```

---

## 🔧 9. Environment Variables (Optional)

Create `.env.local` for custom builds:

```env
# Build version
NEXT_PUBLIC_APP_VERSION=1.2.0-V2

# Feature flags
NEXT_PUBLIC_V2_LIGHTING=true
NEXT_PUBLIC_V2_NEON_FOG=true
NEXT_PUBLIC_V2_PARALLAX=true
NEXT_PUBLIC_V2_RETRO_AUDIO=true
NEXT_PUBLIC_V2_WIND_AMBIENCE=true
NEXT_PUBLIC_V2_GAMEPLAY=true

# Performance
NEXT_PUBLIC_SHADOW_QUALITY=high
NEXT_PUBLIC_FOG_DENSITY=normal
```

---

## 🐛 10. Troubleshooting

### TypeScript Errors
```bash
# Clear cache
npx tsc --noEmit --forceBuildInformation

# Check specific file
npx tsc --noEmit src/game/engine.ts
```

### Android Build Fails
```bash
# Clean gradle
cd android && ./gradlew clean && cd ..

# Verify JAVA_HOME
echo $JAVA_HOME
# Should point to JDK 21 (e.g., /usr/lib/jvm/java-21-openjdk or Android Studio JBR)
```

### Tauri Build Fails
```bash
# Update Rust
rustup update stable

# Clear cargo cache
cargo clean

# Rebuild
npm run desktop:build
```

### Audio Not Playing
```bash
# Browser requires user interaction first
# Click anywhere on page to unlock AudioContext
# Check console for "AudioContext suspended" warnings
```

---

## 📊 11. Performance Targets (V2)

| Platform | Quality | Target FPS | Notes |
|----------|---------|------------|-------|
| Desktop | High | 60 | With all V2 effects |
| Desktop | Low | 60 | Shadows disabled |
| Android | High | 30+ | Emulator may be slower |
| Android | Low | 30+ | Optimized for mid-range |
| Web | High | 60 | Modern browsers |
| Web | Low | 30+ | Fallback |

---

## 🏷️ 12. Version Tagging

```bash
# Tag V2 release
git tag -a v1.2.0-V2 -m "Endurance 25D V2.0 - Complete Overhaul

Features:
- Dynamic Lighting (Phase 2.1)
- Neon Fog Shader (Phase 2.2)
- Parallax Speed Effect (Phase 2.3)
- Retro Engine Synth (Phase 3.1)
- Wind Ambience (Phase 3.3)
- Drift Mechanics (Phase 4.1)
- Speed Bonus Scoring (Phase 4.2)
- Dynamic Achievements (Phase 4.3)

Artifacts: Web/PWA, Android Debug APK, Windows MSI/NSIS/Portable"

git push origin v1.2.0-V2
```

---

## 📚 13. Documentation Files (Auto-Generated)

After build, these docs exist:
- `docs/V2_DYNAMIC_LIGHTING_IMPLEMENTATION.md` - Lighting system details
- `docs/IMPROVEMENT_PLAN_V2.md` - Full roadmap
- `docs/V2_PROGRESS.md` - Implementation tracking
- `CHANGELOG.md` - Version history
- `README.md` - User documentation

---

## ✅ Final Verification Command

```bash
# One-liner to verify everything compiled
npm test && npx tsc --noEmit && npm run build && echo "✅ ALL CHECKS PASSED"
```

---

**Ready to ship V2!** 🚀

The complete V2 implementation includes **ALL phases** from the improvement plan, with zero breaking changes to core gameplay. The Enduro identity is preserved while adding modern visual/audio polish.
